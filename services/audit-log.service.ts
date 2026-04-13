import { apiClient } from '@/lib/api';
import type { AuditLogEntry, PaginatedResponse } from '@/types/api';

export const auditLogService = {
  async list(
    limit = 50,
    offset = 0,
    filters?: { actorId?: number; entityType?: string; action?: string },
  ): Promise<PaginatedResponse<AuditLogEntry>> {
    const res = await apiClient.get('/audit-log', { params: { limit, offset, ...filters } });
    return res.data;
  },
};
