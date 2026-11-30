# Yum Yum app

iPhone and Android app (Vite + Capacitor 8). The screens come from `preview/`, wired to the real server.

- `npm run dev`: browser preview on :5212; `/v1` is forwarded to a server on :8099 (start it with `DEV_LOGIN_LOG=1` to read sign-in codes from its log)
- phone builds: `VITE_API_BASE=https://your-server npx vite build && npx cap sync`, then `./build-ios.sh` on a Mac or `./gradlew assembleRelease` in `android/`
- CI builds both unsigned on every push to main (needs the repository variable `YUMYUM_API_BASE`)

What it does: email sign-in (token in Keychain/Keystore), paste a link or write a note, "how many stomachs?" with halves,
recipe with scaled amounts, ingredient pictures (right or neutral, never wrong), USDA nutrition per stomach, saved recipes with
search and filters, a shopping list shared with the family, family invites, offline-first sync, the splash with its sounds
(native ambient audio: mixes with music, respects the silent switch), status bar hidden, light/dark from the system.
