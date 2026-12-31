// The game's own pictures. They come on sheets of their own, painted by
// tools/draw_summons.py, and are laid below the original ones at load, so that
// the rest of the game knows a single sheet. Their ids begin at 2001.

const SHEET = { file: './art/summons.png', first: 2001, size: 60, lift: 3 };
// In order: the two summoners, Old Wenna, then the four spirits and the hill, which begin at 2011, the two hunters,
// from 2021 the ten animals that go with them, and from 2006 the three who train them.
export const IDS = [0, 1, 2, 10, 11, 12, 13, 14, 3, 4, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 5, 6, 7].map((n) => SHEET.first + n);

export async function joinArt(area, atlas) {
  const sheet = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`${SHEET.file} did not load`));
    image.src = SHEET.file;
  });
  const whole = Object.assign(document.createElement('canvas'), { width: Math.max(atlas.width, sheet.width), height: atlas.height + sheet.height });
  const c = whole.getContext('2d');
  c.drawImage(atlas, 0, 0);
  c.drawImage(sheet, 0, atlas.height);
  const sprites = { ...area.sprites };
  IDS.forEach((id, i) => { sprites[id] = [i * SHEET.size, atlas.height, SHEET.size, SHEET.size, 0, SHEET.lift]; });
  return { area: { ...area, sprites }, atlas: whole };
}
