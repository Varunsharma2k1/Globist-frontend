import { isServerId } from '../../../context/CommunitiesContext';

/**
 * "Join my trip" posts: what the reader can do with the TripTape trip.
 * Shared by the feed card ("View trip") and the post page ("Book this date
 * to join"), so both open the same trip, on the same date, with the same
 * referral (the server credits the post's author for the booking).
 */

/** A real TripTape trip on a server post (older posts only have dates). */
export const isTripTapeBuddy = (post) => Boolean(post?.buddy?.trip) && isServerId(post.id);

/** The reader can still book it: not their own post, not booked already. */
export const canViewTrip = (post) =>
  isTripTapeBuddy(post) && !post.isMine && !post.buddy.bookedByMe;

/** Opens the trip with this post's date picked and the referral attached. */
export const openBuddyTrip = (navigation, post) =>
  navigation.navigate('TripDetail', {
    tripId: post.buddy.trip,
    date: post.buddy.startDate ? String(post.buddy.startDate).slice(0, 10) : null,
    referral: {
      referredBy: post.authorId,
      creatorHandle: post.handle,
      communityPostId: post.id,
    },
  });
