import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StorageAdapter } from './mockServer/db';

const KEY = 'nu.mock.db.v1';
/** Persists the mock database between app launches (mock mode only). */
export const asyncStorageAdapter: StorageAdapter = {
  load: () => AsyncStorage.getItem(KEY),
  save: (v) => AsyncStorage.setItem(KEY, v),
  clear: () => AsyncStorage.removeItem(KEY),
};
