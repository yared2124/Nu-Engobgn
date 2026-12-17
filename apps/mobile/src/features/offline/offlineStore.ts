import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { OFFLINE_STORAGE_CAP_MB } from '../../config';
import { api } from '../../api/endpoints';
import type { DestinationDetail } from '../../types/api';

/**
 * Offline destination guides (SRS 5.11). Stored in AsyncStorage for now; swap the body of these functions for
 * Expo SQLite later without touching screens. Only public guide content is stored, never account data (FR-OFF-07).
 */
const KEY = 'nu.offline.guides.v1';
export interface SavedGuide {
  savedAt: string;
  destination: DestinationDetail;
}
type Store = Record<string, SavedGuide>;

const listeners = new Set<() => void>();
export const subscribeOffline = (l: () => void) => (
  listeners.add(l),
  () => void listeners.delete(l)
);
const emit = () => listeners.forEach((l) => l());

export async function readAll(): Promise<Store> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
}
async function writeAll(s: Store) {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
  emit();
}
export const getGuide = async (id: string) => (await readAll())[id] ?? null;
export const sizeBytes = (s: Store) => JSON.stringify(s).length * 2; // UTF-16 estimate, excludes the image cache

export class StorageFullError extends Error {}

export async function saveGuide(id: string): Promise<SavedGuide> {
  const d = await api.catalog.destination(id);
  const store = await readAll();
  const guide: SavedGuide = {
    savedAt: new Date().toISOString(),
    destination: { ...d, isFavorite: false },
  }; // no user-specific flags
  const next = { ...store, [id]: guide };
  if (sizeBytes(next) > OFFLINE_STORAGE_CAP_MB * 1024 * 1024)
    throw new StorageFullError('Offline storage is full. Remove a guide first.');
  await writeAll(next);
  // Warm the image cache with a small, compressed set of pictures (they are resized by the image cache).
  void Image.prefetch(d.images.slice(0, 4).map((i) => i.url)).catch(() => {});
  return guide;
}
export async function removeGuide(id: string) {
  const store = await readAll();
  delete store[id];
  await writeAll(store);
}
export async function removeAllGuides() {
  await AsyncStorage.removeItem(KEY);
  emit();
}
/** Re-downloads every saved guide so content stays fresh (FR-OFF-06). Failures keep the old copy. */
export async function refreshAll(): Promise<void> {
  const store = await readAll();
  for (const id of Object.keys(store)) {
    try {
      await saveGuide(id);
    } catch {
      /* keep the previous copy */
    }
  }
}
