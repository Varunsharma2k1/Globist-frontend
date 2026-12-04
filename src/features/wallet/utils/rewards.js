/**
 * Traveller rewards. The rates live on the server only; each booking comes
 * back with the rupee amount it can earn (`booking.rewards.tape`). The app
 * never knows or shows a percentage.
 */

// Product rule: the referral is paid once the referred traveller completes
// their trip. Off for now (testing): it's paid as soon as they book.
export const REFERRAL_AFTER_COMPLETION = false;

export const reelReward = (booking) => Math.max(0, Math.round(booking?.rewards?.tape || 0));

export const referralReward = (booking) => Math.max(0, Math.round(booking?.rewards?.referral || 0));

/** "₹240", or "a reward" when the amount isn't known (device-only demo trips). */
export const rewardLabel = (amount) =>
  amount > 0 ? `₹${amount.toLocaleString('en-IN')}` : 'a reward';
