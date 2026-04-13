import { apiClient } from '@/lib/api';
import type { User, UserRole } from '@/types/api';

export const usersService = {
  async list(limit = 20, offset = 0): Promise<User[]> {
    const res = await apiClient.get('/users', { params: { limit, offset } });
    return res.data;
  },
  async create(body: { email: string; password: string; role?: UserRole }): Promise<User> {
    const res = await apiClient.post('/users', body);
    return res.data;
  },
  async update(id: number, body: { isActive?: boolean; role?: UserRole }): Promise<User> {
    const res = await apiClient.patch(`/users/${id}`, body);
    return res.data;
  },
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  },
  async getProfile(): Promise<User> {
    const res = await apiClient.get('/users/me');
    return res.data;
  },
};
