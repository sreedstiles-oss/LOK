// The sphinx at the Temple of Noon, with Queen Ismerai's face. She is one picture,
// eleven cells wide and twelve high, cut up so that every cell has its own piece:
// so she can be seen bit by bit, and walked up to between the paws.

const CELL = 55;
export const ACROSS = 11, DOWN = 12, HEAD = 7; // rows of head and breast; below those, only the paws
export const PAW = 3; // cells across
export const DOOR = [5, 6];

const lin = (id, stops, to = 'x2="1" y2="0"') => `<linearGradient id="${id}" x1="0" y1="0" ${to}>${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const LINE = '#5a3a1c';
const range = (n) => [...Array(n).keys()];
const cloth = 'M302 8 Q214 10 190 66 L176 128 Q166 196 132 262 L150 300 L214 342 L240 338 L246 210 L358 210 L364 338 L390 342 L454 300 L472 262 Q438 196 428 128 L414 66 Q390 10 302 8 Z';

const paw = (x, flip) => `<g transform="translate(${x} 0)${flip ? ' translate(165 0) scale(-1 1)' : ''}">
  <path d="M6 372 Q8 318 60 306 Q128 300 150 352 L158 590 Q160 640 146 650 L18 650 Q4 640 4 596 Z" fill="url(#${flip ? 'legr' : 'leg'})" stroke="${LINE}" stroke-width="4"/>
  <path d="M30 372 Q34 332 70 324 M120 340 Q132 360 134 420 M134 520 L138 586" stroke="#fff1cc" stroke-width="4" fill="none" opacity=".6"/>
  <path d="M4 470 L155 470 L157 512 L4 512 Z" fill="#2f62b8" stroke="${LINE}" stroke-width="3"/><path d="M4 477 L155 477 M4 505 L157 505" stroke="#f0c04a" stroke-width="5"/>${range(5).map((i) => `<circle cx="${22 + i * 29}" cy="491" r="8" fill="#f0c04a" stroke="${LINE}" stroke-width="2"/><circle cx="${22 + i * 29}" cy="491" r="4" fill="#241630"/>`).join('')}
  ${range(4).map((i) => `<path d="M${6 + i * 38} 606 Q${8 + i * 38} 576 ${25 + i * 38} 576 Q${42 + i * 38} 576 ${43 + i * 38} 606 L${43 + i * 38} 640 Q${41 + i * 38} 654 ${25 + i * 38} 654 Q${8 + i * 38} 654 ${6 + i * 38} 640 Z" fill="url(#toe)" stroke="${LINE}" stroke-width="3"/><path d="M${17 + i * 38} 634 L${33 + i * 38} 634 L${25 + i * 38} 653 Z" fill="#f0c04a" stroke="${LINE}" stroke-width="2"/>`).join('')}
  <path d="M40 398 L52 420 L46 438 L58 456 M112 536 L100 552 L106 568" stroke="#8a6238" stroke-width="3" fill="none"/></g>`;

const eye = (x, side) => `<path d="M${x - 27} 128 Q${x} 106 ${x + 27} 128 Q${x} 142 ${x - 27} 128 Z" fill="#fff6dc" stroke="#1b1230" stroke-width="5"/><circle cx="${x}" cy="127" r="9" fill="#e0a92e"/><circle cx="${x}" cy="127" r="5" fill="#150a20"/>
  <path d="M${x + 25 * side} 129 L${x + 47 * side} 134" stroke="#1b1230" stroke-width="6"/><path d="M${x - 30} 106 Q${x} 86 ${x + 30} 104" stroke="#2f62b8" stroke-width="8" fill="none"/>`;

const picture = `<defs>${lin('body', ['#e8cb92', '#d2aa6c', '#a87c46'], 'x2="0" y2="1"')}${lin('face', ['#c79a5c', '#f3d9a2', '#fbe8bd', '#e2bd80', '#a57840'])}${lin('leg', ['#b98a50', '#f3d9a2', '#e2bd80', '#8a6238'])}${lin('legr', ['#8a6238', '#e2bd80', '#f3d9a2', '#b98a50'].toReversed())}
  ${lin('toe', ['#fbe8bd', '#d2aa6c', '#8a6238'], 'x2="0" y2="1"')}${lin('gold', ['#fff0a0', '#e0a92e', '#8a5a10'], 'x2="0" y2="1"')}${lin('hole', ['#07040f', '#160d2c', '#5a3410'], 'x2="0" y2="1"')}${lin('shade', ['#000', '#0000'])}<clipPath id="cloth"><path d="${cloth}"/></clipPath></defs>
  <path d="M4 385 L4 342 Q14 262 128 240 L476 240 Q590 262 601 342 L601 385 Z" fill="url(#body)" stroke="${LINE}" stroke-width="4"/>
  <path d="M30 330 Q48 276 120 262 M575 330 Q556 276 484 262" stroke="#fff1cc" stroke-width="5" fill="none" opacity=".6"/>
  <path d="${cloth}" fill="url(#gold)"/><g clip-path="url(#cloth)">${range(17).map((i) => `<path d="M100 ${22 + i * 21} Q302 ${-26 + i * 21} 504 ${22 + i * 21}" stroke="#2f62b8" stroke-width="10" fill="none"/>`).join('')}<path d="M120 262 Q168 190 178 110 L196 120 Q190 220 150 300 Z" fill="#fff0a0" opacity=".25"/><path d="M484 262 Q436 190 426 110 L408 120 Q414 220 454 300 Z" fill="#1a0e04" opacity=".35"/></g><path d="${cloth}" fill="none" stroke="${LINE}" stroke-width="5"/>
  <path d="M252 190 L352 190 L362 262 L242 262 Z" fill="#b98a50"/><path d="M252 204 Q302 246 352 204 L354 222 Q302 262 250 222 Z" fill="#7a5632" opacity=".7"/>
  <path d="M218 246 Q302 292 386 246 L398 284 Q302 336 206 284 Z" fill="#f0c04a" stroke="${LINE}" stroke-width="3"/><path d="M216 260 Q302 306 388 260" stroke="#2f62b8" stroke-width="8" fill="none"/><path d="M211 274 Q302 322 393 274" stroke="#d0532a" stroke-width="7" fill="none"/>
  <path d="M222 74 Q302 44 382 74 L384 132 Q378 196 336 222 Q302 238 268 222 Q226 196 220 132 Z" fill="url(#face)" stroke="${LINE}" stroke-width="4"/>
  <path d="M214 80 Q302 46 390 80 L390 58 Q302 24 214 58 Z" fill="url(#gold)" stroke="${LINE}" stroke-width="3"/>
  <path d="M220 104 Q200 108 206 134 Q212 152 222 146 Z M384 104 Q404 108 398 134 Q392 152 382 146 Z" fill="#d2aa6c" stroke="${LINE}" stroke-width="3"/>
  ${eye(262, -1)}${eye(342, 1)}<path d="M296 120 L288 164 Q302 178 317 164 L308 120" fill="#fbe8bd"/><path d="M308 120 L318 162 Q310 174 302 172 Z" fill="#a57840"/><path d="M288 164 Q302 178 317 164" stroke="${LINE}" stroke-width="3.4" fill="none"/>
  <path d="M272 194 Q290 184 302 190 Q314 184 332 194 Q302 214 272 194 Z" fill="#b5603a" stroke="${LINE}" stroke-width="2.6"/><path d="M270 194 Q302 200 334 194" stroke="#5a2412" stroke-width="3" fill="none"/>
  <path d="M356 160 L346 178 L354 190 L342 206 M236 76 L246 92 L240 100" stroke="#8a6238" stroke-width="3" fill="none"/>
  <circle cx="302" cy="38" r="27" fill="url(#gold)" stroke="${LINE}" stroke-width="4"/><circle cx="302" cy="38" r="14" fill="#150a20"/>
  <path d="M234 385 L246 292 L358 292 L370 385 Z" fill="#c79a5c" stroke="${LINE}" stroke-width="4"/><path d="M228 296 L236 274 L368 274 L376 296 Z" fill="url(#gold)" stroke="${LINE}" stroke-width="3.4"/><path d="M252 285 L352 285" stroke="#2f62b8" stroke-width="7"/><circle cx="302" cy="285" r="10" fill="#d0532a" stroke="#fff0a0" stroke-width="3"/>
  <path d="M272 385 L276 306 L329 306 L333 385 Z" fill="url(#hole)" stroke="#3a2512" stroke-width="4"/><path d="M280 385 L290 350 L315 350 L325 385 Z" fill="#c9742a" opacity=".55"/><path d="M256 312 L254 378 M348 312 L351 378" stroke="#2f62b8" stroke-width="6"/>
  <path d="M182 385 Q196 330 204 385 M400 385 Q410 330 424 385" fill="#7a5632" opacity=".55"/>
  <path d="M92 270 L104 296 L96 312 M500 280 L490 300 L506 318" stroke="#8a6238" stroke-width="3" fill="none"/>
  ${paw(0, false)}${paw(440, true)}`;

export const nameOf = (x, y) => `Sphinx ${x},${y}`;
export const SPHINX = Object.fromEntries(range(DOWN).flatMap((y) => range(ACROSS).filter((x) => y < HEAD || x < PAW || x >= ACROSS - PAW).map((x) => [nameOf(x, y), {
  svg: `<g transform="translate(${-x * CELL} ${-y * CELL})">${picture}</g>`, w: CELL, h: CELL, ox: 0, oy: 0, order: 5, rim: false, shadow: false, ...(`${x}` === `${DOOR[0]}` && y === DOOR[1] ? {} : { solid: true }),
}])));

// Where the desert's light falls in: the way out, from the inside.
export const WAY_OUT = { svg: `<path d="M8 55 L4 20 Q28 -2 51 20 L47 55 Z" fill="#fff3c4"/><path d="M14 55 L11 26 Q28 10 44 26 L41 55 Z" fill="#ffffff"/><path d="M4 20 Q28 -2 51 20" stroke="#e0a92e" stroke-width="4" fill="none"/>`, w: CELL, h: CELL, ox: 0, oy: 0, order: 1, rim: false, shadow: false };
