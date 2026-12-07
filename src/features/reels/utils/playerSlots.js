/**
 * Which positions in the reel list get a video player right now.
 *
 *   the reel on screen      (activeIndex)
 *   the previous `behind`   (so swiping back up is instant too)
 *   the next `ahead` reels  (so swiping down starts instantly)
 *
 * A short feed is shown as a looped list (the same reels repeated), so one
 * reel can appear several times in that window. Each reel gets ONE player,
 * given to its first position in the order above: the reel on screen always
 * wins, then the one you just left. (If "ahead" came first, the reel you
 * just left could lose its player to a copy further down, which made it
 * reload when you swiped back.) Other copies show the thumbnail until they
 * get the player.
 *
 * Pure function (no React, no native code), so it's easy to test.
 *
 * @param {Array<{_id?: string, mediaUrl?: string}>} list  what the FlatList renders
 * @param {number} activeIndex
 * @param {{ahead?: number, behind?: number}} [opts]
 * @returns {Map<number, string>} list index → reel id
 */
export function playerSlots(list, activeIndex, { ahead = 5, behind = 1 } = {}) {
  const order = [activeIndex];
  for (let i = 1; i <= behind; i++) order.push(activeIndex - i);
  for (let i = 1; i <= ahead; i++) order.push(activeIndex + i);

  const slots = new Map();
  const taken = new Set();
  for (const index of order) {
    const reel = list[index];
    if (!reel?._id || !reel.mediaUrl || taken.has(reel._id)) continue;
    taken.add(reel._id);
    slots.set(index, reel._id);
  }
  return slots;
}

export default playerSlots;
