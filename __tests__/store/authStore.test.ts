import * as SecureStore from 'expo-secure-store';

import { useAuthStore } from '../../store/auth/authStore';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

// atob polyfill for Node test env
global.atob = (str: string) => Buffer.from(str, 'base64').toString('binary');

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
