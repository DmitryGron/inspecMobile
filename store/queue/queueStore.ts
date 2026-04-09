import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createQueueSlice, QueueState, QueueActions } from './queueSlice';

export const useQueueStore = create<QueueState & QueueActions>()(
  persist(
    (set, get, api) => createQueueSlice(set, get, api),
    {
      name: 'offline-queue',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
