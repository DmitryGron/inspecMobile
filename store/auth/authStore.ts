import { create } from 'zustand';
import { createAuthSlice, AuthState, AuthActions } from './authSlice';

export const useAuthStore = create<AuthState & AuthActions>()(
  (set, get, api) => createAuthSlice(set, get, api)
);
// No persist middleware — tokens live in expo-secure-store, not AsyncStorage
