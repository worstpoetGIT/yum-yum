# Yum Yum server

Turns a cooking link (YouTube, Instagram caption, recipe web page) or a typed English note into one complete recipe:
every step explained, every spice named with an amount, amounts as `{key}` tokens so the app can rescale them for any
number of stomachs (decimals included). Open-source, built for the Yum Yum phone app.

## How it reads things
| Input | How |
|---|---|
| YouTube link | the public URL goes straight to Gemini as a `file_data` part. Google reads the video and hears the audio itself (English, Telugu, Hindi, Tamil, Kannada, Malayalam). No scraping, no transcripts downloaded by us. |
| Instagram link | Instagram does not let apps open reels. The server reads the public caption from the reel's embed page; a caption with no recipe answers `reel_no_recipe`, and the app offers to send the video file instead. A pasted caption still works. |
| Video file | `POST /v1/recipe/video` (raw `video/*` body, 250 MB and 10 minutes at most): uploaded to Gemini's file API, read like a YouTube video, then deleted. |
| Web page | normal public fetch (SSRF-guarded, 2 MB cap), schema.org JSON-LD preferred, readable text otherwise. |
| Typed note | English only for now (`note_not_english` otherwise). |

## Rules enforced on every answer (src/prompt.js + src/recipe.js)
- language is detected from what is spoken/written; only the six supported languages pass, anything else is `language_not_supported` ("Language not detected") and names what was heard;
- every step is kept (no cap), each with a title and a real explanation;
- "masala"/"spices" alone is rejected: each spice must be its own ingredient with a `{key}` in the step;
- an answer that breaks a rule is sent back to the model once with the list of problems; a second failure is refused (`bad_recipe`), never cached.

## API
Everything except `/v1/health` and the two sign-in routes needs `Authorization: Bearer <token>`.

**Sign-in (open sign-up, 6-digit email code)**
- `POST /v1/auth/request {email}` -> always `{ok:true}` (never reveals whether an account exists)
- `POST /v1/auth/verify {email, code, device?}` -> `{token, user, created}`; sessions last 180 days and slide with use
- `POST /v1/auth/logout`, `GET /v1/me` (user, families, quota), `DELETE /v1/account {confirm: email}`

**Recipes**
- `POST /v1/recipe/link {url, caption?, used?}`, `POST /v1/recipe/note {text, makes?, used?}`, `POST /v1/recipe/video`, `GET /v1/quota`
- `GET /v1/recipe/job/:rid`: the result of a read that was still running when the phone locked
- `POST /v1/recipe/nutrition` (an edited recipe), `POST /v1/recipe/pictures` (dish pictures for older recipes); neither uses quota
- a video that teaches several dishes answers `recipes: [...]`, one recipe per dish, for one quota slot

**Families** (share recipes, collections and one shopping list)
- `GET/POST /v1/households`, `PATCH /v1/households/:id {name}` (owner), `POST /v1/households/:id/invite` -> 8-letter code (7 days, 5 uses)
- `POST /v1/households/join {code}`, `POST /v1/households/:id/leave`, `DELETE /v1/households/:id/members/:userId` (owner)

**Sync** (offline-first; the phone keeps its own copy)
- `POST /v1/sync/push {changes: [{id, scope, kind, data, updated_at, deleted?}]}` -> `{applied, skipped}`; newest `updated_at` wins
- `POST /v1/sync/pull {cursors: {scope: seq}}` -> `{changes, cursors, more, gone}`
- scopes: `u:<your id>` (private) and `h:<family id>` (shared); kinds: `recipe`, `collection`, `shop_item`, `setting` (private only)

Errors: `{error: {code, message, ...}}`.

## Limits (free tier is shared by everybody)
- fresh recipes per account per day: `USER_DAILY_LIMIT` (50); whole server per day: `GLOBAL_DAILY_LIMIT` (150);
- sign-in: 3 codes per email per 15 min, 10 per IP per hour, 5 guesses per code, codes live 10 minutes;
- recipes for the same link are cached for `CACHE_DAYS` (60) and served to anybody for free;
- Gemini free tier: at most 8 hours of YouTube video per day, public videos only (check current limits in the Gemini docs).

## Run
```
npm install
GEMINI_API_KEY=... npm start        # PORT 8090, DB ./data/yumyum.db
npm test                            # 89 tests, no network, no key needed
```
Environment: `PORT HOST DB_PATH GEMINI_API_KEY GEMINI_MODELS GROQ_API_KEY GROQ_MODELS YOUTUBE_API_KEY CODE_SECRET SMTP_URL MAIL_FROM SESSION_DAYS USER_DAILY_LIMIT DEVICE_DAILY_LIMIT GLOBAL_DAILY_LIMIT CACHE_DAYS MAX_NOTE_CHARS LLM_TIMEOUT_MS TRUST_PROXY`.
`GEMINI_MODELS` is a comma list tried in order (default `gemini-3.5-flash,gemini-3.6-flash,gemini-3-flash-preview,gemini-3.8-flash,gemini-3.7-flash,gemini-3.1-flash-lite,gemini-3.5-flash-lite`). When one is overloaded, slow, out of its daily free quota or retired, the next answers. Optional: `GROQ_API_KEY` (+ `GROQ_MODELS`, default `openai/gpt-oss-120b`) is a text-only backup for notes, web pages and nutrition matching, never for videos; `YOUTUBE_API_KEY` adds the video's real title and description from the YouTube Data API. Google retires models quickly (2.5-flash already refuses new keys), so re-check `GET /v1beta/models` when deploying.

## Nutrition
Calories and nutrients come from USDA FoodData Central (public domain), bundled as `nutrition/usda-foods.json` (8,146 foods, per 100 g).
The model only weighs each ingredient (`grams`, `eaten_fraction` for frying oil, drained salt, removed whole spices) and picks the matching
database food from a short list the server gives it; the server does the arithmetic. Each recipe gets `nutrition.per_serving`
(one serving = one person = one "stomach"), `nutrition.total` for the whole pot, `coverage_pct` and the foods that were used.
Shown: kcal, protein, carbs, fat, saturated fat, fibre, sugar, cholesterol, sodium, potassium, calcium, iron, vitamin A, vitamin C.

## Not built yet
robots.txt check for web pages, audio-only fallback.
