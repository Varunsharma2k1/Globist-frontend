/**
 * The "How TripTape works" card's video: a muted 16:9 loop bundled with the
 * app (1280×720, H.264 Main, keyframe every second, faststart, ~0.6 MB) plus
 * its first frame as the poster so nothing flashes while it loads.
 *
 * To swap it, replace mobile/assets/home/how-it-works.mp4 (re-encode big files
 * to ~720p first) and its poster. Set the video to null to show the
 * "Video coming soon" placeholder instead.
 */
export const HOW_IT_WORKS_VIDEO = require('../../../../assets/home/how-it-works.mp4');
export const HOW_IT_WORKS_POSTER = require('../../../../assets/home/how-it-works-poster.jpg');
