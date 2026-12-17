/** The trip trail, in order. `colorKey` names a token in colors.plans. */
export const STAGES = [
  { key: 'idea', label: 'Idea', colorKey: 'stageIdea' },
  { key: 'places', label: 'Places', colorKey: 'stagePlaces' },
  { key: 'vote', label: 'Vote', colorKey: 'stageVote' },
  { key: 'book', label: 'Book', colorKey: 'stageBook' },
  { key: 'go', label: 'Go', colorKey: 'stageGo' },
];

export const stageIndex = (key) =>
  Math.max(
    0,
    STAGES.findIndex((s) => s.key === key)
  );
export const stageColor = (colors, key) => colors.plans[STAGES[stageIndex(key)].colorKey];

/** Max text scaling on this screen (Dynamic Type still works, layouts don't break). */
export const MAX_SCALE = 1.3;

/** "ends in 5h", "ends in 40m", "ending now". */
export function endsIn(endsAt) {
  const ms = new Date(endsAt).getTime() - Date.now();
  if (!(ms > 60 * 1000)) return 'ending now';
  const m = Math.round(ms / 60000);
  if (m < 60) return `ends in ${m}m`;
  const h = Math.round(m / 60);
  return h < 48 ? `ends in ${h}h` : `ends in ${Math.round(h / 24)}d`;
}
