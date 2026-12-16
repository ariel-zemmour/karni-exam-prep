import { useSyncExternalStore } from 'react';
import { getVersion, subscribe } from '../lib/storage';

/** Re-render when versioned storage changes (name, progress, records). */
export function useStoreVersion(): number {
  return useSyncExternalStore(subscribe, getVersion, () => 0);
}
