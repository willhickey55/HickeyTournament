/* Submit locks a card only if the saved card is the one the scorer saw (Will, Dec 30). Before, a second phone could
   change a score while the first sat on Review, and the first then locked a card it never saw.
   `Seen` is the card as it was on the screen at Submit: for every player, team or match on it, each hole that had a
   score. The check itself runs on the server's copy, in the same transaction that sets `submitted` (api/*.ts). */
export type Seen = Record<string, Record<string, string>>;
/** How a checked submit ended: locked; not locked because a score differs; or another phone had locked it already,
    with the same scores (`same`) or different ones (`other`). */
export type SubmitResult = 'ok' | 'changed' | 'same' | 'other';

/** One score doc's holes with the empty ones left out, as text (a 4 and a "4" are the same score). */
export function holesSeen(holes: Record<string, unknown> | undefined | null): Record<string, string> {
  const out: Record<string, string> = {};
  Object.keys(holes || {}).sort().forEach(k => { const v = holes![k]; if (v !== null && v !== undefined && v !== '' && v !== 0) out[k] = String(v); });
  return out;
}
/** The card on the screen: `scores` already has this phone's waiting scores on top. */
export function cardSeen(ids: string[], scores: Record<string, { holes?: Record<string, unknown> } | undefined>): Seen {
  const out: Seen = {};
  ids.forEach(id => { if (scores[id]) out[id] = holesSeen(scores[id]!.holes); });
  return out;
}
/** Is the saved card (`have`: holes per id, straight from the server) the one that was on the screen? */
export function sameCard(seen: Seen, have: Record<string, Record<string, unknown> | undefined | null>): boolean {
  return [...new Set([...Object.keys(seen), ...Object.keys(have)])].every(id => {
    const a = seen[id] || {}, b = holesSeen(have[id]), ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(k => a[k] === b[k]);
  });
}
