import { apiClient } from '@/lib/api';
import type { PenaltyConfig } from '@/types/api';

export const penaltyConfigService = {
  async list(): Promise<PenaltyConfig[]> {
    const res = await apiClient.get('/penalty-config');
    return res.data;
  },
  async update(itemType: string, data: { weight?: number; isActive?: boolean }): Promise<PenaltyConfig> {
    const res = await apiClient.patch(`/penalty-config/${itemType}`, data);
    return res.data;
  },
  async create(itemType: string, weight: number): Promise<PenaltyConfig> {
    const res = await apiClient.post('/penalty-config', { itemType, weight });
    return res.data;
  },
  async remove(itemType: string): Promise<void> {
    await apiClient.delete(`/penalty-config/${itemType}`);
  },
};
