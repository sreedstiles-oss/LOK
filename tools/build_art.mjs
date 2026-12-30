// Draws the game's own pictures and packs them into game/art/: sheet.png, and
// sheet.js with where each is. The creatures are in art/creatures.mjs, the walls,
// grounds and things in art/tiles.mjs. All of it is original.
// Needs Playwright, for its browser: node tools/build_art.mjs [preview.png]
// With ADD=1 the sheet that is there stays as it is, and only what is in art/trial.mjs and art/hunter.mjs is laid
// below it. GAME is another folder to work in than ../game.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { CREATURES, DEFS } from './art/creatures.mjs';
import { TILES } from './art/tiles.mjs';
import * as SUMMIT from './art/trial.mjs';
import * as HUNTER from './art/hunter.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.env.GAME ? new URL(`file://${process.env.GAME}/art/`) : new URL('../game/art/', import.meta.url);
const WIDTH = 1024; // as wide as the sheet it is joined to

// What is there already, without anything that is about to be laid below it again.
const TRIAL = { CREATURES: { ...SUMMIT.CREATURES, ...HUNTER.CREATURES }, TILES: { ...SUMMIT.TILES }, DEFS: () => SUMMIT.DEFS() + HUNTER.DEFS() };
const ADD = !!process.env.ADD;
const old = ADD ? await import(new URL('sheet.js', OUT)) : { HEIGHT: 0, SPRITES: {}, TILES: [] };
const kept = { sprites: Object.entries(old.SPRITES).filter(([id]) => !TRIAL.CREATURES[id]), tiles: old.TILES.filter((t) => !TRIAL.TILES[t.name]) };
const from = !ADD ? 0 : Math.max(...kept.sprites.map(([, s]) => s[1] + s[3]), ...kept.tiles.map((t) => t.sprite[1] + t.sprite[3])) + 2;
const under = ADD ? readFileSync(new URL('sheet.png', OUT)).toString('base64') : null;

// Shelves: tallest first.
const wanted = [
  ...Object.entries(ADD ? TRIAL.CREATURES : { ...CREATURES, ...TRIAL.CREATURES }).map(([id, svg]) => ({ id, svg, w: 60, h: 60 })),
  ...Object.entries(ADD ? TRIAL.TILES : { ...TILES, ...TRIAL.TILES }).map(([name, t]) => ({ name, ...t })),
].sort((a, b) => b.h - a.h);
let x = 0, y = from, shelf = 0;
for (const p of wanted) {
  if (x + p.w > WIDTH) { x = 0; y += shelf; shelf = 0; }
  Object.assign(p, { x, y });
  x += p.w;
  shelf = Math.max(shelf, p.h);
}
const height = y + shelf;

const browser = await chromium.launch();
const page = await browser.newPage();
const shown = process.argv[2];
const made = await page.evaluate(async ({ wanted, defs, width, height, shown, under, from }) => {
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const sheet = canvas(width, height), to = sheet.getContext('2d');
  if (under) { const was = new Image(); was.src = `data:image/png;base64,${under}`; await was.decode(); to.drawImage(was, 0, 0, width, from, 0, 0, width, from); }
  const FINE = 8; // drawn this much larger, then brought down
  const dots = {};
  for (const p of wanted) {
    const { w, h } = p, small = canvas(w, h), ctx = small.getContext('2d', { willReadFrequently: true });
    if (p.pixels) ctx.putImageData(new ImageData(new Uint8ClampedArray(p.pixels), w, h), 0, 0);
    else {
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * FINE}" height="${h * FINE}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${p.svg}</svg>`)}`;
      await image.decode();
      const big = canvas(w * FINE, h * FINE), bc = big.getContext('2d', { willReadFrequently: true });
      bc.drawImage(image, 0, 0);
      const from = bc.getImageData(0, 0, w * FINE, h * FINE).data, out = ctx.createImageData(w, h), d = out.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) {
          const i = ((y * FINE + v) * w * FINE + x * FINE + u) * 4, k = from[i + 3];
          r += from[i] * k; g += from[i + 1] * k; b += from[i + 2] * k; a += k;
        }
        const i = (y * w + x) * 4;
        // Hard edges, and a few steps of colour each, as on the old sheet.
        if (a / FINE ** 2 < 110) continue;
        const step = (c) => Math.max(0, Math.min(255, Math.round(((c / a - 128) * 1.12 + 128) / 14) * 14));
        d[i] = step(r); d[i + 1] = step(g); d[i + 2] = step(b); d[i + 3] = 255;
      }
      const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] === 255;
      const body = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) body[y * w + x] = solid(x, y) ? 1 : 0;
      const has = (x, y) => x >= 0 && y >= 0 && x < w && y < h && body[y * w + x];
      // The rim goes dark on the shaded side, and a shadow falls to the left in a net of dots.
      // Not on a piece of a larger picture: it would show where it was cut.
      if (p.rim !== false) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (body[y * w + x]) {
          const edge = !has(x + 1, y) || !has(x, y + 1) ? 0.42 : !has(x - 1, y) || !has(x, y - 1) ? 0.72 : 1;
          for (let c = 0; c < 3; c++) d[i + c] *= edge;
        } else if (p.shadow !== false && (x + y) % 2 === 0 && has(x + 7, y - 2)) d[i + 3] = 255;
      }
      ctx.putImageData(out, 0, 0);
    }
    to.drawImage(small, p.x, p.y);
    if (p.name) {
      const one = canvas(1, 1).getContext('2d'), data = ctx.getImageData(0, 0, w, h).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
      dots[p.name] = `#${[r, g, b].map((c) => Math.round(c / n).toString(16).padStart(2, '0')).join('')}`;
    }
  }
  let preview = null;
  if (shown) {
    const c = canvas(width * 2, height * 2), pc = c.getContext('2d');
    pc.fillStyle = '#b89a5e'; pc.fillRect(0, 0, c.width, c.height); pc.imageSmoothingEnabled = false; pc.drawImage(sheet, 0, 0, c.width, c.height);
    preview = c.toDataURL('image/png').split(',')[1];
  }
  return { png: sheet.toDataURL('image/png').split(',')[1], dots, preview };
}, { wanted: wanted.map(({ set, pixels, ...p }) => ({ ...p, ...(pixels && { pixels: [...pixels] }) })), defs: DEFS() + TRIAL.DEFS(), width: WIDTH, height, shown, under, from });
await browser.close();

mkdirSync(OUT, { recursive: true });
writeFileSync(new URL('sheet.png', OUT), Buffer.from(made.png, 'base64'));
if (shown) writeFileSync(shown, Buffer.from(made.preview, 'base64'));
const sprites = Object.fromEntries([...kept.sprites, ...wanted.filter((p) => p.id).map((p) => [p.id, [p.x, p.y, p.w, p.h, 0, 3]])].sort(([a], [b]) => a - b));
const tiles = [...kept.tiles, ...wanted.filter((p) => p.name).map((p) => {
  const { name, x, y, w, h, ox = 0, oy = 0, order = 0, solid, opensTo, foundAs } = p;
  return { name, sprite: [x, y, w, h, ox, oy], order, ...(solid && { solid }), ...(opensTo && { opensTo }), ...(foundAs && { foundAs }), dot: p.dot ?? made.dots[name] };
})];
writeFileSync(new URL('sheet.js', OUT), `// Made by tools/build_art.mjs: where each of the game's own pictures is on sheet.png,
// as x, y, width, height, and how far it reaches left of its cell and above it.

export const HEIGHT = ${height};
export const SPRITES = {
${Object.entries(sprites).map(([id, s]) => `  ${id}: [${s.join(', ')}],`).join('\n')}
};
export const TILES = [
${tiles.map((t) => `  ${JSON.stringify(t)},`).join('\n')}
];
`);
console.log(`${Object.keys(sprites).length} creatures, ${tiles.length} tiles, ${WIDTH}x${height}`);
