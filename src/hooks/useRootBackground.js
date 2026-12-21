import { useEffect } from 'react';
import { requireOptionalNativeModule } from 'expo';

/**
 * Paints the app's root view (the layer under every screen) in the theme's
 * background colour.
 *
 * Why: it is white by default. On Android, while going back, the screens
 * slide and for a moment that root shows through, which flickers white in
 * dark mode. Each screen is already painted (contentStyle in AppNavigator);
 * this covers the layer under them too.
 *
 * Uses expo-system-ui. A build made before that native module was included
 * doesn't have it, so check first and simply do nothing there.
 */
export function useRootBackground(color) {
  useEffect(() => {
    if (!color || !requireOptionalNativeModule('ExpoSystemUI')) return;
    const SystemUI = require('expo-system-ui');
    SystemUI.setBackgroundColorAsync(color).catch(() => {});
  }, [color]);
}
