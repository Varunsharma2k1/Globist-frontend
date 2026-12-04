import { OCCUPANCIES, toLines, fromLines, pickStyles, addDay } from './portal';

// Form state <-> API body for the agency's trip editor.

const NO_SHARING = { quad: '', triple: '', double: '', single: '' };

export const EMPTY_TRIP = {
  name: '',
  photos: [],
  description: '',
  tags: [],
  difficulty: 'moderate',
  imageTypes: ['mountain'],
  groupMax: '15',
  duration: '',
  nights: '',
  startPoint: '',
  endPoint: '',
  pickupPoint: '',
  places: '',
  pricePerPerson: '',
  originalPrice: '',
  sharing: NO_SHARING,
  gstPercent: 0,
  departures: [],
  dayZero: false,
  itinerary: [],
  highlights: '',
  inclusions: '',
  exclusions: '',
  packingList: '',
  notes: '',
  cancellationPolicy: '',
};

const num = (n) => (n || n === 0 ? String(n) : '');

export const fromTrip = (t) => ({
  name: t.name || '',
  photos: t.photos || [],
  description: t.description || '',
  tags: t.tags || [],
  difficulty: t.difficulty || 'moderate',
  imageTypes: pickStyles(t),
  groupMax: String(t.groupSize?.max || 15),
  duration: num(t.duration),
  nights: num(t.nights),
  startPoint: t.startPoint || '',
  endPoint: t.endPoint || '',
  pickupPoint: t.pickupPoint || '',
  places: (t.places || []).join(', '),
  pricePerPerson: num(t.pricePerPerson),
  originalPrice: num(t.originalPrice),
  sharing: {
    ...NO_SHARING,
    ...Object.fromEntries(
      (t.occupancyPricing || []).map((o) => [o.occupancy, num(o.pricePerPerson)])
    ),
  },
  gstPercent: t.gstPercent || 0,
  // Server dates are the agency's picked day at UTC midnight -> 'YYYY-MM-DD'.
  departures: (t.departures || []).map((b) => ({
    start: String(b.start).slice(0, 10),
    end: String(b.end).slice(0, 10),
    seatsLeft: num(b.seatsLeft),
    status: b.status || 'open',
  })),
  // Older trips: their single "next departure" becomes the first batch.
  ...(!t.departures?.length && t.nextSlot
    ? {
        departures: [
          {
            start: String(t.nextSlot).slice(0, 10),
            end: addDay(String(t.nextSlot).slice(0, 10), Math.max(0, (t.duration || 1) - 1)),
            seatsLeft: '',
            status: 'open',
          },
        ],
      }
    : null),
  dayZero: Boolean(t.dayZero),
  itinerary: (t.itinerary || []).map((d) => ({
    title: d.title || '',
    description: d.description || '',
    stay: d.stay || '',
    meals: d.meals || [],
  })),
  highlights: fromLines(t.highlights),
  inclusions: fromLines(t.inclusions),
  exclusions: fromLines(t.exclusions),
  packingList: fromLines(t.packingList),
  notes: t.notes || '',
  cancellationPolicy: t.cancellationPolicy || '',
});

export function buildTrip(form) {
  const days = parseInt(form.duration, 10);
  const nights = form.nights === '' ? undefined : parseInt(form.nights, 10);
  const groupMax = parseInt(form.groupMax, 10);
  const occupancyPricing = OCCUPANCIES.filter((o) => form.sharing[o]).map((o) => ({
    occupancy: o,
    pricePerPerson: parseInt(form.sharing[o], 10),
  }));
  const price = occupancyPricing.length
    ? Math.min(...occupancyPricing.map((o) => o.pricePerPerson))
    : parseInt(form.pricePerPerson, 10);
  const original = form.originalPrice ? parseInt(form.originalPrice, 10) : undefined;

  if (form.name.trim().length < 3) throw new Error('Give the trip a name (at least 3 letters).');
  if (!(days >= 1 && days <= 60)) throw new Error('Duration must be 1–60 days.');
  if (nights !== undefined && nights > days) throw new Error('Nights can’t be more than days.');
  if (!(price >= 100)) throw new Error('Enter a price per person (₹100 or more).');
  if (occupancyPricing.some((o) => o.pricePerPerson < 100))
    throw new Error('Room-sharing prices must be ₹100 or more.');
  if (original !== undefined && original <= price)
    throw new Error('The original price must be higher than your selling price.');
  if (!(groupMax >= 1 && groupMax <= 100)) throw new Error('Group size must be 1–100.');
  const badBatch = form.departures.findIndex((b) => !b.start || !b.end || b.end < b.start);
  if (badBatch >= 0) throw new Error(`Set start and end dates for batch ${badBatch + 1}.`);
  const blankDay = form.itinerary.findIndex((d) => !d.title.trim());
  if (blankDay >= 0)
    throw new Error(`Give day ${blankDay + (form.dayZero ? 0 : 1)} a title, or remove it.`);

  return {
    name: form.name,
    photos: form.photos,
    description: form.description,
    tags: form.tags,
    difficulty: form.difficulty,
    imageTypes: form.imageTypes,
    groupSize: { min: 1, max: groupMax },
    duration: days,
    nights: nights ?? null,
    startPoint: form.startPoint,
    endPoint: form.endPoint,
    pickupPoint: form.pickupPoint,
    places: form.places
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean),
    pricePerPerson: price,
    originalPrice: original ?? null,
    occupancyPricing,
    gstPercent: form.gstPercent,
    departures: form.departures.map((b) => ({
      start: b.start,
      end: b.end,
      status: b.status,
      seatsLeft: b.seatsLeft === '' ? undefined : parseInt(b.seatsLeft, 10),
    })),
    dayZero: form.dayZero,
    itinerary: form.itinerary,
    highlights: toLines(form.highlights),
    inclusions: toLines(form.inclusions),
    exclusions: toLines(form.exclusions),
    packingList: toLines(form.packingList),
    notes: form.notes,
    cancellationPolicy: form.cancellationPolicy,
  };
}
