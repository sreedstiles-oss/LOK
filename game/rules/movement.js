// Everyone stands on a cell and glides to the next one. Leftover time carries
// into the following step, so a long walk never pauses at a cell edge.

// `from` and `to` are equal when standing still; `t` runs 0 to 1 between them.
export const mover = (sprite, x, y) => ({ sprite, from: { x, y }, to: { x, y }, t: 0 });
export const isMoving = (m) => m.from.x !== m.to.x || m.from.y !== m.to.y;

// `off` is how far from the middle someone stands who shares a cell.
export function position(m) {
  return {
    x: m.from.x + (m.to.x - m.from.x) * m.t + (m.off?.x ?? 0),
    y: m.from.y + (m.to.y - m.from.y) * m.t + (m.off?.y ?? 0),
  };
}

export function place(m, { x, y }) {
  m.from = { x, y };
  m.to = { x, y };
  m.t = 0;
}

// `next` gives the cell to step to, or nothing to stand still. `arrive` is
// called on each cell reached, and returns true to end this move there.
export function advance(m, dt, speed, next, arrive = () => false) {
  let distance = speed * dt;
  while (distance > 0) {
    if (!isMoving(m)) {
      const cell = next();
      if (!cell) return;
      m.to = { x: cell.x, y: cell.y };
      m.t = 0;
    }
    const length = Math.hypot(m.to.x - m.from.x, m.to.y - m.from.y);
    const left = length * (1 - m.t);
    if (distance < left) {
      m.t += distance / length;
      return;
    }
    distance -= left;
    m.from = m.to;
    m.t = 0;
    if (arrive(m.to)) return;
  }
}
