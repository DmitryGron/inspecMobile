import { apiClient } from '@/lib/api';
import type { ObjectTypeDef } from '@/types/api';

export const objectTypesService = {
  async list(): Promise<ObjectTypeDef[]> {
    const res = await apiClient.get('/object-types');
    return res.data;
  },

  async create(body: { name: string }): Promise<ObjectTypeDef> {
    const res = await apiClient.post('/object-types', body);
    return res.data;
  },

  async update(id: number, body: { name?: string; isActive?: boolean }): Promise<ObjectTypeDef> {
    const res = await apiClient.patch(`/object-types/${id}`, body);
    return res.data;
  },
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/object-types/${id}`);
  },
};
