import { newRoom } from '../components/RoomTypesEditor';

export const STAY_KINDS = ['hostel', 'homestay', 'guesthouse', 'hotel', 'camp'];
export const AMENITIES = [
  'Wi-Fi',
  'Hot water',
  'Lockers',
  'Kitchen',
  'Cafe',
  'Common room',
  'Laundry',
  'Parking',
  'Power backup',
  'Mountain view',
  'Workspace',
  'Bonfire',
];
export const GST_RATES = [0, 5, 12, 18];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const emptyStay = () => ({
  name: '',
  kind: 'hostel',
  location: '',
  address: '',
  description: '',
  photos: [],
  amenities: [],
  houseRules: '',
  checkInTime: '12:00',
  checkOutTime: '10:00',
  gstPercent: 0,
  cancellationPolicy: 'moderate',
  rooms: [newRoom()],
});

/** Server property -> form (numbers as text for the inputs). */
export const toForm = (s) => ({
  ...emptyStay(),
  ...s,
  rooms: (s.rooms || []).map((r) => ({
    ...r,
    sleeps: String(r.sleeps ?? 1),
    units: String(r.units ?? ''),
    pricePerNight: String(r.pricePerNight ?? ''),
  })),
});

/** Form -> request body, or a readable problem. */
export function toBody(form) {
  if (form.name.trim().length < 2) return { error: 'Enter the property name.' };
  if (form.location.trim().length < 3)
    return { error: 'Enter the area and state, e.g. Old Manali, Himachal Pradesh.' };
  if (!TIME.test(form.checkInTime) || !TIME.test(form.checkOutTime))
    return { error: 'Check-in and check-out times look like 12:00 and 10:00.' };
  if (!form.rooms.length) return { error: 'Add at least one room type.' };
  const rooms = [];
  for (const [i, r] of form.rooms.entries()) {
    const n = r.name.trim() || `Room type ${i + 1}`;
    if (r.name.trim().length < 2) return { error: `${n}: give it a name.` };
    if (!(Number(r.units) >= 1))
      return { error: `${n}: how many ${r.kind === 'dorm' ? 'beds' : 'rooms'}?` };
    if (!(Number(r.pricePerNight) >= 100))
      return { error: `${n}: price per night (at least ₹100).` };
    if (r.kind === 'private' && !(Number(r.sleeps) >= 1))
      return { error: `${n}: guests per room.` };
    rooms.push({
      ...(r._id ? { _id: r._id } : {}),
      name: r.name.trim(),
      kind: r.kind,
      units: Number(r.units),
      pricePerNight: Number(r.pricePerNight),
      sleeps: r.kind === 'dorm' ? 1 : Number(r.sleeps),
      gender: r.kind === 'dorm' ? r.gender : 'mixed',
    });
  }
  return {
    body: {
      name: form.name.trim(),
      kind: form.kind,
      location: form.location.trim(),
      address: form.address.trim(),
      description: form.description.trim(),
      photos: form.photos,
      amenities: form.amenities,
      houseRules: form.houseRules.trim(),
      checkInTime: form.checkInTime,
      checkOutTime: form.checkOutTime,
      gstPercent: Number(form.gstPercent),
      cancellationPolicy: form.cancellationPolicy || 'moderate',
      rooms,
    },
  };
}

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
