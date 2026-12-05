import AsyncStorage from '@react-native-async-storage/async-storage';
import * as catalog from '../cache/catalog';
import { preloadImages } from './preloadImages';
import { CAROUSEL_SLIDES } from '../features/home/data/carouselSlides';
import { getStatePaths } from '../features/indiaMap/geo/mapGeometry';

/**
 * Everything the top of Home needs before it's shown, so it opens fully
 * painted while the splash plays:
 *
 *   1. carousel photos       — downloaded and in the image cache
 *   2. live map              — pins + "N spots · N tapes" (cached API data)
 *                              and India's state shapes parsed once, so the
 *                              map doesn't stall Home's first frame
 *   3. featured regions + the first trending cards — data and photos
 *
 * The data comes from public endpoints that the server serves from Redis,
 * and is also kept on the phone (cache/catalog), so later launches show it
 * at once and refresh behind it. Adding something to Home's first screen?
 * Add its preload here.
 *
 * Called at app start (App.js); the splash waits for it (AppNavigator).
 * Runs once, never rejects: a failed step just means that part of Home
 * loads normally.
 */
const FIRST_TRENDING_CARDS = 8;
const LEGACY_KEYS = ['triptape.catalog.v1', 'triptape.indiaMap.places.v2'];

let preparing = null;

export function prepareHome() {
  if (!preparing) {
    AsyncStorage.multiRemove(LEGACY_KEYS).catch(() => {}); // superseded caches

    const carousel = preloadImages(CAROUSEL_SLIDES.map((s) => s.image));
    const mapShapes = new Promise((resolve) => {
      setTimeout(() => {
        try {
          getStatePaths();
        } catch {
          // the map card parses them itself when it mounts
        }
        resolve();
      }, 0);
    });
    const data = catalog
      .warm(['featured', 'trips', 'places', 'tapeStats'])
      .then(() =>
        preloadImages([
          ...catalog.imagesOf('featured'),
          ...catalog.imagesOf('trips', FIRST_TRENDING_CARDS),
        ])
      );
    catalog.load('regions').catch(() => {}); // Explore only: not needed for the first screen

    preparing = Promise.allSettled([carousel, mapShapes, data]).then(() => undefined);
  }
  return preparing;
}

export default prepareHome;
