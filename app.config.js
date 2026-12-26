/**
 * Dynamic additions on top of app.json (Expo merges them; app.json stays the
 * source of truth for everything else). Values come from env vars, so
 * nothing here is tied to one machine or one Google project.
 *
 * Google sign-in on iOS: Google returns to the app through a URL scheme
 * derived from the iOS OAuth client ID. Set EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
 * (e.g. 1234-abcd.apps.googleusercontent.com) and the scheme is added here.
 * Without it the iOS build still works; only the Google button reports that
 * it isn't configured.
 */
const GOOGLE_PLUGIN = '@react-native-google-signin/google-signin';

/**
 * Two apps from one codebase:
 *   "TripTape"       com.triptape.app          the real app, production server
 *   "TripTape Test"  com.triptape.app.staging  the test app, staging server
 *
 * eas.json's `preview` profile sets APP_VARIANT=staging (and ci-cd.yml does
 * the same for over-the-air updates from the `staging` branch). Its own app
 * ID lets both apps sit on one phone. Its own link scheme
 * (triptape-staging://) means links from the staging server open the Test
 * app, never the real one; the server picks the scheme the same way
 * (APP_ENV=staging). src/config/env.js reads extra.appVariant to know it's
 * the Test app, which shows a small "TEST" label on every screen.
 */
const TEST_APP_ID = 'com.triptape.app.staging';

function variantConfig(config) {
  if (process.env.APP_VARIANT !== 'staging') return {};
  return {
    name: 'TripTape Test',
    scheme: ['triptape-staging', TEST_APP_ID],
    ios: { ...config.ios, bundleIdentifier: TEST_APP_ID },
    android: { ...config.android, package: TEST_APP_ID },
    extra: { ...config.extra, appVariant: 'staging' },
  };
}

/**
 * "1234-abcd.apps.googleusercontent.com" -> "com.googleusercontent.apps.1234-abcd".
 * Accepts the ID with the suffix once, repeated or missing, or already in
 * scheme form; must match how src/config/env.js reads it.
 */
function googleIosUrlScheme(clientId) {
  const id = (clientId || '')
    .trim()
    .replace(/^com\.googleusercontent\.apps\./, '')
    .replace(/(\.apps\.googleusercontent\.com)+$/, '');
  return id ? `com.googleusercontent.apps.${id}` : null;
}

/**
 * Over-the-air updates for store builds (EAS Update; see
 * .github/workflows/ci-cd.yml and release.yml). Only switched on once the app
 * is linked to its expo.dev project: CI runs `eas init`, which writes
 * extra.eas.projectId into app.json. Local `expo start` is unaffected.
 *
 * runtimeVersion "fingerprint" is a hash of the app's native code. An update
 * only reaches builds with the same hash, so JS that needs a new native module
 * never lands on a build without it: that change waits for a new store build.
 */
function releaseUpdatesConfig(config) {
  const projectId = config.extra?.eas?.projectId;
  if (!projectId) return {};
  return {
    runtimeVersion: { policy: 'fingerprint' },
    updates: { url: `https://u.expo.dev/${projectId}` },
  };
}

/**
 * Phone previews (EAS Update opened in Expo Go). Only the preview workflow
 * (.github/workflows/expo-go-preview.yml) sets EXPO_GO_PREVIEW=1; normal
 * builds and `expo start` are unaffected. Expo Go only loads updates whose
 * runtime version names its SDK, e.g. "exposdk:58.0.0".
 */
function expoGoPreviewConfig(config) {
  if (process.env.EXPO_GO_PREVIEW !== '1') return {};
  const sdkMajor = require('expo/package.json').version.split('.')[0];
  const projectId = config.extra?.eas?.projectId;
  return {
    runtimeVersion: `exposdk:${sdkMajor}.0.0`,
    ...(projectId ? { updates: { url: `https://u.expo.dev/${projectId}` } } : {}),
  };
}

module.exports = ({ config: baseConfig }) => {
  const config = { ...baseConfig, ...variantConfig(baseConfig) };
  const iosUrlScheme = googleIosUrlScheme(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID);
  const plugins = (config.plugins || []).map((p) => {
    const name = Array.isArray(p) ? p[0] : p;
    if (name !== GOOGLE_PLUGIN) return p;
    // With options the plugin uses plain OAuth client IDs (no Firebase files).
    return iosUrlScheme ? [GOOGLE_PLUGIN, { iosUrlScheme }] : p;
  });
  // The Expo Go preview comes last so its runtimeVersion wins in that workflow.
  return { ...config, plugins, ...releaseUpdatesConfig(config), ...expoGoPreviewConfig(config) };
};
