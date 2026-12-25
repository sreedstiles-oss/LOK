// Everyone who can be played. Each hero has a save of their own, in the browser
// and, on claude.ai, with the person's account too. Of two copies of the same
// hero the later one counts, and a deleted hero leaves a note saying when, so
// that a copy on another device doesn't bring them back.

import { current, readable } from './save.js';

const PREFIX = 'kesmai-hero-';
const ALONE = 'kesmai-save'; // the one save there was before there could be several; only read

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

// A save as an entry, or null if this game can't read it.
const entry = (save) => {
  if (!readable(save)) return null;
  const now = current(save);
  return { id: now.hero.id, at: now.at ?? 0, save: now };
};

function readStore(store) {
  const found = [];
  try {
    for (const key of Object.keys(store)) {
      if (key !== ALONE && !key.startsWith(PREFIX)) continue;
      try {
        const value = JSON.parse(store.getItem(key));
        found.push(value?.gone ? { id: key.slice(PREFIX.length), at: value.at, gone: true } : entry(value));
      } catch { /* a broken save doesn't stop the others */ }
    }
  } catch { /* no storage here */ }
  return found.filter(Boolean);
}

export function createHeroes(store) {
  const all = new Map();
  let account = null;
  const waiting = new Map(); // what the account has yet to be sent, the latest of each hero
  let busy = false;

  const newer = (e) => e.at > (all.get(e.id)?.at ?? -1);
  function put(e) {
    all.set(e.id, e);
    try { store.setItem(PREFIX + e.id, JSON.stringify(e.gone ? { gone: true, at: e.at } : e.save)); } catch { /* the account may still have it */ }
  }
  async function send(e) {
    if (!account) return;
    waiting.set(e.id, e);
    if (busy) return;
    busy = true;
    while (waiting.size) {
      const [id, next] = waiting.entries().next().value;
      waiting.delete(id);
      try { await account.write(id, next.gone ? { gone: true, at: next.at } : { save: JSON.stringify(next.save), at: next.at }); } catch (error) { console.warn('The account copy was not saved', error); }
    }
    busy = false;
  }

  for (const e of readStore(store)) if (newer(e)) all.set(e.id, e);

  return {
    // The latest played comes first.
    list: () => [...all.values()].filter((e) => !e.gone).sort((a, b) => b.at - a.at),
    keep(save, toAccount) {
      const e = { id: save.hero.id, at: save.at, save: structuredClone(save) };
      put(e);
      if (toAccount) send(e);
    },
    remove(id) {
      const e = { id, at: Math.max(Date.now(), (all.get(id)?.at ?? 0) + 1), gone: true };
      put(e);
      send(e);
    },
    // Brings the browser and the account up to date with each other.
    async connect(to) {
      const { docs, sure } = await to.read();
      const there = new Map();
      for (const { id, data } of docs) {
        let e = null;
        try { e = data.gone ? { id, at: data.at, gone: true } : entry(JSON.parse(data.save)); } catch { /* as above */ }
        // The account's old single save has no id in its name, only in what it holds.
        if (id) there.set(id, Math.max(data.at, there.get(id) ?? 0));
        if (e && newer(e)) put(e);
      }
      account = to;
      if (sure) for (const e of all.values()) if (e.at > (there.get(e.id) ?? -1)) send(e);
    },
  };
}

// The account's side. Resolves to null wherever that isn't on offer.
export async function openAccount() {
  try {
    const use = window.claude?.use;
    if (!use) return null;
    const [db, user] = await Promise.all([use('db'), use('user')]);
    const me = await user?.id();
    if (!db || !me) return null;
    const mine = db.collection(`data/users/${me}`);
    return {
      async read() {
        const snap = await mine.get();
        return {
          sure: !snap.metadata.fromCache,
          docs: snap.docs.filter((d) => d.id === 'hero' || d.id.startsWith('hero-')).map((d) => ({ id: d.id.slice(5), data: d.data() })),
        };
      },
      write: (id, data) => mine.doc(`hero-${id}`).set(data),
    };
  } catch (e) {
    console.warn('No account copy', e);
    return null;
  }
}
