# Yum Yum

Paste a cooking video or recipe page, or type a quick note, and get back one complete recipe:
every step explained, every spice named with an amount, scaled to how many people are eating ("how many stomachs?", halves allowed).

Cooking videos are understood in **English, Telugu, Hindi, Tamil, Kannada and Malayalam** (more languages, including Marathi, later).
Everything is written out in English.

## What is here
| Folder | What |
|---|---|
| `server/` | The recipe reader API (Node, Fastify, SQLite, Gemini). See [server/README.md](server/README.md). |
| `preview/` | A clickable UI preview of the phone app (single HTML file, sample data). Open `preview/index.html` through any static web server. |

## Status
Early. The server reads real videos, has email sign-in, offline sync and family sharing, and passes 52 tests. Food-database nutrition and the phone app are next.

## Cost
Built to run at zero cost: Gemini free tier, an always-free VM, free email for login codes, public-domain nutrition data.

## Licence
MIT. Sounds in `preview/sfx/` were synthesised for this project and are covered by the same licence.
