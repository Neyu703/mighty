// Renders the app icons; run after changing the drawing
import { chromium } from "playwright";

// A loaded bar seen from the side, lifted off a tinted ground
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <rect width="512" height="512" fill="#0a0a0c"/>
  <g fill="#f2f2f7"><rect x="56" y="244" width="400" height="24" rx="12"/></g>
  <rect x="106" y="152" width="46" height="208" rx="14" fill="#ff453a"/>
  <rect x="164" y="184" width="34" height="144" rx="12" fill="#ffb340"/>
  <rect x="360" y="152" width="46" height="208" rx="14" fill="#ff453a"/>
  <rect x="314" y="184" width="34" height="144" rx="12" fill="#ffb340"/>
</svg>`;
const browser = await chromium.launch();
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}</style>${svg}`);
  await page.screenshot({ path: `public/icons/icon-${size}.png` });
  await page.close();
}
await browser.close();
