import { apiClient } from '@/lib/api';
import type { InspectionObject, ObjectType } from '@/types/api';

export const objectsService = {
  async list(limit = 20, offset = 0): Promise<InspectionObject[]> {
    const res = await apiClient.get('/objects', { params: { limit, offset } });
    return res.data.data ?? res.data;
  },
  async getById(id: number): Promise<InspectionObject> {
    const res = await apiClient.get(`/objects/${id}`);
    return res.data;
  },
  async create(body: { name: string; address: string; type: ObjectType }): Promise<InspectionObject> {
    const res = await apiClient.post('/objects', body);
    return res.data;
  },
  async update(
    id: number,
    body: { name?: string; address?: string; type?: ObjectType; isActive?: boolean },
  ): Promise<InspectionObject> {
    const res = await apiClient.patch(`/objects/${id}`, body);
    return res.data;
  },
  async remove(id: number): Promise<void> {
    await apiClient.delete(`/objects/${id}`);
  },
};
