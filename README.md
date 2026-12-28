# Volcano, violin booking site

Arabic (`/`) and English (`/en/`) landing page, booking form, and a dashboard at `/dash/`.

- `src/content.json`: all content, prices, theme. The dashboard edits the same data.
- `src/config.json`: site address and backend link.
- `public/js/render.js`: the one renderer used by the build, the live site and the dashboard preview.
- `backend/Code.gs`: Google Apps Script + Sheets backend. Setup: [backend/SETUP.md](backend/SETUP.md) (Arabic).
- `node build.mjs` builds `dist/`. `node test/backend.test.mjs` tests the backend. `python test/e2e.py real|demo` tests the whole flow (needs Playwright; written before the form became WhatsApp only, so its form steps need updating).
- `python test/og.py` remakes the share images. Run it if prices change.

Own domain: set `siteUrl` in `src/config.json`, then add the domain in the repo's Pages settings.

Photos: hero by [Yash Sant](https://unsplash.com/photos/brown-violin-on-black-textile-kg4bbebsBA0), teacher section by [Ria Nurul Kamariah](https://unsplash.com/photos/a-violin-sitting-on-top-of-sheet-music-Ro7BTZEuqwE), articles by [ethan](https://unsplash.com/photos/a-violin-and-a-bow-laying-on-a-bed-wnU4CcoB8kI), [Raymond Petrik](https://unsplash.com/photos/a-violin-and-bow-rest-on-a-wooden-surface-MwiVcpSElHs), [The Met](https://unsplash.com/photos/violin-with-dark-fingerboard-GIjJs86wAhA), [Johanna Vogt](https://unsplash.com/photos/brown-violin-H7kVzJgum3M), [Ani Adigyozalyan](https://unsplash.com/photos/a-close-up-of-a-violin-on-a-table-2n4REtL9XHo), [Ria Nurul Kamariah](https://unsplash.com/photos/a-violin-sitting-on-top-of-a-white-chair-J3saetBXWBQ). All Unsplash licence. Fonts: OFL.
