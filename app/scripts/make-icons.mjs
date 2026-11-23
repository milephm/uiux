// Draws the StreetBite icon (a white bowl on a full-bleed brand-red square, so it also works as a
// maskable icon: everything that matters sits inside the central 80% circle) and writes
// public/favicon.svg, public/icon-192.png and public/icon-512.png.
// Rasterised with Playwright's Chromium, which the e2e suite already needs.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const RED = '#D4241C';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="${RED}"/>
  <g fill="none" stroke="#FFFFFF" stroke-width="22" stroke-linecap="round">
    <path d="M192 168c-22-24 22-40 0-64"/>
    <path d="M256 168c-22-24 22-40 0-64"/>
    <path d="M320 168c-22-24 22-40 0-64"/>
  </g>
  <path d="M104 224h304a152 152 0 0 1-304 0z" fill="#FFFFFF"/>
  <rect x="196" y="376" width="120" height="26" rx="13" fill="#FFFFFF"/>
</svg>`;

const out = fileURLToPath(new URL('../public/', import.meta.url));
await mkdir(out, { recursive: true });
await writeFile(`${out}favicon.svg`, svg);

const browser = await chromium.launch();
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
  );
  await page.screenshot({ path: `${out}icon-${size}.png`, omitBackground: true });
  await page.close();
}
await browser.close();
console.log('icons written to', out);
