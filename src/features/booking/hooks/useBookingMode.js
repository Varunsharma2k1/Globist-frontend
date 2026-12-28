import { useEffect, useState } from 'react';
import { getPaymentsConfig } from '../../../api/payments';

/**
 * How bookings work right now (a server setting):
 *   'whatsapp' — request → chat with the agency → "I've paid" (launch)
 *   'razorpay' — pay in the app
 * Starts as 'whatsapp' (the server default) until the server answers.
 */
export function useBookingMode() {
  const [mode, setMode] = useState('whatsapp');
  useEffect(() => {
    let live = true;
    getPaymentsConfig()
      .then((c) => live && c?.bookingMode && setMode(c.bookingMode))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return mode;
}

export default useBookingMode;
