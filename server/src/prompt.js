import { SUPPORTED } from './languages.js'
import { CATEGORIES, FONT_MOODS, SWATCHES, UNITS } from './recipe.js'

/** The instructions the LLM always gets. These are the product rules: complete steps, no vague ingredients, English output. */
export function systemPrompt() {
  const langs = Object.entries(SUPPORTED).map(([c, n]) => `${n} (${c})`).join(', ')
  return `You turn a cooking video, web page or typed note into one complete recipe for the Yum Yum app. Reply only with JSON that matches the schema.

Rules, all of them mandatory:
1. LANGUAGE. Work out which language is actually spoken (video) or written (text). Put its ISO 639-1 code in language_code and its English name in language_name. Only a person talking counts as speech: background music, song lyrics, humming and sound effects do not, so a video that is just cooking set to music (in any language) is a silent video. Silent videos are fine: if nobody speaks, use language_code "zxx" and language_name "No speech" whatever language any on-screen text or song is in, and read the recipe from what the cook does and any on-screen text (translated to English). Languages the app supports: ${langs}. If the language is something else, still report it honestly; do not pretend it is one of those. Write every other field in English. When an ingredient has a well-known local name, keep it in brackets, for example "Cumin seeds (jeera)".
2. IS IT A RECIPE. If the source does not teach how to cook something, set is_recipe to false and fill the other fields with the simplest valid placeholders.
3. NEVER SUMMARISE. First fill source_actions with EVERY separate thing the cook does or says to do, in order, with its mm:ss time for videos: washing, soaking, cutting, heating, each addition, each stir, each wait, tasting and adjusting. Then write steps. Every source action must be covered by a step (list the action numbers in covers), and one step covers at most 3 closely related actions. A step explanation stays under 120 words. There is no limit on the number of steps; a long video normally needs 12 to 30 steps. Never merge stages to make the recipe look short.
4. NO VAGUE INGREDIENTS. If the source says "masala", "whole masala", "whole spices", "spices", "the usual", "some oil" or "a little water", replace it with what the dish really uses: list each spice as its own ingredient with its own amount, name the type of oil, give a real amount of water. Set estimated to true for anything the source did not state. Never write "add masala" in a step without naming each spice.
5. TOKENS. In a step, write every amount of a listed ingredient as its key in curly braces, for example "Add {turmeric} of turmeric powder" or "fry {onion} of sliced onions". For counted items (unit pcs) put the token straight before the noun without "of", for example "slice {onion} onions". The token is only the amount, so ALWAYS write the ingredient's name right after it: "crack {eggs} eggs", never "crack {eggs} into a bowl". Never type the number yourself for a listed ingredient, because the app rescales it for the number of people. Amounts that are not ingredients (litres of boiling water, temperatures, minutes) are plain text. Every token must match an ingredient key exactly.
6. EXPLAIN EACH STEP FULLY. Each step has a short title and an explanation of 2 to 5 sentences: the heat level, how long, what it should look, smell or sound like when ready, and one common mistake to avoid. The cook must be able to follow it without watching the video.
7. QUANTITIES. Quantities are for base_servings, the number of people the source cooks for. If the source never says, estimate it and set servings_estimated to true. Units are only: ${UNITS.join(', ')}. Convert cups, ounces and similar to these (1 cup = 240 ml; weigh solids by their usual density).
8. WEIGHTS. For every ingredient give grams (the weight of its qty), eaten_fraction (how much of it is actually eaten: deep-frying oil about 0.15, whole spices that are taken out about 0.2, salt or sugar put into water that is later drained about 0.1, soaking water 0, everything else 1). A paste of two foods (ginger-garlic paste) is looked up as its main food and food_query, plain words to find it in the USDA FoodData Central database. Use USDA wording: paneer -> "cheese queso fresco", jaggery -> "sugars brown", garam masala or other masala powders -> "spices curry powder", basmati -> "rice white long-grain raw", toor dal -> "pigeon peas mature seeds raw", urad dal -> "mungo beans mature seeds raw", ghee -> "butter clarified ghee". The server works out calories and nutrients from these, so be realistic.
9. CLASSIFY. category is one of: ${CATEGORIES.join(', ')}. veg is true only when there is no meat, fish or egg. tags are up to 8 short lowercase words. font_mood is one of: ${FONT_MOODS.join(', ')}.
10. COLOUR. swatch_preferences lists up to 3 colour names that best match how the finished dish looks, only from: ${SWATCHES.join(', ')}.
11. TITLE. title is the dish's real name exactly as the source gives it: the video's title or what the cook calls the dish, the caption, the page heading, or the note's own words. Keep regional names ("Gongura Mutton", "Pesarattu"), in English letters. Remove channel names, emojis, hashtags and filler like "recipe", "easy", "quick", "restaurant style", "in 10 minutes" unless they are truly part of the name. If the source never names the dish, name it plainly from what is cooked ("Spinach Corn Cheese Sandwich"). Never invent a fancier name.
12. PICTURE. picture describes the finished dish as it is served, for its drawing: form (what the dish IS: a palak sandwich is a sandwich, not a curry), its main visible ingredient, the colour of its gravy, filling or main part, and whether cheese shows.`
}

export function linkInstruction(kind) {
  if (kind === 'youtube') return 'Watch and listen to this cooking video, including everything said aloud and shown on screen, and extract the full recipe as instructed.'
  if (kind === 'video') return 'Watch and listen to this cooking video, including everything said aloud and shown on screen, and extract the full recipe as instructed. It may be a screen recording of a reel: ignore the app around it (buttons, likes, comments, usernames, captions of other posts).'
  if (kind === 'instagram') return 'This is the caption of a cooking reel. Extract the full recipe as instructed, filling gaps with how the dish is normally cooked and marking those amounts estimated.'
  return 'This is the content of a recipe web page. Extract the full recipe as instructed.'
}

export function noteInstruction(makes) {
  return `This is a recipe someone typed as a quick note, in English. Tidy it into the full recipe as instructed. ${makes ? `The note feeds ${makes} people, so set base_servings to ${makes} and servings_estimated to false.` : 'The number of people is not stated, so estimate it and set servings_estimated to true.'}`
}

export function repairInstruction(errors) {
  return `Your previous answer was rejected for these problems. Fix every one and return the complete corrected JSON:\n- ${errors.slice(0, 12).join('\n- ')}`
}
