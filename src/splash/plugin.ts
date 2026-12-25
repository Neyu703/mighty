import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import { compile } from "sass";
import type { Plugin } from "vite";
import { APP_NAME } from "../config/app";
import { SCREENS, SPLASH } from "./config";
import { SPLASH_KEY } from "./key";

const read = (file: string): string => readFileSync(new URL(file, import.meta.url), "utf8");

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const frame = Buffer.alloc(8);
  frame.writeUInt32BE(data.length, 0);
  frame.writeUInt32BE(crc32(body), 4);
  return Buffer.concat([frame.subarray(0, 4), body, frame.subarray(4)]);
}

/** A one-colour PNG: a single bit per pixel pointing at a palette of one. */
function plainPng(width: number, height: number, colour: string): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([1, 3], 8);
  const rows = Buffer.alloc((Math.ceil(width / 8) + 1) * height);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("PLTE", Buffer.from(colour.slice(1), "hex")),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const images = SCREENS.map(([width, height, ratio]) => ({
  file: `splash/${width * ratio}x${height * ratio}.png`,
  width,
  height,
  ratio,
}));

/** Puts the start animation into the page and writes the iOS launch images it starts from. */
export function splash(): Plugin {
  return {
    name: "splash",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const style = compile(fileURLToPath(new URL("splash.scss", import.meta.url)), { style: "compressed" }).css;
        const script = read("boot.js")
          .replace("__SPLASH_CONFIG__", () => JSON.stringify(SPLASH))
          .replace("%SPLASH_KEY%", SPLASH_KEY);
        const markup = read("splash.html").replace("%APP_NAME%", APP_NAME);
        return {
          html: html.replace("%SPLASH%", () => `${markup}<script>${script}</script>`),
          tags: [
            { tag: "style", children: style, injectTo: "head" },
            ...images.map(({ file, width, height, ratio }) => ({
              tag: "link",
              attrs: {
                rel: "apple-touch-startup-image",
                href: file,
                media: `screen and (device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
              },
              injectTo: "head" as const,
            })),
          ],
        };
      },
    },
    generateBundle() {
      for (const { file, width, height, ratio } of images) {
        this.emitFile({
          type: "asset",
          fileName: file,
          source: plainPng(width * ratio, height * ratio, SPLASH.background),
        });
      }
    },
  };
}
