/**
 * THE switch between mock data and the real backend.
 * EXPO_PUBLIC_USE_MOCK=false (and EXPO_PUBLIC_API_URL set) makes every screen use the REST API instead of src/data.
 */
export const USE_MOCK = (process.env.EXPO_PUBLIC_USE_MOCK ?? 'true') !== 'false';
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
export const APP_VERSION = '0.1.0';
export const MOCK_LATENCY_MS = 350;
export { MOCK_VERIFICATION_CODE } from './data/mockServer/constants';
export const OFFLINE_STORAGE_CAP_MB = 400;
