import { newId, handleOf } from './ledgerIds';

/**
 * A tape tagged from a hostel/stay. Stays aren't kept on the device: the
 * server already checked the booking (own, after checkout, once) before this
 * runs, so here it's only credited, never twice for the same stay booking.
 */
export function addStayReel(state, { user, stayTag, ...fields }) {
  // Checked on wallet entries too, so deleting the tape and posting again never pays twice.
  const already =
    state.reels.some((r) => r.stayBookingId === stayTag.bookingId) ||
    state.transactions.some((t) => t.stayBookingId === stayTag.bookingId);
  const reel = {
    _id: newId('REEL'),
    isLocal: true,
    user: { _id: user._id, name: user.name },
    creatorHandle: handleOf(user),
    creatorTier: user.explorerTier || 'bronze',
    likes: 0,
    comments: 0,
    shares: 0,
    ...fields, // caption, location, mediaUrl, imageType, backendId
    isAffiliate: true,
    agency: stayTag.hostName ? { name: stayTag.hostName } : null,
    stayBookingId: stayTag.bookingId,
    createdAt: new Date().toISOString(),
  };
  const reward = already ? 0 : Math.max(0, Math.round(stayTag.reward || 0));
  const transactions = reward
    ? [
        {
          _id: newId('TX'),
          type: 'reel',
          userId: user._id,
          amount: reward,
          stayBookingId: stayTag.bookingId,
          reelId: reel._id,
          tripTitle: stayTag.name,
          agencyName: stayTag.hostName,
          createdAt: reel.createdAt,
        },
        ...state.transactions,
      ]
    : state.transactions;
  return { state: { ...state, reels: [reel, ...state.reels], transactions }, reel, reward };
}
