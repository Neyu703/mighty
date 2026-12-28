import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { APP_NAME, DB_NAME } from "./src/config/app";
import { splash } from "./src/splash/plugin";

const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
const ICONS = ["icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

/** Writes the manifest, fills in the app name and lists every built file in the service worker. */
function installable(): Plugin {
  const manifest = JSON.stringify({
    name: APP_NAME,
    short_name: APP_NAME,
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: "#22272d",
    theme_color: "#22272d",
    icons: [192, 512].map((size) => ({ src: `icons/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
  });
  return {
    name: "installable",
    transformIndexHtml: (html) =>
      html
        .replace("%RESCUE%", () => readFileSync("src/platform/rescue.js", "utf8"))
        .replaceAll("%DB_NAME%", DB_NAME)
        .replaceAll("%APP_NAME%", APP_NAME),
    generateBundle(_options, bundle) {
      this.emitFile({ type: "asset", fileName: "manifest.webmanifest", source: manifest });
      const files = [
        "./",
        "manifest.webmanifest",
        ...ICONS,
        // iOS fetches its launch images itself, when the app is installed
        ...Object.keys(bundle).filter((file) => file !== "index.html" && !file.startsWith("splash/")),
      ];
      const worker = readFileSync("src/platform/sw.js", "utf8");
      const hash = createHash("sha256")
        .update(
          files.join() +
            manifest +
            worker +
            version +
            readFileSync("index.html", "utf8") +
            readFileSync("src/platform/rescue.js", "utf8"),
        )
        .digest("hex")
        .slice(0, 10);
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: worker.replace("__CACHE__", `app-${hash}`).replace("__FILES__", JSON.stringify(files)),
      });
    },
  };
}

export default defineConfig({
  // Relative paths, so the build runs under any GitHub Pages sub-path
  base: "./",
  plugins: [react(), splash(), installable()],
  define: { __APP_VERSION__: JSON.stringify(version), __BUILD_TIME__: JSON.stringify(Date.now()) },
  build: { chunkSizeWarningLimit: 700 },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: [
        "src/features/**/logic.ts",
        "src/shared/number.ts",
        "src/shared/search.ts",
        "src/core/**",
        "src/db/**",
        "src/store/**",
        "src/settings/**",
      ],
      exclude: ["src/core/types.ts"],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
