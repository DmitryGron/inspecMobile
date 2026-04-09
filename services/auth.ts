import axios from 'axios';

import { apiClient } from '@/lib/api';
import { AuthTokens } from '@/types/api';

export const authService = {
  /**
   * Authenticate user with email and password.
   * Returns tokens on success; throws on 401 (invalid credentials) or network error.
   * The caller is responsible for storing tokens via setTokens().
   */
  login(email: string, password: string): Promise<AuthTokens> {
    return apiClient
      .post<AuthTokens>('/auth/login', { email, password })
      .then((response) => response.data);
  },

  /**
   * Refresh access token using the refresh token.
   * Uses raw axios (NOT apiClient) to avoid triggering the 401 interceptor retry loop.
   */
  refreshTokens(refreshToken: string): Promise<AuthTokens> {
    return axios
      .post<AuthTokens>(`${process.env.EXPO_PUBLIC_API_URL}/auth/refresh`, { refreshToken })
      .then((response) => response.data);
  },

  /**
   * Invalidate the refresh token on the backend.
   * Fire-and-forget — caller should catch and ignore errors (per D-10).
   */
  logout(refreshToken: string): Promise<void> {
    return apiClient
      .post('/auth/logout', { refreshToken })
      .then(() => undefined);
  },
};
