import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import { apiClient } from '../../lib/api';
import { useAuthStore } from '../../store/auth/authStore';

// Mock SecureStore (required by authStore import chain)
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

// Mock AsyncStorage (required by queueStore import chain via store/index.ts)
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// atob polyfill for Node test env
global.atob = (str: string) => Buffer.from(str, 'base64').toString('binary');

const MOCK_ACCESS_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjQyLCJyb2xlIjoidXNlciIsImV4cCI6OTk5OTk5OTk5OX0.placeholder';
const MOCK_REFRESH_TOKEN = 'mock-refresh-token';
const NEW_ACCESS_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjQyLCJyb2xlIjoidXNlciIsImV4cCI6OTk5OTk5OTk5OX0.new-sig';

const mock = new MockAdapter(apiClient);

describe('apiClient', () => {
  beforeEach(() => {
    mock.reset();
    jest.clearAllMocks();
    useAuthStore.setState({
      status: 'unauthenticated',
      accessToken: null,
      refreshToken: null,
      userId: null,
      role: null,
    });
  });

  it('has baseURL from EXPO_PUBLIC_API_URL', () => {
    expect(apiClient.defaults.baseURL).toBe(process.env.EXPO_PUBLIC_API_URL);
  });

  it('request interceptor adds Authorization header when accessToken is set', async () => {
    useAuthStore.setState({ accessToken: 'mock-token' } as any);
    mock.onGet('/test').reply(200, { ok: true });

    const response = await apiClient.get('/test');
    expect(response.config.headers.Authorization).toBe('Bearer mock-token');
  });

  it('request interceptor does NOT add Authorization header when no accessToken', async () => {
    useAuthStore.setState({ accessToken: null } as any);
    mock.onGet('/test').reply(200, { ok: true });

    const response = await apiClient.get('/test');
    expect(response.config.headers.Authorization).toBeUndefined();
  });

  it('response interceptor retries after 401 with refresh token', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: MOCK_ACCESS_TOKEN,
      refreshToken: MOCK_REFRESH_TOKEN,
      userId: 42,
      role: 'user',
    });

    // First call: 401; retry call: 200
    mock.onGet('/protected').replyOnce(401).onGet('/protected').reply(200, { data: 'secret' });

    // Mock the global axios refresh call
    const globalAxiosMock = new MockAdapter(axios);
    globalAxiosMock
      .onPost(`${process.env.EXPO_PUBLIC_API_URL}/auth/refresh`)
      .reply(200, { accessToken: NEW_ACCESS_TOKEN, refreshToken: 'new-refresh' });

    const response = await apiClient.get('/protected');
    expect(response.data).toEqual({ data: 'secret' });
    globalAxiosMock.restore();
  });

  it('response interceptor calls clearTokens and rejects when no refreshToken', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: MOCK_ACCESS_TOKEN,
      refreshToken: null,
      userId: 42,
      role: 'user',
    });

    mock.onGet('/protected').reply(401);

    await expect(apiClient.get('/protected')).rejects.toThrow();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
  });
});
