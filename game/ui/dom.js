// Small helpers for building the page. Text always goes in as text.

import { ICONS } from './icons.js';

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

export function icon(name, className = '', fill = null) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 512 512');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `icon ${className}`);
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', ICONS[name]);
  if (fill) path.setAttribute('fill', fill); // one of those in index.html
  svg.append(path);
  return svg;
}

export function sprite(art, id, scale = 1) {
  const [x, y, w, h] = art.area.sprites[id];
  const c = el('canvas', { class: 'sprite', width: w, height: h });
  c.style.width = `${w * scale}px`;
  c.style.height = `${h * scale}px`;
  c.getContext('2d').drawImage(art.atlas, x, y, w, h, 0, 0, w, h);
  return c;
}

export const number = (n) => Math.round(n).toLocaleString('en-GB');
