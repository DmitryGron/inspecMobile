import { apiClient } from '@/lib/api';
import type { Inspection, InspectionDetail, ChecklistItem } from '@/types/api';

export const inspectionsService = {
  async create(body: { objectId: number; scheduledDate: string }): Promise<Inspection> {
    const res = await apiClient.post('/inspections', body);
    return res.data;
  },
  async list(limit = 20, offset = 0): Promise<{ data: Inspection[]; total: number }> {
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
  async start(id: number): Promise<Inspection> {
    const res = await apiClient.post(`/inspections/${id}/start`);
    return res.data;
  },
  async pause(id: number): Promise<Inspection> {
    const res = await apiClient.post(`/inspections/${id}/pause`);
    return res.data;
  },
  async resume(id: number): Promise<Inspection> {
    const res = await apiClient.post(`/inspections/${id}/resume`);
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
  async start(id: number): Promise<Inspection> {
    const res = await apiClient.post(`/inspections/${id}/start`);
    return res.data;
  },
  async pause(id: number): Promise<Inspection> {
    const res = await apiClient.post(`/inspections/${id}/pause`);
    return res.data;
  },
  async resume(id: number): Promise<Inspection> {
    const res = await apiClient.post(`/inspections/${id}/resume`);
    return res.data;
  },
};
