/**
 * Builds the embeddable widget into public/widget/ (served by the portal at
 * /widget/*):
 *
 *   signpostcare.js        classic IIFE loader (the one-line embed)
 *   signpostcare.core.js   ES module: <signpost-care> element + bot UI
 *   assets/*-[hash].js    lazy chunks (three.js avatar, relay client)
 *   demo.html             fictional "Sample Clinic" page for manual testing
 *
 * Two builds: the core (ES, code-split) is this config; the loader is a
 * nested IIFE build run from `closeBundle`, because one Rolldown output
 * can't be both code-split ESM and a single classic script.
 * Run: npm run build:widget
 */
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { build, defineConfig, type Plugin } from "vite";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const ROOT = r("../");
const OUT = r("../public/widget");
const alias = { "@": r("../src") };
const define = { "process.env.NODE_ENV": JSON.stringify("production") };

/**
 * Initial-load budget (gzip). What a host page pays before anyone opens the
 * bot: the classic loader plus the core module (bot UI + bundled packs).
 * three.js and the relay client are lazy chunks and are NOT counted, so a
 * static import of either would blow this budget and fail the build.
 */
const BUDGET_GZIP_KB = { "signpostcare.js": 4, "signpostcare.core.js": 280 } as const;

function enforceBudget() {
  for (const [file, kb] of Object.entries(BUDGET_GZIP_KB)) {
    const size = gzipSync(readFileSync(`${OUT}/${file}`)).length / 1024;
    const line = `${file}: ${size.toFixed(1)} kB gzip (budget ${kb} kB)`;
    if (size > kb) throw new Error(`Widget size budget exceeded. ${line}`);
    process.stdout.write(`  budget ok  ${line}
`);
  }
}

function loaderAndDemo(): Plugin {
  return {
    name: "signpostcare-loader-and-demo",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "demo.html",
        source: readFileSync(r("./demo/demo.html"), "utf8"),
      });
    },
    async closeBundle() {
      await build({
        configFile: false,
        root: ROOT,
        publicDir: false,
        logLevel: "warn",
        resolve: { alias },
        define,
        build: {
          outDir: OUT,
          emptyOutDir: false,
          target: "es2018",
          minify: true,
          lib: {
            entry: r("./loader.ts"),
            formats: ["iife"],
            name: "SignpostCareLoader",
            fileName: () => "signpostcare.js",
          },
        },
      });
      enforceBudget();
    },
  };
}

export default defineConfig({
  root: ROOT,
  base: "./",
  publicDir: false,
  plugins: [react(), tailwindcss(), loaderAndDemo()],
  resolve: { alias },
  define,
  build: {
    outDir: OUT,
    emptyOutDir: true,
    target: "es2022",
    minify: true,
    cssCodeSplit: false,
    modulePreload: false,
    reportCompressedSize: true,
    rolldownOptions: {
      input: { core: r("./core.ts") },
      preserveEntrySignatures: "strict",
      output: {
        format: "es",
        entryFileNames: "signpostcare.core.js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
});
