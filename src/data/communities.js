/**
 * Travel communities people can join (frontend-only demo data, like the other
 * local datasets). Covers are bundled photos from assets/home.
 * Member and online counts are real and come from the server (/communities/stats).
 */
export const COMMUNITY_CATEGORIES = [
  'All',
  'Trekking',
  'Offbeat',
  'Solo',
  'Road trips',
  'Stays & food',
  'Photography',
];

/**
 * The kinds of post (the server checks the same list). Communities are for
 * trip planning, so each kind asks for the details it needs (see PostComposerModal).
 *   tone: which colors.pastel the type's chip uses.
 */
export const POST_TYPES = [
  {
    id: 'question',
    label: 'Question',
    plural: 'Questions',
    hint: 'Ask people who have been there',
    titlePlaceholder: 'e.g. Is Kedarkantha doable in late March?',
    tone: 'mountain',
  },
  {
    id: 'buddy',
    // "Join my trip": always a TripTape trip and date, so finding company
    // leads to a booking (server: communities.joinTrip.js).
    label: 'Join my trip',
    plural: 'Trips to join',
    hint: 'Going on a TripTape trip? Find people to book it with you',
    titlePlaceholder: 'e.g. Looking for 2 riders',
    tone: 'peach',
  },
  {
    // Retired: road and weather news is asked as a Question now. Kept so
    // older Conditions posts still show their chip and place; not offered
    // when writing a post or in the feed's filter.
    id: 'conditions',
    retired: true,
    label: 'Conditions',
    plural: 'Conditions',
    hint: 'Roads, weather, snow: right now. Disappears after 72 hours.',
    titlePlaceholder: 'e.g. Road to Chandratal closed today',
    tone: 'desert',
  },
  {
    id: 'report',
    label: 'Trip report',
    plural: 'Trip reports', // not just "Reports": that reads like reporting a post
    hint: 'How your trip went, for the next person',
    titlePlaceholder: 'e.g. Kedarkantha in 6 days: my honest breakdown',
    tone: 'beach',
  },
];
/**
 * The two ways a community's feed is ordered. The server does the ordering
 * (globist-backend communities.trending.js), so it covers every post, not
 * only the ones loaded. `summary` is shown under the Trending / New switch so
 * anyone can see why posts are in this order; FEED_ORDER_EXPLAINER is the
 * longer "How it works".
 */
export const FEED_SORTS = [
  {
    id: 'trending',
    label: 'Trending',
    summary:
      'Recent posts people upvote come first. Every upvote keeps a post near the top longer.',
  },
  {
    id: 'new',
    label: 'New',
    summary: "Every post in the order it was posted, newest first. Votes don't change the order.",
  },
];
export const FEED_ORDER_EXPLAINER = [
  'New: every post by the time it was posted, newest first.',
  '',
  "Trending: also newest first, but a post's points (the number between the vote arrows: upvotes minus downvotes) make it count as newer, so it stays near the top longer:",
  '•  1 point: about 7 hours longer',
  '•  9 points: 1 day longer',
  '•  99 points: 2 days longer',
  'Each extra day needs 10× the points, so no post stays on top for weeks. Downvotes work the other way: the post sinks.',
  '',
  'Posts pinned by moderators stay on top in both.',
].join('\n');

/** The kinds you can pick when writing a post (and filter the feed by). */
export const NEW_POST_TYPES = POST_TYPES.filter((t) => !t.retired);
export const getPostType = (id) => POST_TYPES.find((t) => t.id === id) || POST_TYPES[0];

/** Why someone reports a post or comment. `id` must match the server's list. */
export const REPORT_REASONS = [
  { id: 'fake', label: 'Fake or made up' },
  { id: 'spam', label: 'Spam or ads' },
  { id: 'unsafe', label: 'Unsafe or harmful advice' },
  { id: 'wrong-info', label: 'Wrong or outdated info' },
  { id: 'other', label: 'Something else' },
];

export const COMMUNITIES = [
  {
    id: 'kedarkantha-club',
    name: 'Kedarkantha Trekking Club',
    handle: 'KedarkanthaClub',
    category: 'Trekking',
    tagline: 'Summit reports, batch buddies and gear checklists',
    about:
      'Everything for the classic winter trek in Uttarakhand: honest trek reports, packing lists, fitness plans and people to share a batch with.',
    cover: require('../../assets/home/kedarkantha-peak.jpg'),
  },
  {
    id: 'offbeat-himalaya',
    name: 'Offbeat Himalaya Collective',
    handle: 'OffbeatHimalaya',
    category: 'Offbeat',
    tagline: 'Villages, passes and valleys nobody put on a billboard',
    about:
      'A club for the quiet side of the mountains: Kinnaur, Pithoragarh, Tirthan and beyond. Share routes, homestays and places that deserve to stay uncrowded.',
    cover: require('../../assets/home/kalpa-kinnaur.jpg'),
  },
  {
    id: 'solo-trippies',
    name: 'Solo Trippies India',
    handle: 'SoloTrippies',
    category: 'Solo',
    tagline: 'Travelling alone, never lonely',
    about:
      'Plans, safety tips and weekend meet-ups for people who travel solo. New here? Say hi and tell us where you are headed next.',
    cover: require('../../assets/home/rishikesh-ganges.jpg'),
  },
  {
    id: 'spiti-riders',
    name: 'Spiti & Ladakh Riders',
    handle: 'SpitiRiders',
    category: 'Road trips',
    tagline: 'Road conditions, routes and rides above 4,000 m',
    about:
      'Live road updates, bike setups, permits and itineraries for riders heading up to Spiti, Ladakh and the passes in between.',
    cover: require('../../assets/home/spiti-snow.jpg'),
  },
  {
    id: 'homestay-hunters',
    name: 'Homestay Hunters',
    handle: 'HomestayHunters',
    category: 'Stays & food',
    tagline: 'Cosy homestays, hidden cafés and the best chai stops',
    about:
      'Real stays run by real families, plus the cafés and kitchens worth a detour. Prices, hosts and what to order.',
    cover: require('../../assets/home/munsiyari-panchachuli.jpg'),
  },
  {
    id: 'monsoon-trails',
    name: 'Monsoon Trails',
    handle: 'MonsoonTrails',
    category: 'Trekking',
    tagline: 'Valley of Flowers, waterfalls and everything green',
    about:
      'Treks and walks that come alive in the rains. Bloom updates, leech survival tips and trail conditions from people on the ground.',
    cover: require('../../assets/home/valley-of-flowers.jpg'),
  },
  {
    id: 'frames-himalaya',
    name: 'Frames from the Himalaya',
    handle: 'FramesHimalaya',
    category: 'Photography',
    tagline: 'Golden hours, blue hours and the shots in between',
    about:
      'Landscape and travel photography from the mountains. Post your frames, swap settings and plan sunrise shoots together.',
    cover: require('../../assets/home/uttarakhand-ridges.jpg'),
  },
];

export const getCommunity = (id) => COMMUNITIES.find((c) => c.id === id) || null;
