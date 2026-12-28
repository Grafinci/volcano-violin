# Volcano, violin booking site

https://volcano-academy.com: Arabic (`/`), English (`/en/`), articles (`/blog/`), dashboard (`/dash/`).

- `src/worker.mjs`: the Cloudflare Worker. Draws pages from the latest published content and serves the dashboard API (`/api`). Data is in D1.
- `src/site.mjs`, `public/js/render.js`: all pages. `src/content.json` is only the starting content; after the first publish the dashboard's version in D1 is used.
- The booking form opens WhatsApp only and stores nothing.
- Deploy: `npm install`, then `npm run deploy` (needs the `cf` CLI signed in). Not deployed by GitHub.
- Forgot the dashboard password: `node tools/new-password.mjs <file>`, then run the printed SQL with `cf d1 query <database id> --sql "..."`.
- Local check: `npx cf dev --port 8799`, then `python test/check.py`.
- `python test/og.py` remakes the share images. Run it if prices change.

Photos: hero by [Yash Sant](https://unsplash.com/photos/brown-violin-on-black-textile-kg4bbebsBA0), teacher section by [Ria Nurul Kamariah](https://unsplash.com/photos/a-violin-sitting-on-top-of-sheet-music-Ro7BTZEuqwE), articles by [ethan](https://unsplash.com/photos/a-violin-and-a-bow-laying-on-a-bed-wnU4CcoB8kI), [Raymond Petrik](https://unsplash.com/photos/a-violin-and-bow-rest-on-a-wooden-surface-MwiVcpSElHs), [The Met](https://unsplash.com/photos/violin-with-dark-fingerboard-GIjJs86wAhA), [Johanna Vogt](https://unsplash.com/photos/brown-violin-H7kVzJgum3M), [Ani Adigyozalyan](https://unsplash.com/photos/a-close-up-of-a-violin-on-a-table-2n4REtL9XHo), [Ria Nurul Kamariah](https://unsplash.com/photos/a-violin-sitting-on-top-of-a-white-chair-J3saetBXWBQ). All Unsplash licence. Fonts: OFL.
