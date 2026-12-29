// The tents of Tamarisk: striped cloth, two cells wide and two deep, or three
// wide for the inn. Like the sphinx, each is one picture cut into cells.

const CELL = 55, LINE = '#4a2c12';
const range = (n) => [...Array(n).keys()];
export const CLOTHS = { // a light stripe, a dark one, the edge
  red: ['#f2dcae', '#b5402a', '#e0a92e'], blue: ['#f2dcae', '#2f62b8', '#e0a92e'], green: ['#f0e2b6', '#4f8a4a', '#d0632a'],
  sand: ['#f6e6bf', '#c08a4a', '#2f62b8'], purple: ['#f2dcae', '#74458c', '#e0a92e'], inn: ['#fbe8bd', '#d0632a', '#2f62b8'],
};
export const wide = (cloth) => (cloth === 'inn' ? 3 : 2);

function picture(cloth) {
  const [light, dark, edge] = CLOTHS[cloth], w = wide(cloth) * CELL, mid = w / 2, n = wide(cloth) * 4;
  // The roof falls from its poles to the eaves; the stripes run down it and on down the walls.
  const tops = wide(cloth) === 3 ? [mid - 28, mid + 28] : [mid - 3, mid + 3];
  const at = (from, to, i) => from + ((to - from) * i) / n;
  const strip = (i) => {
    const [a, b] = [i, i + 1].map((k) => [at(tops[0], tops[1], k), at(5, w - 5, k), at(11, w - 11, k), at(7, w - 7, k)]);
    const c = i % 2 ? dark : light;
    return `<path d="M${a[2]} 60 L${b[2]} 60 L${b[3]} 105 L${a[3]} 105 Z" fill="${c}"/><path d="M${a[2]} 60 L${b[2]} 60 L${b[3]} 105 L${a[3]} 105 Z" fill="#2a1606" opacity=".22"/>
      <path d="M${a[0]} 14 Q${(a[0] + a[1]) / 2 + (a[1] < mid ? 5 : -5)} 44 ${a[1]} 58 L${b[1]} 58 Q${(b[0] + b[1]) / 2 + (b[1] < mid ? 5 : -5)} 44 ${b[0]} 14 Z" fill="${c}"/>`;
  };
  const eaves = range(n).map((i) => `<path d="M${at(5, w - 5, i)} 57 L${at(5, w - 5, i + 1)} 57 Q${at(5, w - 5, i + 0.5)} 78 ${at(5, w - 5, i)} 57 Z" fill="${i % 2 ? edge : dark}" stroke="${LINE}" stroke-width="1.6"/>`).join('');
  const roof = `M${tops[0]} 14 Q${(tops[0] + 5) / 2 + 5} 44 5 58 L${w - 5} 58 Q${(tops[1] + w - 5) / 2 - 5} 44 ${tops[1]} 14 Z`;
  const flag = (x) => `<path d="M${x} 16 L${x} 1" stroke="${LINE}" stroke-width="3"/><path d="M${x + 1} 1 L${x + 17} 5 L${x + 1} 10 Z" fill="${edge}" stroke="${LINE}" stroke-width="1.4"/>`;
  return `<defs><linearGradient id="fall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6d8" stop-opacity=".45"/><stop offset=".45" stop-color="#fff6d8" stop-opacity="0"/><stop offset="1" stop-color="#2a1606" stop-opacity=".45"/></linearGradient><linearGradient id="in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160a04"/><stop offset=".6" stop-color="#3a1c0a"/><stop offset="1" stop-color="#c9742a"/></linearGradient></defs>
    <path d="M6 56 L1 104 M${w - 6} 56 L${w - 1} 104" stroke="#8a6238" stroke-width="2.4"/><path d="M4 104 L${w - 4} 104 L${w - 8} 109 L8 109 Z" fill="#a67c3c"/>
    ${range(n).map(strip).join('')}<path d="M11 60 L7 105 L${w - 7} 105 L${w - 11} 60" fill="none" stroke="${LINE}" stroke-width="2.6"/>
    <path d="M${mid} 58 L${mid + 21} 105 L${mid - 21} 105 Z" fill="url(#in)" stroke="${LINE}" stroke-width="2.4"/><path d="M${mid} 60 Q${mid - 12} 82 ${mid - 27} 92 L${mid - 21} 105 Q${mid - 7} 88 ${mid} 60 Z M${mid} 60 Q${mid + 12} 82 ${mid + 27} 92 L${mid + 21} 105 Q${mid + 7} 88 ${mid} 60 Z" fill="${edge}" stroke="${LINE}" stroke-width="1.8"/>
    <path d="${roof}" fill="url(#fall)" stroke="${LINE}" stroke-width="3"/>${eaves}${wide(cloth) === 3 ? flag(tops[0]) + flag(tops[1]) : flag(mid)}`;
}

export const TENTS = Object.fromEntries(Object.keys(CLOTHS).flatMap((cloth) => range(2).flatMap((y) => range(wide(cloth)).map((x) => [`Tent ${cloth} ${x},${y}`, {
  svg: `<g transform="translate(${-x * CELL} ${-y * CELL})">${picture(cloth)}</g>`, w: CELL, h: CELL, ox: 0, oy: 0, order: 5, rim: false, shadow: false, solid: true,
}]))));
