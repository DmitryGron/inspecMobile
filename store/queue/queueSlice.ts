import { StateCreator } from 'zustand';

import { QueuedMutation } from '@/types/queue';

export interface QueueState {
  mutations: QueuedMutation[];
  isSyncing: boolean;
}

export interface QueueActions {
  enqueue: (mutation: Omit<QueuedMutation, 'status' | 'attempts' | 'enqueuedAt'>) => void;
  markProcessing: (id: string) => void;
  markDone: (id: string) => void;
  markFailed: (id: string, reason: string) => void;
  setSyncing: (value: boolean) => void;
  clearFailed: () => void;
  resetStale: () => void;
}

export const createQueueSlice: StateCreator<
  QueueState & QueueActions,
  [],
  [],
  QueueState & QueueActions
> = (set) => ({
  mutations: [],
  isSyncing: false,

  enqueue: (mutation) =>
    set((state) => ({
      mutations: [
        ...state.mutations,
        { ...mutation, status: 'pending', attempts: 0, enqueuedAt: new Date().toISOString() },
      ],
    })),

  markProcessing: (id) =>
    set((state) => ({
      mutations: state.mutations.map((m) =>
        m.id === id ? { ...m, status: 'processing', attempts: m.attempts + 1 } : m
      ),
    })),

  markDone: (id) => set((state) => ({ mutations: state.mutations.filter((m) => m.id !== id) })),

  markFailed: (id, reason) =>
    set((state) => ({
      mutations: state.mutations.map((m) =>
        m.id === id ? { ...m, status: 'failed', failureReason: reason } : m
      ),
    })),

  setSyncing: (value) => set({ isSyncing: value }),

  clearFailed: () =>
    set((state) => ({
      mutations: state.mutations.filter((m) => m.status !== 'failed'),
    })),

  resetStale: () =>
    set((state) => ({
      mutations: state.mutations.map((m) =>
        m.status === 'processing' ? { ...m, status: 'pending' } : m,
      ),
    })),
});
