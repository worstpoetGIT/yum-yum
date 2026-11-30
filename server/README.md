# Yum Yum server

Turns a cooking link (YouTube, Instagram caption, recipe web page) or a typed English note into one complete recipe:
every step explained, every spice named with an amount, amounts as `{key}` tokens so the app can rescale them for any
number of stomachs (decimals included). Open-source, built for the Yum Yum phone app.

## How it reads things
| Input | How |
|---|---|
| YouTube link | the public URL goes straight to Gemini as a `file_data` part. Google reads the video and hears the audio itself (English, Telugu, Hindi, Tamil, Kannada, Malayalam). No scraping, no transcripts downloaded by us. |
| Instagram link | Instagram does not let apps read reels. The app sends the link **and the caption** (share sheet / paste). Without a caption the API answers `needs_caption`. |
| Web page | normal public fetch (SSRF-guarded, 2 MB cap), schema.org JSON-LD preferred, readable text otherwise. |
| Typed note | English only for now (`note_not_english` otherwise). |

## Rules enforced on every answer (src/prompt.js + src/recipe.js)
- language is detected from what is spoken/written; only the six supported languages pass, anything else is `language_not_supported` ("Language not detected") and names what was heard;
- every step is kept (no cap), each with a title and a real explanation;
- "masala"/"spices" alone is rejected: each spice must be its own ingredient with a `{key}` in the step;
- an answer that breaks a rule is sent back to the model once with the list of problems; a second failure is refused (`bad_recipe`), never cached.

## API (header `x-device-id: <8-64 chars>` on everything)
- `GET /v1/health`
- `GET /v1/quota` -> `{limit, remaining}`
- `POST /v1/recipe/link` `{url, caption?, used?: [swatch names]}`
- `POST /v1/recipe/note` `{text, makes?, used?}`

Success: `{recipe, cached, source, remaining}`; `recipe.swatch` is the first colour from the model's preferences that this phone has not used.
Errors: `{error: {code, message, ...}}` with codes `bad_url, bad_device, bad_request, needs_caption, not_a_recipe, language_not_supported, note_not_english, note_too_short, note_too_long, daily_limit, busy_today, busy, timeout, bad_recipe, llm_error, not_configured, slow_down`.

## Limits (free tier is shared by everybody)
- fresh recipes per phone per day: `DEVICE_DAILY_LIMIT` (5); whole server per day: `GLOBAL_DAILY_LIMIT` (150);
- recipes for the same link are cached for `CACHE_DAYS` (60) and served to anybody for free;
- Gemini free tier: at most 8 hours of YouTube video per day, public videos only (check current limits in the Gemini docs).

## Run
```
npm install
GEMINI_API_KEY=... npm start        # PORT 8090, DB ./data/yumyum.db
npm test                            # 31 tests, no network, no key needed
```
Environment: `PORT HOST DB_PATH GEMINI_API_KEY GEMINI_MODELS DEVICE_DAILY_LIMIT GLOBAL_DAILY_LIMIT CACHE_DAYS MAX_NOTE_CHARS LLM_TIMEOUT_MS TRUST_PROXY`.
`GEMINI_MODELS` is a comma list tried in order (default `gemini-3.5-flash,gemini-3.6-flash,gemini-3.1-flash-lite`, all confirmed on a real key on 2026-11-29: about 30 s for a full recipe on 3.5-flash). When one is overloaded, slow or retired the next answers. Google retires models quickly (2.5-flash already refuses new keys), so re-check `GET /v1beta/models` when deploying.

## Not built yet
robots.txt check for web pages, audio-only fallback, email login, per-user history, the app-side colour table sync.
