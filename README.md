# Volcano, violin booking site

https://volcano-academy.com: Arabic (`/`), English (`/en/`), articles (`/blog/`), dashboard (`/dash/`).

- `src/worker.mjs`: the Cloudflare Worker. Draws pages from the latest published content and serves the dashboard API (`/api`). Data is in D1.
- `src/site.mjs`, `public/js/render.js`: all pages. `src/content.json` is only the starting content; after the first publish the dashboard's version in D1 is used.
- The booking form opens WhatsApp only and stores nothing.
- Deploy: `npm install`, then `npm run deploy` (needs the `cf` CLI signed in). Not deployed by GitHub.
- Forgot the dashboard password: `node tools/new-password.mjs <file>`, then run the printed SQL with `cf d1 query <database id> --sql "..."`.
- Local check: `npx cf dev --port 8799`, then `python test/check.py`.
- `python test/og.py` remakes the share images. Run it if prices change.

- `public/js/season.js`: New Year ribbon opening (home, each time the site is opened) and snow. Defaults are `SEASON` in `render.js`; edited in the dashboard (theme tab). See it any time with `/?open=1`.
- `public/js/mode.js`: day / night. The default is set in the dashboard (theme). `python test/look.py ar "" 1440 900 day` takes local screenshots.
- After each publish the Worker tells Bing and others about the pages through IndexNow.

Photos, all Unsplash licence: [Roberto Delfanti](https://unsplash.com/photos/brown-violin-with-white-background-M6-6v-vZhHc) (day), [Michelen Studios](https://unsplash.com/photos/brown-violin-with-black-background-Do1EdrDi1ac) (night), Ani Adigyozalyan, Kit, Xingchen Yan, Circe Denyer, Joel Timothy, Raymond Petrik, Ria Nurul Kamariah, ethan, The Met, Johanna Vogt, Natalie Kinnear, Baher Khairy, Imre Zsolt. Font: Alexandria (OFL).

## Pictures for Google Images
`python test/posters.py` draws Volcano's own posters and charts (no prices on them) into `public/assets/` and JPG copies into `Social/Violin Posters`. In an article, a line like `![description](assets/name.webp)` shows a picture. `sitemap.xml` lists every page's pictures.
