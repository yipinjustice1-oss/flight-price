import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/* Two builds of the same code. The normal one is for GitHub Pages. "page" is for a private claude.ai page,
   which can't call other sites: the map is a still picture there and the exchange rate is a saved one. */
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), tailwindcss()],
  /* Pictures and saved prices live in the top folder, so the build leaves them out. */
  publicDir: false,
  build: { outDir: mode === "page" ? "dist-page" : "dist", assetsInlineLimit: 0, chunkSizeWarningLimit: 800 },
}));
