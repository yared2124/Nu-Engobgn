import Constants from 'expo-constants';

/**
 * THE switch between in-app AsyncStorage mock data and HTTP API (either the shared local mock server
 * `npm run dev:mock` or the real NestJS backend).
 * EXPO_PUBLIC_USE_MOCK=false makes every screen talk over HTTP to API_URL.
 */
export const USE_MOCK = (process.env.EXPO_PUBLIC_USE_MOCK ?? 'true') !== 'false';

function resolveApiUrl(): string {
  const configured = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, '');
  // On a physical phone in Expo Go, `localhost` points to the phone itself.
  // Automatically swap localhost/127.0.0.1 with the dev machine's LAN IP reported by Expo Metro.
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configured)) {
    const hostUri = Constants.expoConfig?.hostUri;
    const lanHost = hostUri?.split(':')[0];
    if (lanHost && lanHost !== 'localhost' && lanHost !== '127.0.0.1') {
      return configured.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)/i, `$1${lanHost}`);
    }
  }
  return configured;
}

export const API_URL = resolveApiUrl();
export const IS_LOCAL_API = /^http:\/\/(localhost|127\.0\.0\.1|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/i.test(API_URL);
export const APP_VERSION = '0.1.0';
export const MOCK_LATENCY_MS = 350;
export { MOCK_VERIFICATION_CODE } from './data/mockServer/constants';
export const OFFLINE_STORAGE_CAP_MB = 400;
