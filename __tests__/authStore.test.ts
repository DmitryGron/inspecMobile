/**
 * Auth store tests — verifies SecureStore-backed auth state transitions
 */

// Mock expo-secure-store before any imports
const mockSecureStore: Record<string, string> = {};

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn((key: string) => Promise.resolve(mockSecureStore[key] ?? null)),
  setItemAsync: jest.fn((key: string, value: string) => {
    mockSecureStore[key] = value;
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((key: string) => {
    delete mockSecureStore[key];
    return Promise.resolve();
  }),
}));

// Mock atob (not available in Jest/Node environment)
global.atob = (str: string) => Buffer.from(str, 'base64').toString('binary');

import { useAuthStore } from '../store/auth/authStore';
import * as SecureStore from 'expo-secure-store';

// Helper to create a minimal JWT with given payload
function makeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64');
  return `${header}.${body}.signature`;
}

beforeEach(() => {
  // Clear the in-memory secure store mock
  Object.keys(mockSecureStore).forEach((k) => delete mockSecureStore[k]);
  // Reset zustand store to initial state
  useAuthStore.setState({
    status: 'loading',
    accessToken: null,
    refreshToken: null,
    userId: null,
    role: null,
  });
  jest.clearAllMocks();
});

describe('useAuthStore', () => {
  describe('initial state', () => {
    it('starts with status loading and null tokens', () => {
      const state = useAuthStore.getState();
      expect(state.status).toBe('loading');
      expect(state.accessToken).toBeNull();
      expect(state.refreshToken).toBeNull();
      expect(state.userId).toBeNull();
      expect(state.role).toBeNull();
    });
  });

  describe('initialize()', () => {
    it('sets status unauthenticated when no tokens in SecureStore', async () => {
      await useAuthStore.getState().initialize();
      const state = useAuthStore.getState();
      expect(state.status).toBe('unauthenticated');
      expect(state.accessToken).toBeNull();
      expect(state.refreshToken).toBeNull();
    });

    it('sets status authenticated and parses JWT payload when tokens present', async () => {
      const accessToken = makeJwt({ sub: 42, role: 'user' });
      const refreshToken = 'refresh-token-value';
      mockSecureStore['accessToken'] = accessToken;
      mockSecureStore['refreshToken'] = refreshToken;

      await useAuthStore.getState().initialize();

      const state = useAuthStore.getState();
      expect(state.status).toBe('authenticated');
      expect(state.accessToken).toBe(accessToken);
      expect(state.refreshToken).toBe(refreshToken);
      expect(state.userId).toBe(42);
      expect(state.role).toBe('user');
    });

    it('reads accessToken and refreshToken keys from SecureStore', async () => {
      await useAuthStore.getState().initialize();
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('accessToken');
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('refreshToken');
    });
  });

  describe('setTokens()', () => {
    it('writes both tokens to SecureStore', async () => {
      const accessToken = makeJwt({ sub: 1, role: 'admin' });
      const refreshToken = 'refresh-xyz';

      await useAuthStore.getState().setTokens(accessToken, refreshToken);

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('accessToken', accessToken);
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('refreshToken', refreshToken);
    });

    it('sets status authenticated and decodes JWT payload', async () => {
      const accessToken = makeJwt({ sub: 7, role: 'admin' });
      const refreshToken = 'refresh-abc';

      await useAuthStore.getState().setTokens(accessToken, refreshToken);

      const state = useAuthStore.getState();
      expect(state.status).toBe('authenticated');
      expect(state.accessToken).toBe(accessToken);
      expect(state.refreshToken).toBe(refreshToken);
      expect(state.userId).toBe(7);
      expect(state.role).toBe('admin');
    });
  });

  describe('clearTokens()', () => {
    it('deletes both SecureStore keys', async () => {
      const accessToken = makeJwt({ sub: 1, role: 'user' });
      mockSecureStore['accessToken'] = accessToken;
      mockSecureStore['refreshToken'] = 'refresh';

      await useAuthStore.getState().clearTokens();

      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('accessToken');
      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('refreshToken');
    });

    it('resets state to unauthenticated with null fields', async () => {
      useAuthStore.setState({
        status: 'authenticated',
        accessToken: 'some-token',
        refreshToken: 'some-refresh',
        userId: 5,
        role: 'user',
      });

      await useAuthStore.getState().clearTokens();

      const state = useAuthStore.getState();
      expect(state.status).toBe('unauthenticated');
      expect(state.accessToken).toBeNull();
      expect(state.refreshToken).toBeNull();
      expect(state.userId).toBeNull();
      expect(state.role).toBeNull();
    });
  });

  describe('updateAccessToken()', () => {
    it('writes only accessToken to SecureStore', async () => {
      const newAccess = makeJwt({ sub: 3, role: 'user' });

      await useAuthStore.getState().updateAccessToken(newAccess);

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('accessToken', newAccess);
      expect(SecureStore.setItemAsync).not.toHaveBeenCalledWith('refreshToken', expect.anything());
    });

    it('updates state.accessToken without changing status or refreshToken', async () => {
      useAuthStore.setState({
        status: 'authenticated',
        accessToken: 'old-access',
        refreshToken: 'kept-refresh',
        userId: 9,
        role: 'admin',
      });

      const newAccess = makeJwt({ sub: 9, role: 'admin' });
      await useAuthStore.getState().updateAccessToken(newAccess);

      const state = useAuthStore.getState();
      expect(state.accessToken).toBe(newAccess);
      expect(state.refreshToken).toBe('kept-refresh');
      expect(state.status).toBe('authenticated');
      expect(state.userId).toBe(9);
    });
  });
});
