import * as SecureStore from 'expo-secure-store';
import { StateCreator } from 'zustand';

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
    // Decode role from JWT payload (no verification needed client-side — server verifies)
    const payload = JSON.parse(atob(access.split('.')[1]));
    set({
      status: 'authenticated',
      accessToken: access,
      refreshToken: refresh,
      userId: payload.sub,
      role: payload.role,
    });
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
