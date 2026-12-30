import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import fs from "node:fs";

// Copies the global design-token stylesheet into dist/ so consumers can
// import "@xeon/ui/dist/styles.css" once in their app entry point.
const copyGlobalCss = () => ({
  name: "copy-global-css",
  writeBundle: async () => {
    const src = path.resolve(__dirname, "src/styles/globals.css");
    const outDir = path.resolve(__dirname, "dist");
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(src, path.resolve(outDir, "styles.css"));
  },
});

export default defineConfig({
  plugins: [react(), copyGlobalCss()],
  build: {
    lib: {
      entry: path.resolve(__dirname, "src/index.ts"),
      name: "XeonUi",
      formats: ["es", "cjs"],
      fileName: (format) => `index.${format === "es" ? "esm" : "cjs"}.js`,
    },
    rollupOptions: {
      external: ["react", "react-dom"],
      output: {
        globals: { react: "React", "react-dom": "ReactDOM" },
        assetFileNames: "styles.css",
      },
    },
    emptyOutDir: true,
  },
});
