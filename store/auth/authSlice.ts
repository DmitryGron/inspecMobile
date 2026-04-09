import * as SecureStore from 'expo-secure-store';
import { StateCreator } from 'zustand';

import { authService } from '@/services/auth';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  refreshToken: string | null;
  userId: number | null;
  role: 'admin' | 'user' | null;
}

export interface AuthActions {
  initialize: () => Promise<void>;
  setTokens: (access: string, refresh: string) => Promise<void>;
  clearTokens: () => Promise<void>;
  // updateAccessToken is called by the axios interceptor after silent refresh
  updateAccessToken: (access: string) => Promise<void>;
}

export const createAuthSlice: StateCreator<
  AuthState & AuthActions,
  [],
  [],
  AuthState & AuthActions
> = (set) => ({
  status: 'loading',
  accessToken: null,
  refreshToken: null,
  userId: null,
  role: null,

  initialize: async () => {
    const access = await SecureStore.getItemAsync('accessToken');
    const refresh = await SecureStore.getItemAsync('refreshToken');
    if (!access || !refresh) {
      set({ status: 'unauthenticated' });
      return;
    }

    // Decode JWT payload (no verification needed client-side — server verifies)
    const payload = JSON.parse(atob(access.split('.')[1]));
    const isExpired = payload.exp < Date.now() / 1000;

    if (!isExpired) {
      // Token still valid — use directly, no network call (per D-07)
      set({
        status: 'authenticated',
        accessToken: access,
        refreshToken: refresh,
        userId: payload.sub,
        role: payload.role,
      });
      return;
    }

    // Token expired — attempt silent refresh (per D-07)
    try {
      const tokens = await authService.refreshTokens(refresh);
      await SecureStore.setItemAsync('accessToken', tokens.accessToken);
      await SecureStore.setItemAsync('refreshToken', tokens.refreshToken);
      const newPayload = JSON.parse(atob(tokens.accessToken.split('.')[1]));
      set({
        status: 'authenticated',
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        userId: newPayload.sub,
        role: newPayload.role,
      });
    } catch {
      // Refresh failed — clear everything and route to login (per D-08)
      await SecureStore.deleteItemAsync('accessToken');
      await SecureStore.deleteItemAsync('refreshToken');
      set({
        status: 'unauthenticated',
        accessToken: null,
        refreshToken: null,
        userId: null,
        role: null,
      });
    }
  },

  setTokens: async (access, refresh) => {
    await SecureStore.setItemAsync('accessToken', access);
    await SecureStore.setItemAsync('refreshToken', refresh);
    const payload = JSON.parse(atob(access.split('.')[1]));
    set({
      status: 'authenticated',
      accessToken: access,
      refreshToken: refresh,
      userId: payload.sub,
      role: payload.role,
    });
  },

  updateAccessToken: async (access) => {
    await SecureStore.setItemAsync('accessToken', access);
    set({ accessToken: access });
  },

  clearTokens: async () => {
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    set({
      status: 'unauthenticated',
      accessToken: null,
      refreshToken: null,
      userId: null,
      role: null,
    });
  },
});
