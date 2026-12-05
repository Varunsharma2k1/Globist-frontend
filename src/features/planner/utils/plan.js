/**
 * Planner choices and the query they build. Vibe ids mirror the server's
 * vocabulary (server/src/modules/tripMatch/match.validate.js).
 */
export const VIBES = [
  { id: 'snow', label: 'Snow' },
  { id: 'trek', label: 'Trekking' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'camping', label: 'Camping' },
  { id: 'chill', label: 'Slow & cosy' },
  { id: 'sightseeing', label: 'Sightseeing' },
  { id: 'nature', label: 'Nature' },
];

export const LENGTHS = [
  { id: 'any', label: 'Any length', days: 0 },
  { id: 'short', label: '2–3 days', days: 3 },
  { id: 'mid', label: '4–6 days', days: 5 },
  { id: 'long', label: 'A week+', days: 8 },
];

// What someone watches (taste.js landscape types) -> a starting vibe.
const VIBE_BY_TYPE = {
  snow: 'snow',
  mountain: 'trek',
  valley: 'nature',
  jungle: 'nature',
  desert: 'sightseeing',
};
export const vibesFromTaste = (taste) => {
  const v = taste?.type && VIBE_BY_TYPE[taste.type];
  return v ? [v] : [];
};

const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** "Next 2 weeks" + the next four months (this month's remainder first). */
export function whenOptions(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const opts = [
    {
      id: 'soon',
      label: 'Next 2 weeks',
      from: ymd(today),
      to: ymd(new Date(+today + 14 * 86400000)),
    },
  ];
  for (let i = 0; i < 4; i++) {
    const first = new Date(today.getFullYear(), today.getMonth() + i, 1);
    const last = new Date(today.getFullYear(), today.getMonth() + i + 1, 0);
    const from = i === 0 ? today : first;
    if (+last - +from < 3 * 86400000) continue; // month almost over
    opts.push({
      id: `m${first.getFullYear()}-${first.getMonth() + 1}`,
      label: first.toLocaleDateString('en-IN', { month: 'long' }),
      from: ymd(from),
      to: ymd(last),
    });
  }
  return opts;
}

/** Planner state -> GET /trips/match params. */
export function toQuery({ region, when, people, budget, length, vibes }) {
  return {
    ...(region ? { region } : {}),
    from: when.from,
    to: when.to,
    people,
    ...(budget ? { budgetMax: budget } : {}),
    ...(length?.days ? { days: length.days } : {}),
    ...(vibes.length ? { vibes: vibes.join(',') } : {}),
  };
}

/** A one-line summary for headers: "January · 2 people · ≤ ₹15,000". */
export function summary(q, whenLabel) {
  return [
    whenLabel,
    `${q.people} ${q.people === 1 ? 'person' : 'people'}`,
    q.budgetMax ? `≤ ₹${Number(q.budgetMax).toLocaleString('en-IN')}` : null,
  ]
    .filter(Boolean)
    .join('  ·  ');
}
