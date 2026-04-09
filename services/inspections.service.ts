import { apiClient } from '@/lib/api';
import type { Inspection, InspectionDetail, ChecklistItem, PaginatedResponse } from '@/types/api';

export const inspectionsService = {
  async create(body: { objectId: number; scheduledDate: string }): Promise<Inspection> {
    const res = await apiClient.post('/inspections', body);
    return res.data;
  },
  async list(limit = 20, offset = 0): Promise<PaginatedResponse<Inspection>> {
    const res = await apiClient.get('/inspections', { params: { limit, offset } });
    return res.data;
  },
  async getById(id: number): Promise<InspectionDetail> {
    const res = await apiClient.get(`/inspections/${id}`);
    return res.data;
  },
  async updateChecklistItem(
    inspectionId: number,
    itemId: number,
    body: { rating?: string; comment?: string | null },
  ): Promise<ChecklistItem> {
    const res = await apiClient.patch(`/inspections/${inspectionId}/checklist/${itemId}`, body);
    return res.data;
  },
  async close(id: number): Promise<Inspection> {
    const res = await apiClient.post(`/inspections/${id}/close`);
    return res.data;
  },
  async reopen(id: number): Promise<Inspection> {
    const res = await apiClient.post(`/inspections/${id}/reopen`);
    return res.data;
  },
};
