import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "volcano-academy",
    compatibilityDate: "2026-12-20",
    entrypoint: "./src/worker.mjs",
    env: { ASSETS: bindings.assets(), DB: bindings.d1({ name: "volcano-academy", id: "a0dcb3b5-02f5-404c-9695-0226d2172ce6" }) },
    // Routes sit in front of the proxied DNS records that came with the domain.
    triggers: [triggers.fetch({ pattern: "volcano-academy.com/*", zone: "volcano-academy.com" }), triggers.fetch({ pattern: "www.volcano-academy.com/*", zone: "volcano-academy.com" })],
    workersDev: false,
    previewUrls: false,
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "none", runWorkerFirst: ["/dash/*"] },
    observability: { enabled: true },
  },
});
