import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth/authStore';

interface RetryConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

export const apiClient = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 15_000,
});

apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshPromise: Promise<void> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig;
    const { refreshToken, clearTokens, setTokens } = useAuthStore.getState();
    const is401 = error.response?.status === 401;
    const alreadyRetried = config._retried === true;

    if (!is401 || alreadyRetried || !refreshToken) {
      if (is401 && !refreshToken) {
        await clearTokens();
      }
      return Promise.reject(error);
    }

    config._retried = true;

    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const res = await axios.post(
            `${process.env.EXPO_PUBLIC_API_URL}/auth/refresh`,
            { refreshToken }
          );
          const { accessToken: newAccess, refreshToken: newRefresh } = res.data;
          await setTokens(newAccess, newRefresh);
        } catch {
          await clearTokens();
          throw error;
        } finally {
          refreshPromise = null;
        }
      })();
    }

    try {
      await refreshPromise;
    } catch {
      return Promise.reject(error);
    }

    const { accessToken: freshToken } = useAuthStore.getState();
    config.headers.Authorization = `Bearer ${freshToken}`;
    return apiClient(config);
  }
);
