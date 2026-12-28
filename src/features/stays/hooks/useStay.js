import { useCallback, useEffect, useRef, useState } from 'react';
import { getStay, bookStay, addDays, isoDay } from '../../../api/stays';
import { nightsBetween } from '../utils/stayDates';
import { runCheckout } from '../../payments/checkout';

const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * One property for the chosen dates: reloads availability when the dates
 * change, keeps the picked room type and count valid, and books with an
 * idempotency key (a retried tap never books twice).
 */
export function useStay(stayId) {
  // Tomorrow for one night, until changed on the calendar.
  const [dates, setDates] = useState(() => {
    const checkIn = addDays(isoDay(new Date()), 1);
    return { checkIn, checkOut: addDays(checkIn, 1) };
  });
  const [stay, setStay] = useState(null);
  const [error, setError] = useState(null);
  const [pick, setPick] = useState({ roomId: null, units: 1 });
  const [booking, setBooking] = useState(false);
  const key = useRef(newKey());
  const { checkOut } = dates;
  const nights = nightsBetween(dates.checkIn, checkOut);

  const load = useCallback(async () => {
    try {
      const s = await getStay(stayId, { checkIn: dates.checkIn, checkOut });
      setStay(s);
      setError(null);
      // Drop a pick that no longer fits these dates.
      setPick((p) => {
        const room = s.rooms.find((r) => r.id === p.roomId);
        if (!room || room.left === 0) return { roomId: null, units: 1 };
        return { ...p, units: Math.min(p.units, room.left ?? p.units) };
      });
    } catch (e) {
      setError(e);
    }
  }, [stayId, dates.checkIn, checkOut]);

  useEffect(() => {
    load();
  }, [load]);

  const room = stay?.rooms.find((r) => r.id === pick.roomId) || null;
  const base = room ? room.pricePerNight * pick.units * nights : 0;
  const tax = Math.round((base * (stay?.gstPercent || 0)) / 100);

  const book = async () => {
    setBooking(true);
    try {
      const res = await bookStay(stayId, {
        roomId: room.id,
        checkIn: dates.checkIn,
        checkOut,
        units: pick.units,
        clientKey: key.current,
      });
      key.current = newKey();
      // WhatsApp mode: beds held as a request; the guest pays the host directly.
      if (res?.status === 'requested') {
        return { booking: res, requested: true, whatsappUrl: res.whatsappUrl };
      }
      // Online payment on (server setting): the beds are held until it's paid.
      if (res?.checkout?.required) {
        const pay = await runCheckout(res.checkout, { bookingId: res._id, kind: 'stay' });
        return { booking: pay.booking || res, paid: pay.paid, pay };
      }
      return { booking: res, paid: true };
    } finally {
      setBooking(false);
      load();
    }
  };

  return {
    stay,
    error,
    reload: load,
    dates: { ...dates, nights },
    setDates, // ({ checkIn, checkOut })
    pick,
    selectRoom: (roomId) => setPick({ roomId, units: 1 }),
    setUnits: (units) => setPick((p) => ({ ...p, units })),
    room,
    price: { base, tax, total: base + tax },
    book,
    booking,
  };
}
