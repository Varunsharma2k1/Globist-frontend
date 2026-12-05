import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { ENV } from '../config/env';

// Expo Go has no Google sign-in native code; don't even try to load it there
// (the attempt logs a red TurboModuleRegistry error).
const IN_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/**
 * Native Google sign-in (@react-native-google-signin). The module is native
 * code, so it exists only in a development/production build, not in Expo Go;
 * it's required lazily so the rest of the app still runs in Expo Go.
 */
let configured = false;

function loadModule() {
  if (IN_EXPO_GO) return null;
  try {
    // eslint-disable-next-line global-require
    return require('@react-native-google-signin/google-signin');
  } catch {
    return null;
  }
}

export class GoogleSignInError extends Error {}

/** Opens the Google account picker. Returns an ID token, or null if cancelled. */
export async function getGoogleIdToken() {
  const mod = loadModule();
  if (!mod?.GoogleSignin) {
    throw new GoogleSignInError(
      'Google sign-in needs the development build (it does not work in Expo Go).'
    );
  }
  if (!ENV.GOOGLE_WEB_CLIENT_ID) {
    throw new GoogleSignInError(
      'Google sign-in is not configured (EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID).'
    );
  }
  const ios = Platform.OS === 'ios';
  if (ios && !ENV.GOOGLE_IOS_CLIENT_ID) {
    throw new GoogleSignInError(
      'Google sign-in on iPhone is not configured (EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID).'
    );
  }
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = mod;
  if (!configured) {
    // webClientId: the token's audience, which the server checks.
    // iosClientId: who the sign-in sheet runs as on iPhone (Android doesn't need one).
    GoogleSignin.configure({
      webClientId: ENV.GOOGLE_WEB_CLIENT_ID,
      ...(ios ? { iosClientId: ENV.GOOGLE_IOS_CLIENT_ID } : null),
    });
    configured = true;
  }
  try {
    if (!ios) await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return null; // user closed the sheet
    if (!res.data.idToken) throw new GoogleSignInError('Google did not return an ID token.');
    return res.data.idToken;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    if (isErrorWithCode(e) && e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new GoogleSignInError('Google Play services is not available on this device.');
    }
    throw e;
  }
}

/** Clears the cached Google account so the picker shows again next time. */
export async function signOutGoogle() {
  const mod = loadModule();
  if (!mod?.GoogleSignin || !configured) return;
  try {
    await mod.GoogleSignin.signOut();
  } catch {
    // not signed in with Google
  }
}
