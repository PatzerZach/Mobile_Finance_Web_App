import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base keeps assets, manifest, and the service worker portable when
// GitHub Pages serves the app from /repository-name/ instead of the domain root.
const githubPagesBase = process.env.VITE_BASE_PATH || "./";

export default defineConfig({
  base: githubPagesBase,
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: true
  }
});
