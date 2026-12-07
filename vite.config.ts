import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base ("./") works cleanly on GitHub Pages subpaths (/repo-name/) and root domains.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
