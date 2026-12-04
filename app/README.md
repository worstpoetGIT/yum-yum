# Yum Yum app

iPhone and Android app (Vite + Capacitor 8). See the [main README](../README.md) for what it does and how it works.

- `npm run dev`: browser preview on :5212; `/v1` is forwarded to a server on :8099 (start it with `DEV_LOGIN_LOG=1` to read sign-in codes from its log)
- `npm test`: checks that ingredients and dishes get the right drawings
- phone builds: `VITE_API_BASE=https://your-server npx vite build && npx cap sync`, then `./build-ios.sh` on a Mac or `./gradlew assembleRelease` in `android/`
- CI builds both unsigned on every push to main (needs the repository variable `YUMYUM_API_BASE`)
- `postinstall` applies `patches/` (the splash sound plays even with the iPhone on silent, mixed with your music)
