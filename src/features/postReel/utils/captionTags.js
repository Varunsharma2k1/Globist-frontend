/**
 * Hashtag help for the Post Tape caption.
 *
 * While the user types a word that starts with "#", the caption box shows
 * tags they can tap to finish it (like Instagram):
 *   caption "Sunset at Triund #ma"  ->  #Manali  #mountains  …
 * Tags made from the tagged location come first (#Manali, #HimachalPradesh),
 * then common travel tags.
 */

export const CAPTION_MAX = 2200; // the server keeps at most this many characters (same as Instagram)
const MAX_TAGS = 8;

const TRAVEL_TAGS = [
  'travel',
  'mountains',
  'himachal',
  'uttarakhand',
  'trekking',
  'hiking',
  'roadtrip',
  'backpacking',
  'solotravel',
  'wanderlust',
  'sunset',
  'sunrise',
  'camping',
  'snow',
  'nature',
  'adventure',
  'weekendgetaway',
  'incredibleindia',
  'travelgram',
  'monsoon',
  'waterfall',
  'lake',
  'homestay',
  'cafe',
  'triptape',
];

/**
 * The "#word" being typed at the end of the caption, or null.
 *   "Sunset at #tri"  -> "tri"
 *   "Sunset at #"     -> ""     (just typed "#": show the top tags)
 *   "Sunset at Triund"-> null   (not typing a tag)
 * We look at the end of the text because that's where people type; editing
 * a word in the middle simply shows no suggestions.
 */
export function tagBeingTyped(caption) {
  const match = /(?:^|\s)#(\w*)$/.exec(caption || '');
  return match ? match[1] : null;
}

/** "Manali, Himachal Pradesh" -> ["Manali", "HimachalPradesh"] */
function tagsFromLocation(location) {
  return String(location || '')
    .split(',')
    .map((part) => part.replace(/\(.*?\)/g, '').replace(/[^A-Za-z0-9]+/g, ''))
    .filter((tag) => tag.length >= 2);
}

/** Tags to offer for what's being typed (without the "#"). */
export function suggestTags(caption, location) {
  const typed = tagBeingTyped(caption);
  if (typed === null) return [];

  const alreadyUsed = new Set((caption.match(/#\w+/g) || []).map((t) => t.slice(1).toLowerCase()));
  const wanted = typed.toLowerCase();

  const seen = new Set();
  const result = [];
  for (const tag of [...tagsFromLocation(location), ...TRAVEL_TAGS]) {
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (!key.startsWith(wanted)) continue; // doesn't match what's typed
    if (key === wanted) continue; // already fully typed
    if (alreadyUsed.has(key)) continue; // already in the caption
    result.push(tag);
    if (result.length >= MAX_TAGS) break;
  }
  return result;
}

/** Replace the half-typed "#tri" at the end with the full tag + a space. */
export function insertTag(caption, tag) {
  return caption.replace(/#\w*$/, `#${tag} `);
}
