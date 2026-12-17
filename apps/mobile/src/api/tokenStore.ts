import * as SecureStore from 'expo-secure-store';

/** Tokens live only in the platform keystore, never AsyncStorage (SRS SEC-01). */
const ACCESS = 'nu.accessToken';
const REFRESH = 'nu.refreshToken';
let cache: { access: string | null; refresh: string | null } | null = null;

export async function loadTokens() {
  if (!cache)
    cache = {
      access: await SecureStore.getItemAsync(ACCESS),
      refresh: await SecureStore.getItemAsync(REFRESH),
    };
  return cache;
}
export async function getAccessToken() {
  return (await loadTokens()).access;
}
export async function getRefreshToken() {
  return (await loadTokens()).refresh;
}
export async function setTokens(access: string, refresh: string) {
  cache = { access, refresh };
  await Promise.all([
    SecureStore.setItemAsync(ACCESS, access),
    SecureStore.setItemAsync(REFRESH, refresh),
  ]);
}
export async function clearTokens() {
  cache = { access: null, refresh: null };
  await Promise.all([SecureStore.deleteItemAsync(ACCESS), SecureStore.deleteItemAsync(REFRESH)]);
}
