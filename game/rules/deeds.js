// What a hero has done, for the page at the end of the Final Test. Reed's idea.
// Heroes from before it was counted begin with nothing, and `since` says from when.

const NONE = { kills: 0, bosses: 0, gold: 0, dealt: 0, best: 0, taken: 0, deaths: 0 };
export const deedsOf = (game) => (game.hero.deeds ??= { since: Math.round(game.time), ...NONE });
export function note(game, what, amount = 1) {
  const deeds = deedsOf(game);
  deeds[what] = (deeds[what] ?? 0) + amount;
}
export function noteBlow(game, damage) {
  const deeds = deedsOf(game);
  deeds.dealt += damage;
  deeds.best = Math.max(deeds.best, damage);
}
// The first time all four rooms are done.
export function passed(game) {
  const deeds = deedsOf(game);
  if (deeds.passed) return;
  const { passed: _, ...then } = deeds;
  deeds.passed = { ...then, time: Math.round(game.time), level: game.hero.level };
}
// Seconds of the game as hours and minutes. It runs at `pace` of the clock.
export function lasted(seconds, pace = 0.8) {
  const minutes = Math.round(seconds / pace / 60), hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}
