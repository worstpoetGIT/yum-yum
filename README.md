# Yum Yum

*Paste a cooking video, get the whole recipe.*

[![Test and build](https://github.com/worstpoetGIT/yum-yum/actions/workflows/build.yml/badge.svg)](https://github.com/worstpoetGIT/yum-yum/actions/workflows/build.yml)

<p align="center"><img src="docs/screenshots/home.jpg" alt="The Home page: paste a link, write a note or choose a video, with the three most recent recipes below" width="300">&nbsp;&nbsp;<img src="docs/screenshots/home-dark.jpg" alt="The same Home page in Dark mode" width="300"></p>

### App Idea

Most of the recipes I cook come from YouTube and Instagram. The problem is that half of them never say the amounts. The cook says "add a little masala", throws in a handful of something and moves on. A lot of them are in Telugu, Hindi or Tamil, and there's no written recipe anywhere. I kept pausing, rewinding and guessing.

So I built Yum Yum. You give it a link, it watches the video (or reads the page), and it writes out **one complete recipe in English**: every ingredient with an amount, every spice named on its own (never just "masala"), and every step explained instead of summarised. Then it asks **"How many stomachs?"** and scales everything to the number of people eating. Halves count, so a light eater can be 0.5.

Like my other apps, [`$?`](https://github.com/worstpoetGIT/dollar-q) and [pidash](https://github.com/worstpoetGIT/pidash), it costs nothing to run: free AI tiers, a free cloud server and public-domain nutrition data. I made it for my family and friends, so it isn't on any app store.

### Sign in

The first screen asks for your email. You get a 6-digit code, and there's no password. Signing in lets your recipes follow you to another phone and lets a family share a grocery list. The drawing on this screen is my own.

<p align="center"><img src="docs/screenshots/signin.jpg" alt="Sign in: a drawing of a person on a chair, the line 'Give me your email so I can void your privacy' and the email box" width="300"></p>

### Getting a recipe in

The Home page has three ways in:

1. **Paste a link.** A YouTube video (normal, Shorts or live), an Instagram reel or post, or any recipe web page. The small clipboard button pastes the link for you. You can also share a video to Yum Yum straight from the YouTube or Instagram share menu, on iPhone and Android.
2. **Write a note.** Type the recipe any way you like, as messy as you want ("fry onion till brown, add chicken, cook 20 min"), say how many people it makes, and tap **Tidy it up**. Notes are English only for now.
3. **Choose a video.** A reel you saved, or a screen recording of one, up to 10 minutes. This is for Instagram reels whose caption has no recipe in it, because Instagram doesn't let apps open reels.

<p align="center"><img src="docs/screenshots/note.jpg" alt="Write a note: a messy chicken recipe typed in, 'This makes 4 people' and the Tidy it up button" width="300"></p>

Videos can be in **English, Telugu, Hindi, Tamil, Kannada or Malayalam**. The language is detected on its own, there's nothing to set. Whatever the language, the recipe comes out in English, keeping the cook's word in brackets where it helps, like *cumin (jeera)*. Videos with only music and on-screen text work too. A video in any other language gets a plain "Language not detected" and doesn't use up anything.

**One video, many dishes.** If a video teaches five dishes, you get five separate recipes, all saved at once.

**No duplicates.** If you share a link that's already in your recipes, the app refuses straight away: *"Recipe is already saved, so I don't want to save a duplicate."* It knows it's the same video however the link was copied (youtu.be, Shorts, tracking bits on the end).

### While it reads

Reading a video takes a little while, usually under a minute. A pressure cooker shakes and whistles while the steps tick through: opening the link, watching and listening, writing every step in English, working out nutrition. If you lock the phone or the app gets closed, the read keeps going on the server and the app picks it up again when you come back.

<p align="center"><img src="docs/screenshots/loading.jpg" alt="The loading screen: a pressure cooker above the steps Opening the link, Watching and listening, Writing every step in English, Working out nutrition" width="300"></p>

### How many stomachs?

Before the recipe opens, it asks how many people are eating. Plus and minus go in halves. Every amount follows this number, in the ingredient list and inside the steps.

<p align="center"><img src="docs/screenshots/stomachs.jpg" alt="How many stomachs: a big 3 with minus and plus, and 'Halves count. One light eater? Try 2.5.'" width="300"></p>

### The recipe

Each recipe has a drawing of the finished dish, the time it takes, the cuisine and the type of dish, then three parts:

- **Ingredients**, as a row of cards you turn like a wheel. Each card has a drawing of the ingredient, its amount for your number of stomachs, and a **+** that puts it on the grocery list. **Add all to the grocery list** does them all at once.
- **Nutrition**, the same kind of wheel: energy, protein, carbs, fat, saturated fat, fibre, sugar, cholesterol, sodium, potassium, calcium, iron, vitamin A and vitamin C, per stomach and for the whole pot.
- **Instructions**, every step with a title and a proper explanation, with the amounts underlined where they're used.

<p align="center"><img src="docs/screenshots/recipe.jpg" alt="A recipe: Chilli Garlic Maggi with its drawing, the ingredient wheel and the start of nutrition" width="250">&nbsp;<img src="docs/screenshots/ingredients.jpg" alt="The ingredient wheel and the nutrition wheel" width="250">&nbsp;<img src="docs/screenshots/steps.jpg" alt="The instructions, with the amounts marked inside each step" width="250"></p>

At the bottom are **Share with family**, **Edit** (change any amount or name, how many people it feeds and the time) and **Delete**. Every recipe also gets its own colour, picked so no two of your recipes look the same. The **Colour** button changes it.

**The drawings.** Everything is drawn in a crayon-print style: black crayon lines and four spot colours (blue, red, mustard and green). Each ingredient has its own drawing, and the rule is that a picture is either right or neutral, never wrong: if the app doesn't know what something looks like, it shows a plain bowl instead of guessing. The dish drawing on top is chosen from how the dish looks when it's served at the end of the video.

### Recipes

All your recipes, newest first, with a search box (title, ingredient or tag) and filters: **Veg**, **Non-veg** and dish types like Soup or Snack. Home shows only the last three.

<p align="center"><img src="docs/screenshots/saved.jpg" alt="Recipes: search, the Veg and Non-veg filters, and the saved recipes with their drawings" width="300"></p>

### Grocery list

One list for everything you need to buy. The same ingredient from two recipes is added up into one line, and each line says which recipe it's for. You can type your own items too. Tick something and it moves to **In the basket**.

In a family, everyone sees the same list: one person adds, another ticks it off in the shop, and each line says who added it and who got it.

<p align="center"><img src="docs/screenshots/grocery.jpg" alt="The grocery list shared with a family: items with drawings, amounts, the recipe each is for and who added it" width="300"></p>

### Family

Start a family and invite people with an 8-letter code. A code works for a week, for up to 5 people. Everyone in the family shares one grocery list, and you can share any of your recipes with them. The person who started the family can remove members, and anyone can leave. This page is also where you see how many new recipes you have left today, sign out, or delete your account.

<p align="center"><img src="docs/screenshots/family.jpg" alt="Family: the shared grocery list card, the members, Invite someone and Leave, and the account section" width="300"></p>

### Moving around

There are no tab buttons. The four main pages (Home, Recipes, Grocery list and Family) sit side by side, and you **swipe left or right** to go from one to the next. Each one has a small *Swipe to shift* line so new people know. Every button, card and swipe gives a small haptic tick.

The round button at the top right of Home switches between **System**, **Light** and **Dark**. Light is cream paper, Dark is pure black.

When the app opens, a short splash plays: cutlery drops to the floor with a crash, a pan flips food onto a plate, and *Yum Yum* gets written on top, ending with a little bell.

### What's not in the app, on purpose

- No AI-generated pictures. Every drawing is made by hand in code.
- No ads, no tracking, no analytics.
- No password. The email code is the only way in.
- No way to save the same link twice.
- No made-up amount passed off as real: when the video doesn't say how much, the recipe marks it as estimated.

### Install

Download the files from the [Releases](../../releases) page.

**Android**

1. Download `YumYum.apk` and open it. If Android asks, allow "install unknown apps" for your browser or file manager.
2. It's signed with one fixed key, so later versions install over the top and your recipes stay.

**iPhone**

The iPhone file, `YumYum-unsigned.ipa`, is **not signed**, because Apple only lets you run signed apps and I'm not paying them $99 a year for that. You sign it yourself with a sideloading tool and your own Apple ID. A free Apple ID signature lasts 7 days, so the app needs signing again every week, and a free Apple ID allows only 3 sideloaded apps at once.

The address of my server is built into these files. To run your own, see [Build it yourself](#build-it-yourself).

### Where your data lives

Your recipes and grocery list live **on your phone** first, so the app opens and works without a connection, and changes go up to the server when there is one. The server keeps a copy so a second or a new phone gets everything back, and so a family can share. If two phones change the same thing, the newest change wins.

The server is one small machine on Oracle Cloud's free tier. It stores your email, your recipes, your grocery list and your families. Its database is backed up every night, encrypted, to a computer in my home. **Family, Delete my account** removes your account and everything that is only yours.

When you send a link, the link goes to Google's Gemini so it can watch the video. A recipe read from a link is kept for 60 days and shared, so the next person who pastes the same video gets it straight away without using anything up.

**Daily limits.** The AI runs on free tiers that everybody shares, so each person can read up to 50 new recipes a day, and the whole server about 150. Opening a recipe someone already read is free.

### Tech Stack

| Part | What I used |
|---|---|
| App UI | Plain JavaScript modules, no framework, one CSS file with CSS variables for Light and Dark |
| Build | Vite 8 |
| Phone shell | Capacitor 8 for iPhone and Android, with an iOS Share Extension and an Android share target |
| Native plugins | Haptics, Status Bar (always hidden), Clipboard, App (share links), Keyboard, Native Audio (the splash sounds), Secure Storage (the sign-in token in the Keychain or Android Keystore) |
| Fonts | Shantell Sans for recipe titles and EB Garamond for text, bundled with Fontsource |
| Phone storage | IndexedDB, for the recipes and lists and the baked drawings |
| Server | Node 22 and Fastify 5, with rate limits |
| Server database | SQLite through Node's built-in `node:sqlite` |
| Reading videos | Google Gemini (free tier). The YouTube link is handed to Gemini, which watches and listens to the video itself. Several Gemini models are tried in order when one is busy |
| Text backup | Groq (free tier), for notes, web pages and nutrition matching when Gemini is busy. Videos always go to Gemini |
| Video details | YouTube Data API, for the real title and description |
| Nutrition | USDA FoodData Central (public domain), 8,146 foods bundled with the server |
| Sign-in email | Nodemailer over SMTP |
| Hosting | One Always Free Arm VM on Oracle Cloud, Docker Compose, Caddy for HTTPS |
| CI | GitHub Actions: tests and a web build on every push and pull request, then an Ubuntu runner builds the APK and a macOS runner builds the IPA. All actions are pinned to a commit |
| Targets | Android 7 and up, iOS 15 and up |

The app is about 4,500 lines and the server about 1,800.

### How it works

**Reading a link.** The app sends the link to `POST /v1/recipe/link`, and the server reads it depending on what it is:

| Link | How it's read |
|---|---|
| YouTube | The public URL goes straight to Gemini as a video, and Gemini watches and listens to it. The server never downloads or scrapes it. The official YouTube Data API adds the real title and description, which often list exact amounts |
| Instagram | Instagram doesn't let apps open reels, so the server reads only the public caption from Instagram's embed page. If the caption has no recipe, the app asks for the video file instead |
| Video file | Uploaded to the server (250 MB at most), handed to Gemini's file API, and deleted from Google as soon as it's read |
| Web page | Fetched once, 2 MB at most, never from a private or local network address. A page with recipe markup (schema.org) is used as it is, otherwise its readable text |
| Note | Sent as text |

**Rules on every answer.** The model answers in a fixed JSON shape, and the server checks it before anyone sees it (`server/src/recipe.js`):

- The model first lists every action in the video with its time, and every step has to say which actions it covers, so nothing gets dropped or merged away.
- "Masala" or "spices" on its own is refused: each spice has to be its own ingredient.
- Amounts inside the steps are `{key}` tokens that point at an ingredient, so the app can scale them. A token that points nowhere is refused.
- The language has to be one of the six, and the video has to be a recipe.
- An answer that breaks a rule goes back to the model with the list of problems, twice at most. If it still fails, it's refused and never cached.

**Nutrition.** The model doesn't guess calories. It weighs each ingredient in grams (and how much is actually eaten: most frying oil and whole spices aren't) and picks the matching food from a short list the server finds in the USDA data. The server does the arithmetic, so the same weights always give the same numbers, and they scale with the stomachs.

**Scaling.** A recipe is stored for the number of people the cook made it for. The app multiplies by your stomachs and rounds to kitchen amounts (teaspoons, grams, pieces). Amounts you edit by hand stay as you typed them.

**Sync.** Everything on the phone is an item with a scope: `u:<you>` for your own things and `h:<family>` for a family's. The phone pushes what changed and pulls what's new since its last cursor for each scope. A deleted item leaves a marker, so the delete reaches every phone, and someone who joins a family late still gets everything in it.

**Drawings.** The drawings are written once as colour cartoons in SVG (`app/src/icons.js`). At start, `app/src/sketch.js` makes a crayon-print twin of each one, sorting every colour into one of the spot colours and adding a wobble-and-grain filter. Those filters are slow on an iPhone, so `app/src/bake.js` draws each print into a picture once and keeps it in IndexedDB. After that, moving a drawing costs almost nothing, which keeps scrolling and swiping smooth.

**One size for every phone.** The layout is made for a 393-point-wide iPhone and scaled to the phone's real width (between 88% and 112%), so nothing reflows on a small Android or a big Pro Max.

### Project layout

```
app/                    the phone app
  index.html            every screen, and the content security policy
  src/
    main.js             screens, swiping, reading a recipe, the wheels, grocery list, family
    data.js             recipes, grocery list and family on top of the local database
    db.js               IndexedDB
    sync.js             push and pull with the server
    api.js              calls to the server, with timeouts
    session.js          the sign-in token in secure storage
    icons.js            the ingredient and dish drawings, and which one goes with what
    sketch.js           turns the drawings into crayon prints
    bake.js             draws each print once and keeps it
    splash.js           the opening animation
    sound.js            the splash sounds
    haptics.js          a tick on every touch
    fit.js              scales the layout to the phone's width
    style.css           the whole look, Light and Dark
  tests/                checks that ingredients and dishes get the right drawings
  ios/                  Capacitor iOS project, with the Share Extension
  android/              Capacitor Android project
  patches/              a small fix to the audio plugin so the splash plays on silent
  resources/            the app icon
server/                 the recipe reader
  src/
    app.js              the routes
    pipeline.js         reading a link, note or video from start to finish
    prompt.js           what the model is told
    recipe.js           the answer's shape and the rules it must pass
    llm.js, groq.js     Gemini and Groq, and falling back between them
    youtube.js          the video's title and description
    instagram.js        reel captions
    web.js, urls.js     fetching recipe pages safely
    nutrition.js        matching ingredients to USDA foods
    auth.js, mail.js    email codes and sessions
    households.js       families and invite codes
    sync.js             the server side of sync
    store.js            the SQLite database
  nutrition/            the USDA food data
  tests/                the server's test suite
  Dockerfile
preview/                the first clickable mock-up of the design
docs/screenshots/       the pictures in this README
.github/workflows/      tests and the app builds
```

### Testing

`npm test` in `server/` runs 89 tests in a few seconds, with no network and no API key. They cover:

- **The rules**: merged steps, missing spices, broken `{key}` tokens and unsupported languages are sent back or refused, and a failure is never cached.
- **Reading**: YouTube links, Instagram captions, uploaded videos, web pages, notes, silent videos, videos with several dishes, and a read that survives the phone locking.
- **Falling back**: a busy or used-up model is skipped and the next one answers; videos never go to the text-only backup.
- **Nutrition**: matching ingredients to USDA foods and the arithmetic per stomach.
- **Sign-in**: codes, wrong guesses, expiry, rate limits, and deleting an account.
- **Families and sync**: invites, leaving, removing someone, newest edit wins, deletes, late joiners, and nobody reading a scope they don't belong to.
- **Limits**: daily quotas, cached recipes staying free, and private network addresses never being fetched.

`npm test` in `app/` checks that ingredients and dishes get the right drawings: for example that an eggplant isn't drawn as an egg, and that a dish's picture shows what's really in it.

The screens, animations, haptics and installs aren't covered by tests. I check those in a headless browser at phone size, with the server mocked, and on my own iPhone.

### Security

- Sign-in codes are stored hashed, live for 10 minutes and allow 5 guesses, and they're rate-limited per email and per network. Sessions are random tokens, and only their hash is stored.
- The sign-in token lives in the Keychain on iPhone and the Keystore on Android, not in web storage.
- A strict content security policy lets the app run only its own code and talk only to its own server.
- The server never fetches a private or local network address and caps what it downloads.
- API keys live only in the server's environment, never in the app or in this repo.
- Every sync request is checked: you only ever see your own items and those of families you belong to.

If you find something I missed, open an issue.

### Build it yourself

You need Node 22 or newer.

**Server**

```bash
cd server
npm ci
GEMINI_API_KEY=... npm start      # port 8090, database in ./data/yumyum.db
npm test
```

All settings are environment variables, listed in [server/README.md](server/README.md). Without SMTP settings, sign-in codes can't be emailed. For local testing, `DEV_LOGIN_LOG=1` writes them to the log instead (never in production).

**App**

```bash
cd app
npm ci
npm run dev                        # browser preview, /v1 forwarded to a server on :8099
VITE_API_BASE=https://your-server npx vite build && npx cap sync
```

Then run `./build-ios.sh` on a Mac with Xcode for the iPhone, or `./gradlew assembleRelease` inside `android/`. The workflow in `.github/workflows/build.yml` does both on every push to `main` and makes two unsigned files. It needs the repository variable `YUMYUM_API_BASE`, your server's address. I sign the APK on my own machine with a key that never gets uploaded anywhere.

### License

MIT, see [LICENSE](LICENSE), with two exceptions: the sign-in drawing is my own artwork (all rights reserved), and the plate-breaking sound in the splash belongs to its creator (credited in LICENSE). The bell sound was made for this project and is MIT.
