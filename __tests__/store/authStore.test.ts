import * as SecureStore from 'expo-secure-store';

import { useAuthStore } from '../../store/auth/authStore';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/services/auth', () => ({
  authService: {
    refreshTokens: jest.fn(),
  },
}));

import { authService } from '@/services/auth';

// atob polyfill for Node test env
global.atob = (str: string) => Buffer.from(str, 'base64').toString('binary');
global.btoa = (str: string) => Buffer.from(str, 'binary').toString('base64');

function makeToken(payload: { sub: number; role: string; exp: number }): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.placeholder`;
}

const MOCK_ACCESS_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjQyLCJyb2xlIjoidXNlciIsImV4cCI6OTk5OTk5OTk5OX0.placeholder';
const MOCK_REFRESH_TOKEN = 'mock-refresh-token';

describe('useAuthStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      status: 'loading',
      accessToken: null,
      refreshToken: null,
      userId: null,
      role: null,
    });
  });

  it('has correct initial state', () => {
    const state = useAuthStore.getState();
    expect(state.status).toBe('loading');
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.userId).toBeNull();
    expect(state.role).toBeNull();
  });

  it('initialize() with no SecureStore entries → unauthenticated', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    await useAuthStore.getState().initialize();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it('initialize() with valid tokens → authenticated, parses JWT payload', async () => {
    (SecureStore.getItemAsync as jest.Mock)
      .mockResolvedValueOnce(MOCK_ACCESS_TOKEN)
      .mockResolvedValueOnce(MOCK_REFRESH_TOKEN);
    await useAuthStore.getState().initialize();
    const state = useAuthStore.getState();
    expect(state.status).toBe('authenticated');
    expect(state.accessToken).toBe(MOCK_ACCESS_TOKEN);
    expect(state.refreshToken).toBe(MOCK_REFRESH_TOKEN);
    expect(state.userId).toBe(42);
    expect(state.role).toBe('user');
  });

  it('setTokens() writes to SecureStore and updates state', async () => {
    await useAuthStore.getState().setTokens(MOCK_ACCESS_TOKEN, MOCK_REFRESH_TOKEN);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('accessToken', MOCK_ACCESS_TOKEN);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('refreshToken', MOCK_REFRESH_TOKEN);
    const state = useAuthStore.getState();
    expect(state.status).toBe('authenticated');
    expect(state.userId).toBe(42);
    expect(state.role).toBe('user');
  });

  it('clearTokens() deletes SecureStore entries and resets state', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: MOCK_ACCESS_TOKEN,
      refreshToken: MOCK_REFRESH_TOKEN,
      userId: 42,
      role: 'user',
    });
    await useAuthStore.getState().clearTokens();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('accessToken');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('refreshToken');
    const state = useAuthStore.getState();
    expect(state.status).toBe('unauthenticated');
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(state.role).toBeNull();
  });

  it('updateAccessToken() updates only accessToken in SecureStore and state', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: MOCK_ACCESS_TOKEN,
      refreshToken: MOCK_REFRESH_TOKEN,
      userId: 42,
      role: 'user',
    });
    const NEW_TOKEN = 'new.access.token';
    await useAuthStore.getState().updateAccessToken(NEW_TOKEN);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('accessToken', NEW_TOKEN);
    expect(SecureStore.setItemAsync).not.toHaveBeenCalledWith('refreshToken', expect.anything());
    expect(useAuthStore.getState().accessToken).toBe(NEW_TOKEN);
    expect(useAuthStore.getState().refreshToken).toBe(MOCK_REFRESH_TOKEN);
  });
});

describe('initialize() with expiry check', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      status: 'loading',
      accessToken: null,
      refreshToken: null,
      userId: null,
      role: null,
    });
  });

  it('initialize() with non-expired token sets authenticated without refresh call', async () => {
    const futureToken = makeToken({
      sub: 42,
      role: 'user',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    (SecureStore.getItemAsync as jest.Mock)
      .mockResolvedValueOnce(futureToken)
      .mockResolvedValueOnce('mock-refresh-token');

    await useAuthStore.getState().initialize();

    expect(authService.refreshTokens).not.toHaveBeenCalled();
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(useAuthStore.getState().userId).toBe(42);
    expect(useAuthStore.getState().role).toBe('user');
  });

  it('initialize() with expired token calls refreshTokens and sets new tokens', async () => {
    const expiredToken = makeToken({
      sub: 42,
      role: 'user',
      exp: Math.floor(Date.now() / 1000) - 60,
    });
    const newToken = makeToken({
      sub: 42,
      role: 'user',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    (SecureStore.getItemAsync as jest.Mock)
      .mockResolvedValueOnce(expiredToken)
      .mockResolvedValueOnce('old-refresh-token');

    (authService.refreshTokens as jest.Mock).mockResolvedValue({
      accessToken: newToken,
      refreshToken: 'new-refresh-token',
    });

    await useAuthStore.getState().initialize();

    expect(authService.refreshTokens).toHaveBeenCalledWith('old-refresh-token');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('accessToken', newToken);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('refreshToken', 'new-refresh-token');
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(useAuthStore.getState().accessToken).toBe(newToken);
  });

  it('initialize() with expired token and failed refresh clears tokens', async () => {
    const expiredToken = makeToken({
      sub: 42,
      role: 'user',
      exp: Math.floor(Date.now() / 1000) - 60,
    });

    (SecureStore.getItemAsync as jest.Mock)
      .mockResolvedValueOnce(expiredToken)
      .mockResolvedValueOnce('old-refresh-token');

    (authService.refreshTokens as jest.Mock).mockRejectedValue(new Error('Refresh failed'));

    await useAuthStore.getState().initialize();

    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('accessToken');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('refreshToken');
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});
