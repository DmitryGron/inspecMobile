import { apiClient } from '@/lib/api';
import type { InspectionObject } from '@/types/api';

export const objectsService = {
  async list(limit = 20, offset = 0): Promise<InspectionObject[]> {
    const res = await apiClient.get('/objects', { params: { limit, offset } });
    return res.data;
  },
  async getById(id: number): Promise<InspectionObject> {
    const res = await apiClient.get(`/objects/${id}`);
    return res.data;
  },
};
