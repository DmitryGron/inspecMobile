import axios from 'axios';

import { apiClient } from '@/lib/api';
import { authService } from '@/services/auth';

jest.mock('@/lib/api', () => ({
  apiClient: {
    post: jest.fn(),
  },
}));

jest.mock('axios', () => ({
  post: jest.fn(),
}));

const mockApiClientPost = apiClient.post as jest.Mock;
const mockAxiosPost = axios.post as jest.Mock;

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login()', () => {
    it('calls apiClient.post with correct endpoint and credentials', async () => {
      const mockTokens = { accessToken: 'access-token', refreshToken: 'refresh-token' };
      mockApiClientPost.mockResolvedValue({ data: mockTokens });

      const result = await authService.login('user@example.com', 'password123');

      expect(mockApiClientPost).toHaveBeenCalledWith('/auth/login', {
        email: 'user@example.com',
        password: 'password123',
      });
      expect(result).toEqual(mockTokens);
    });

    it('propagates error on 401 invalid credentials', async () => {
      const error = { response: { status: 401 } };
      mockApiClientPost.mockRejectedValue(error);

      await expect(authService.login('bad@example.com', 'wrongpassword')).rejects.toEqual(error);
    });
  });

  describe('refreshTokens()', () => {
    it('calls raw axios.post with full URL and refresh token', async () => {
      const mockTokens = { accessToken: 'new-access', refreshToken: 'new-refresh' };
      mockAxiosPost.mockResolvedValue({ data: mockTokens });

      const result = await authService.refreshTokens('old-refresh-token');

      expect(mockAxiosPost).toHaveBeenCalledWith(
        `${process.env.EXPO_PUBLIC_API_URL}/auth/refresh`,
        { refreshToken: 'old-refresh-token' }
      );
      expect(result).toEqual(mockTokens);
    });

    it('does NOT use apiClient for refresh (avoids 401 interceptor loop)', async () => {
      const mockTokens = { accessToken: 'new-access', refreshToken: 'new-refresh' };
      mockAxiosPost.mockResolvedValue({ data: mockTokens });

      await authService.refreshTokens('refresh-token');

      expect(mockApiClientPost).not.toHaveBeenCalled();
    });
  });

  describe('logout()', () => {
    it('calls apiClient.post with correct endpoint and refresh token', async () => {
      mockApiClientPost.mockResolvedValue({ data: null });

      await authService.logout('my-refresh-token');

      expect(mockApiClientPost).toHaveBeenCalledWith('/auth/logout', {
        refreshToken: 'my-refresh-token',
      });
    });

    it('returns void on success', async () => {
      mockApiClientPost.mockResolvedValue({ data: null });

      const result = await authService.logout('refresh-token');

      expect(result).toBeUndefined();
    });
  });
});
