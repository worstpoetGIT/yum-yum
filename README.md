# Yum Yum

Paste a cooking video or recipe page, or type a quick note, and get back one complete recipe:
every step explained, every spice named with an amount, scaled to how many people are eating ("how many stomachs?", halves allowed).

Cooking videos are understood in **English, Telugu, Hindi, Tamil, Kannada and Malayalam** (more languages, including Marathi, later).
Everything is written out in English.

## What is here
| Folder | What |
|---|---|
| `server/` | The recipe reader API (Node, Fastify, SQLite, Gemini). See [server/README.md](server/README.md). |
| `app/` | The phone app (Vite + Capacitor 8, iPhone and Android). See [app/README.md](app/README.md). |
| `preview/` | The original clickable UI mock-up with sample data. |

## Status
Early. The server reads real videos, has email sign-in, offline sync, family sharing and USDA-database nutrition, and passes 58 tests. The phone app (iPhone + Android) is in `app/`; it runs against the server and is waiting for the server to be deployed.

## Cost
Built to run at zero cost: Gemini free tier, an always-free VM, free email for login codes, public-domain nutrition data.

## Licence
MIT, with two exceptions listed in LICENSE: the sign-in illustration (all rights reserved) and the splash's plate-breaking sound ("Plate Breaking Sound Effect" from the YouTube channel #1 Sound FX!). The service bell and the sounds in `preview/sfx/` were synthesised for this project and are MIT.
