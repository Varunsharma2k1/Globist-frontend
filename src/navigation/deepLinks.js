import { useEffect } from 'react';
import { Linking } from 'react-native';
import { navigationRef } from './navigationRef';

/**
 * TripTape links (custom scheme; works in the installed build or a dev
 * client, not Expo Go):
 *   triptape://plans/join/<token>   -> PlanJoin
 *   triptape://passes/join/<token>  -> PassJoin (a friend's shared pass)
 *   triptape://plans/<planId>       -> Plan
 *   triptape://regions/<regionKey>  -> RegionHub
 *   triptape://reels/<reelId>       -> ReelViewer (a shared tape)
 *   triptape://trips/<tripId>       -> TripDetail (a shared trip)
 *   triptape://stays/<stayId>       -> Stay (a shared stay)
 *   triptape://facts/<factId>       -> FactDetail (a shared "Did you know?")
 *   triptape://happening/<slug>     -> HappeningDetail (a shared "Happening now" item)
 *
 * The TripTape Test app answers to triptape-staging:// instead (see
 * app.config.js); links are built with appLink() from src/config.
 *
 * Handled here instead of React Navigation's `linking` because the app shows
 * a splash-only navigator first: a link that arrives at launch is queued and
 * opened once the main screens exist. Inputs are pattern-checked; anything
 * else is ignored.
 */
const ROUTES = [
  { re: /^plans\/join\/([A-Za-z0-9_-]{32})$/, to: (m) => ['PlanJoin', { token: m[1] }] },
  { re: /^passes\/join\/([A-Za-z0-9_-]{32})$/, to: (m) => ['PassJoin', { token: m[1] }] },
  { re: /^plans\/([a-f0-9]{24})$/, to: (m) => ['Plan', { planId: m[1] }] },
  { re: /^regions\/([a-z0-9-]{1,60})$/, to: (m) => ['RegionHub', { regionKey: m[1] }] },
  { re: /^reels\/([a-f0-9]{24})$/, to: (m) => ['ReelViewer', { reelId: m[1] }] },
  { re: /^trips\/([a-f0-9]{24})$/, to: (m) => ['TripDetail', { tripId: m[1] }] },
  { re: /^stays\/([a-f0-9]{24})$/, to: (m) => ['Stay', { stayId: m[1] }] },
  { re: /^facts\/([A-Za-z0-9][A-Za-z0-9_-]{0,99})$/, to: (m) => ['FactDetail', { factId: m[1] }] },
  { re: /^happening\/([a-z0-9-]{1,80})$/, to: (m) => ['HappeningDetail', { slug: m[1] }] },
];

export function parseLink(url) {
  const match =
    /^(?:triptape(?:-staging)?|com\.triptape\.app(?:\.staging)?):\/\/+(.+?)\/?(?:[?#].*)?$/.exec(
      String(url || '')
    );
  if (!match) return null;
  for (const r of ROUTES) {
    const m = r.re.exec(match[1]);
    if (m) return r.to(m);
  }
  return null;
}

let pending = null;

/**
 * Open a screen as soon as the main screens exist (right away if they do).
 * Used for things that can arrive during the splash: links, push taps.
 */
export function openWhenReady(name, params) {
  pending = [name, params];
  tryOpen();
}

function tryOpen() {
  if (!pending || !navigationRef.isReady()) return;
  const names = navigationRef.getRootState()?.routeNames || [];
  if (!names.includes(pending[0])) return; // still on the splash
  const [name, params] = pending;
  pending = null;
  navigationRef.navigate(name, params);
}

/** Mount once inside the NavigationContainer's parent. */
export function useDeepLinks() {
  useEffect(() => {
    const handle = (url) => {
      const target = parseLink(url);
      if (target) openWhenReady(...target);
    };
    Linking.getInitialURL()
      .then(handle)
      .catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    const unsubState = navigationRef.addListener?.('state', tryOpen);
    return () => {
      sub.remove();
      unsubState?.();
    };
  }, []);
}
