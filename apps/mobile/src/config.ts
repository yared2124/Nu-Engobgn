import Constants from 'expo-constants';

/**
 * THE switch between in-app AsyncStorage mock data and HTTP API (either the shared local mock server
 * `npm run dev:mock` or the real NestJS backend).
 * EXPO_PUBLIC_USE_MOCK=false makes every screen talk over HTTP to API_URL.
 */
export const USE_MOCK = (process.env.EXPO_PUBLIC_USE_MOCK ?? 'true') !== 'false';

function extractHost(uri?: string | null): string | null {
  if (!uri) return null;
  const cleaned = uri.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const hostPort = cleaned.split('/')[0] ?? '';
  const host = hostPort.split(':')[0] ?? '';
  if (!host || host === 'localhost' || host === '127.0.0.1') return null;
  return host;
}

function resolveApiUrl(): string {
  const configured = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1').replace(
    /\/+$/,
    '',
  );
  // On a physical phone in Expo Go, `localhost` points to the phone itself.
  // Automatically swap localhost/127.0.0.1 with the dev machine's LAN IP reported by Expo Metro.
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configured)) {
    const manifest2Host = (
      Constants.manifest2 as { extra?: { expoClient?: { hostUri?: string } } } | null
    )?.extra?.expoClient?.hostUri;
    const lanHost =
      extractHost(Constants.expoConfig?.hostUri) ??
      extractHost(Constants.expoGoConfig?.debuggerHost) ??
      extractHost(manifest2Host) ??
      extractHost(Constants.linkingUri);
    if (lanHost) {
      return configured.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)/i, `$1${lanHost}`);
    }
  }
  return configured;
}

export const API_URL = resolveApiUrl();
export const IS_LOCAL_API =
  /^http:\/\/(localhost|127\.0\.0\.1|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/i.test(API_URL);
export const APP_VERSION = '0.1.0';
export const MOCK_LATENCY_MS = 350;
export { MOCK_VERIFICATION_CODE } from './data/mockServer/constants';
export const OFFLINE_STORAGE_CAP_MB = 400;

export const GOOGLE_AUTH_CONFIG = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '',
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || '',
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || '',
};
export const HAS_GOOGLE_CLIENT_ID = Boolean(
  GOOGLE_AUTH_CONFIG.webClientId ||
  GOOGLE_AUTH_CONFIG.androidClientId ||
  GOOGLE_AUTH_CONFIG.iosClientId,
);
