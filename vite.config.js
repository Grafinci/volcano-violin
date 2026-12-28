import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
export default defineConfig({ publicDir: ".static", plugins: [cloudflare()], optimizeDeps: { entries: [] }, server: { watch: { ignored: ["**/test/**"] } } });   // .static is made by: node build.mjs
