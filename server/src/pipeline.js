import { captionHasRecipe, fetchReelCaption, resolveReel } from './instagram.js'
import { createHash } from 'node:crypto'
import { HttpError } from './errors.js'
import { isEnglishNote, supportedCode, SUPPORTED } from './languages.js'
import { dishInstruction, linkInstruction, noteInstruction, repairInstruction, systemPrompt } from './prompt.js'
import { computeNutrition, matchIngredients } from './nutrition.js'
import { pickSwatch, validateRecipe } from './recipe.js'
import { classifyUrl } from './urls.js'
import { fetchPage as realFetchPage } from './web.js'
import { fetchVideoInfo } from './youtube.js'

const sha = (s) => createHash('sha256').update(s).digest('hex')

export function createPipeline({ store, provider, config, fetchPage = realFetchPage, igFetch = fetch, ytFetch = fetch }) {
  const system = systemPrompt()

  /** Ask the LLM; if the answer breaks a rule, show it the problems once and ask again. */
  async function extract(parts) {
    let raw = await provider.generate({ system, parts })
    let v = validateRecipe(raw)
    // up to two repair rounds: the model sees exactly what broke and fixes it
    for (let round = 0; round < 2 && v.errors.length && !v.notRecipe; round++) {
      const history = [{ role: 'model', parts: [{ text: JSON.stringify(raw) }] }, { role: 'user', parts: [{ text: repairInstruction(v.errors) }] }]
      raw = await provider.generate({ system, parts, history })
      v = validateRecipe(raw, { lenient: round === 1 }) // last round: split a repeated ingredient equally rather than fail
    }
    if (v.notRecipe) throw new HttpError(422, 'not_a_recipe', 'I could not find a recipe in that.')
    if (v.errors.length) {
      console.error('recipe rejected after repair:', v.errors.slice(0, 5))
      throw new HttpError(502, 'bad_recipe', 'I could not get a complete recipe from that. Try another link.')
    }
    return { recipe: v.recipe, others: v.other_dishes || [] }
  }

  /** Dish 2, 3... of a multi-dish source, each read on its own so it gets every step. Two at a time; a dish that
   * fails is left out (the others are still worth having), and the failure is logged. */
  async function extractOthers(parts, first, others) {
    const all = [first.title, ...others.map((d) => d.title)]
    const out = new Array(others.length).fill(null)
    let next = 0
    const worker = async () => {
      while (next < others.length) {
        const i = next++
        try { out[i] = (await extract([...parts, { text: dishInstruction(others[i], all) }])).recipe }
        catch (e) { console.error(`dish "${others[i].title}" left out:`, e.code || e.message) }
      }
    }
    await Promise.all([worker(), worker()])
    return out.filter(Boolean)
  }

  function checkLanguage(recipe) {
    // nobody talks (silent, or only music): there is no spoken language to refuse: the recipe comes from what is shown
    if (recipe.someone_talks === false || /^(zxx|none|und)$/i.test(recipe.language_code || '') || /^no speech/i.test(recipe.language_name || '')) return { ...recipe, language_code: 'zxx', language_name: 'No speech' }
    const code = supportedCode(recipe.language_code) || supportedCode(recipe.language_name)
    if (!code) {
      throw new HttpError(422, 'language_not_supported', 'Language not detected.', { detected: recipe.language_name || 'unknown', supported: Object.values(SUPPORTED) })
    }
    return { ...recipe, language_code: code, language_name: SUPPORTED[code] }
  }

  /** recipe is the first dish (what older apps read); recipes has every dish, each with its own colour. */
  const present = (list, used, extra) => {
    const taken = [...used]
    const recipes = list.map((r) => { const swatch = pickSwatch(r, taken); if (swatch) taken.push(swatch); return { ...r, swatch } })
    return { recipe: recipes[0], recipes, ...extra }
  }

  async function sourceParts({ info, caption }) {
    if (info.type === 'youtube') {
      // only asked for when the recipe isn't cached already (no point using quota for a cached read)
      const meta = store.getCache(sha(info.canonical), config.cacheDays) ? null : await fetchVideoInfo(info.id, config.youtubeKey, ytFetch)
      const about = meta ? `\n\nThe video's title, exactly as the creator wrote it: ${meta.title}${meta.description.trim() ? `\n\nThe video's description, written by the creator (use its quantities when they match what the cook does; ignore links, sponsors and anything that is not this recipe):\n${meta.description}` : ''}` : ''
      return { parts: [{ file_data: { file_uri: info.canonical } }, { text: linkInstruction('youtube') + about }], cacheKey: sha(info.canonical) }
    }
    if (info.type === 'instagram') {
      // pasted by the person (the fallback): use it as given
      if (caption && caption.trim().length >= 20) {
        return { parts: [{ text: `${linkInstruction('instagram')}\n\nCaption:\n${caption.slice(0, 6000)}` }], cacheKey: sha('ig:' + caption.trim()) }
      }
      // otherwise read it ourselves from the reel's public embed page
      const code = await resolveReel(info.canonical, igFetch)
      const found = await fetchReelCaption(code, igFetch)
      if (!captionHasRecipe(found.caption)) {
        const said = found.caption.replace(/#\S+/g, '').trim().slice(0, 80)
        throw new HttpError(422, 'reel_no_recipe', said
          ? `This reel’s caption only says “${said}”, with no ingredients or steps, and Instagram never lets apps see the video itself. If you have the recipe, paste it below.`
          : 'This reel has no caption, and Instagram never lets apps see the video itself. If you have the recipe, paste it below.')
      }
      return { parts: [{ text: `${linkInstruction('instagram')}\n\nCaption:\n${found.caption.slice(0, 6000)}` }], cacheKey: sha('igr:' + code) }
    }
    const page = await fetchPage(info.canonical)
    const structured = page.jsonld ? `\n\nStructured recipe data (schema.org):\n${JSON.stringify(page.jsonld).slice(0, 20000)}` : ''
    if (!page.jsonld && page.text.length < 200) throw new HttpError(422, 'not_a_recipe', 'I could not find a recipe on that page.')
    return { parts: [{ text: `${linkInstruction('web')}\n\nPage title: ${page.title}${structured}\n\nPage text:\n${page.text.slice(0, 14000)}` }], cacheKey: sha(info.canonical) }
  }

  /** Shared by link, video and note: quota, LLM, language, cache. Returns every dish's recipe (usually one) and
   * whether it came from the cache. A multi-dish source costs one recipe from the daily limit, like any other read. */
  async function run({ device, parts, cacheKey, forceEnglish }) {
    const cached = cacheKey && store.getCache(cacheKey, config.cacheDays)
    if (cached) return { recipes: Array.isArray(cached.recipes) ? cached.recipes : [cached], cached: true }
    const slot = store.reserve(device, config.deviceDailyLimit, config.globalDailyLimit)
    if (!slot.ok) {
      throw new HttpError(429, slot.reason === 'global' ? 'busy_today' : 'daily_limit',
        slot.reason === 'global' ? 'Yum Yum has read a lot of recipes today. Please try again tomorrow.' : 'You have used today’s recipes. Cached recipes still open, and new ones are back tomorrow.',
        { remaining: slot.remaining })
    }
    try {
      const { recipe: first, others } = await extract(parts)
      const lang = forceEnglish ? { language_code: 'en', language_name: 'English' } : checkLanguage(first)
      const raw = [first, ...(others.length ? await extractOthers(parts, first, others) : [])]
      const recipes = []
      for (const r of raw) {
        // one source, one language: the first dish decides it for all of them
        const recipe = { ...r, someone_talks: first.someone_talks, language_code: lang.language_code, language_name: lang.language_name }
        // nutrition from the USDA database: the model only picks which food each ingredient is
        recipes.push({ ...recipe, nutrition: computeNutrition(recipe, await matchIngredients(provider, recipe)) })
      }
      if (cacheKey) store.putCache(cacheKey, recipes.length > 1 ? { recipes } : recipes[0])
      return { recipes, cached: false }
    } catch (e) {
      // nothing useful came back and nobody was charged by the LLM for a bad answer: give the slot back for our own errors only
      if (e instanceof HttpError && ['not_configured', 'timeout', 'llm_unreachable', 'busy', 'llm_error', 'llm_empty', 'llm_bad_output'].includes(e.code)) store.refund(device)
      throw e
    }
  }

  return {
    async fromLink({ url, caption, device, used = [] }) {
      const info = classifyUrl(url)
      const { parts, cacheKey } = await sourceParts({ info, caption })
      const out = await run({ device, parts, cacheKey })
      return present(out.recipes, used, { cached: out.cached, source: info.type, remaining: store.remaining(device, config.deviceDailyLimit) })
    },
    /** A video the person chose (a saved reel or a screen recording), already on disk; hash = sha256 of its bytes. */
    async fromVideo({ path, size, mimeType, hash, device, used = [] }) {
      const cacheKey = sha('video:' + hash)
      const cached = store.getCache(cacheKey, config.cacheDays)
      // don't upload anything if they are out of recipes for today (cached ones still open)
      if (!cached && store.remaining(device, config.deviceDailyLimit) <= 0) {
        throw new HttpError(429, 'daily_limit', 'You have used today’s recipes. Cached recipes still open, and new ones are back tomorrow.', { remaining: 0 })
      }
      let file = null
      try {
        if (!cached) {
          file = await provider.uploadVideo(path, mimeType, size)
          if (file.seconds && file.seconds > config.maxVideoSeconds) {
            throw new HttpError(422, 'video_too_long', `That video is ${Math.round(file.seconds / 60)} minutes long. Recipe videos up to ${Math.round(config.maxVideoSeconds / 60)} minutes work.`)
          }
        }
        const parts = file ? [{ file_data: { mime_type: file.mimeType, file_uri: file.uri } }, { text: linkInstruction('video') }] : []
        const out = await run({ device, parts, cacheKey })
        return present(out.recipes, used, { cached: out.cached, source: 'video', remaining: store.remaining(device, config.deviceDailyLimit) })
      } finally {
        if (file) provider.deleteFile(file.name) // gone from Google's side as soon as it has been read
      }
    },
    async fromNote({ text, makes, device, used = [] }) {
      const t = String(text || '').trim()
      if (t.length < 20) throw new HttpError(400, 'note_too_short', 'Write a bit more so I can build a recipe from it.')
      if (t.length > config.maxNoteChars) throw new HttpError(400, 'note_too_long', 'That note is too long.')
      if (!isEnglishNote(t)) throw new HttpError(422, 'note_not_english', 'Please write the note in English.')
      const parts = [{ text: `${noteInstruction(makes)}\n\nNote:\n${t}` }]
      const out = await run({ device, parts, cacheKey: null, forceEnglish: true })
      return present(out.recipes, used, { cached: false, source: 'note', remaining: store.remaining(device, config.deviceDailyLimit) })
    },
  }
}
