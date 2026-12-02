// Tours are heavy. Loading several at once makes each one slow, which is how a visitor
// ends up seeing the tour's own loading screen. This lets one tour load at a time, and
// gives a tour the visitor has tapped the whole machine to itself.

export type TourEntry = {
  id: symbol;
  /** Begin loading the tour underneath its still. */
  start: () => void;
  /** Stop loading it for now (it keeps its place and is restarted later). */
  drop: () => void;
  /** True once the visitor has tapped it: it is never dropped after that. */
  locked: boolean;
};

const waiting: TourEntry[] = [];
let active: TourEntry | null = null;
let loading = 0;

function next() {
  if (active !== null) return;
  const entry = waiting.shift();
  if (!entry) return;
  active = entry;
  entry.start();
}

/** Ask for a turn to load in the background. */
export function enter(entry: TourEntry) {
  if (active === entry || waiting.includes(entry)) return;
  waiting.push(entry);
  next();
}

/** Give the turn back: the tour finished loading or left the screen. */
export function leave(entry: TourEntry) {
  const i = waiting.indexOf(entry);
  if (i !== -1) waiting.splice(i, 1);
  if (active === entry) {
    active = null;
    next();
  }
}

/**
 * Load this tour now, pausing any background loading. Used when the visitor taps a
 * tour, and for the tour at the top of the page.
 */
export function prioritise(entry: TourEntry) {
  entry.locked = true;
  const i = waiting.indexOf(entry);
  if (i !== -1) waiting.splice(i, 1);
  if (active === entry) return; // already loading
  if (active && !active.locked) {
    const paused = active;
    paused.drop();
    waiting.unshift(paused);
    active = null;
  }
  if (active === null) active = entry;
  entry.start();
}

/** How many tours are loading right now, so a tour can allow itself more time. */
export const loadingNow = () => loading;
export const loadStarted = () => void loading++;
export const loadEnded = () => void (loading = Math.max(0, loading - 1));
