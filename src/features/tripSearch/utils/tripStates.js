/**
 * Live trips grouped by state, for Home's "Trips" cards:
 * [{ name: 'Himachal Pradesh', count: 9, places: [{ name: 'Spiti', count: 4 }, …] }]
 *
 * A trip's state is its region (`trip.location`, from the server's region
 * name). Places are the stops trips list (`trip.places`), each counted once
 * per trip, most trips first. Trips with no region are left out (they still
 * show in search).
 */
const MAX_PLACES = 20;
const tidy = (s) =>
  String(s || '')
    .trim()
    .replace(/\s+/g, ' ');

export function tripsByState(trips) {
  const groups = new Map(); // state -> { count, places: Map(lowercase -> { name, count }) }
  for (const trip of trips || []) {
    const state = tidy(trip.location);
    if (!state) continue;
    const g = groups.get(state) || { count: 0, places: new Map() };
    g.count += 1;
    const seen = new Set();
    for (const raw of trip.places || []) {
      const name = tidy(raw);
      const k = name.toLowerCase();
      if (!name || seen.has(k) || k === state.toLowerCase()) continue;
      seen.add(k);
      const p = g.places.get(k) || { name, count: 0 };
      p.count += 1;
      g.places.set(k, p);
    }
    groups.set(state, g);
  }
  const byCount = (a, b) => b.count - a.count || a.name.localeCompare(b.name);
  return [...groups]
    .map(([name, g]) => ({
      name,
      count: g.count,
      places: [...g.places.values()].sort(byCount).slice(0, MAX_PLACES),
    }))
    .sort(byCount);
}
