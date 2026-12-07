import { useSyncExternalStore } from 'react';
import {
  getUniversalBatteryRevision,
  subscribeUniversalBatteryState,
} from '@/lib/universalBatteryPacks';

export function useUniversalBatteryRevision() {
  return useSyncExternalStore(
    subscribeUniversalBatteryState,
    getUniversalBatteryRevision,
    getUniversalBatteryRevision,
  );
}
