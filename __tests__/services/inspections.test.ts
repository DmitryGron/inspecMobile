import { apiClient } from '@/lib/api';
import { inspectionsService } from '@/services/inspections.service';

jest.mock('@/lib/api', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

const mockGet = apiClient.get as jest.Mock;
const mockPost = apiClient.post as jest.Mock;
const mockPatch = apiClient.patch as jest.Mock;

describe('inspectionsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create()', () => {
    it('calls apiClient.post with correct endpoint and body', async () => {
      const body = { objectId: 1, scheduledDate: '2026-04-09T00:00:00.000Z' };
      const mockInspection = { id: 1, objectId: 1, createdBy: 2, scheduledDate: '2026-04-09T00:00:00.000Z', status: 'scheduled', closedAt: null, penaltyScore: null, reopenedBy: null, reopenedAt: null, createdAt: '', updatedAt: '' };
      mockPost.mockResolvedValue({ data: mockInspection });

      const result = await inspectionsService.create(body);

      expect(mockPost).toHaveBeenCalledWith('/inspections', body);
      expect(result).toEqual(mockInspection);
    });
  });

  describe('list()', () => {
    it('calls apiClient.get with default limit and offset', async () => {
      const mockData = { data: [], total: 0 };
      mockGet.mockResolvedValue({ data: mockData });

      const result = await inspectionsService.list();

      expect(mockGet).toHaveBeenCalledWith('/inspections', { params: { limit: 20, offset: 0 } });
      expect(result).toEqual(mockData);
    });
  });

  describe('getById()', () => {
    it('calls apiClient.get with correct inspection id', async () => {
      const mockDetail = { id: 1, objectId: 1, createdBy: 2, scheduledDate: '', status: 'scheduled', closedAt: null, penaltyScore: null, reopenedBy: null, reopenedAt: null, createdAt: '', updatedAt: '', checklistItems: [] };
      mockGet.mockResolvedValue({ data: mockDetail });

      const result = await inspectionsService.getById(1);

      expect(mockGet).toHaveBeenCalledWith('/inspections/1');
      expect(result).toEqual(mockDetail);
    });
  });

  describe('updateChecklistItem()', () => {
    it('calls apiClient.patch with correct endpoint and body', async () => {
      const mockItem = { id: 2, inspectionId: 1, itemType: 'personal_hygiene', rating: 'good', comment: null, snapshottedWeight: null, updatedAt: '' };
      mockPatch.mockResolvedValue({ data: mockItem });

      const result = await inspectionsService.updateChecklistItem(1, 2, { rating: 'good' });

      expect(mockPatch).toHaveBeenCalledWith('/inspections/1/checklist/2', { rating: 'good' });
      expect(result).toEqual(mockItem);
    });
  });

  describe('close()', () => {
    it('calls apiClient.post with correct close endpoint', async () => {
      const mockInspection = { id: 1, objectId: 1, createdBy: 2, scheduledDate: '', status: 'closed', closedAt: '2026-04-09T00:00:00.000Z', penaltyScore: null, reopenedBy: null, reopenedAt: null, createdAt: '', updatedAt: '' };
      mockPost.mockResolvedValue({ data: mockInspection });

      const result = await inspectionsService.close(1);

      expect(mockPost).toHaveBeenCalledWith('/inspections/1/close');
      expect(result).toEqual(mockInspection);
    });
  });

  describe('reopen()', () => {
    it('calls apiClient.post with correct reopen endpoint', async () => {
      const mockInspection = { id: 1, objectId: 1, createdBy: 2, scheduledDate: '', status: 'scheduled', closedAt: null, penaltyScore: null, reopenedBy: null, reopenedAt: null, createdAt: '', updatedAt: '' };
      mockPost.mockResolvedValue({ data: mockInspection });

      const result = await inspectionsService.reopen(1);

      expect(mockPost).toHaveBeenCalledWith('/inspections/1/reopen');
      expect(result).toEqual(mockInspection);
    });
  });

  describe('start()', () => {
    it('calls apiClient.post with correct start endpoint', async () => {
      const baseFixture = { id: 1, objectId: 1, createdBy: 2, scheduledDate: '', closedAt: null, penaltyScore: null, reopenedBy: null, reopenedAt: null, createdAt: '', updatedAt: '' };
      const mockInspection = { ...baseFixture, status: 'in_progress' };
      mockPost.mockResolvedValue({ data: mockInspection });

      const result = await inspectionsService.start(1);

      expect(mockPost).toHaveBeenCalledWith('/inspections/1/start');
      expect(result).toEqual(mockInspection);
    });
  });

  describe('pause()', () => {
    it('calls apiClient.post with correct pause endpoint', async () => {
      const baseFixture = { id: 1, objectId: 1, createdBy: 2, scheduledDate: '', closedAt: null, penaltyScore: null, reopenedBy: null, reopenedAt: null, createdAt: '', updatedAt: '' };
      const mockInspection = { ...baseFixture, status: 'paused' };
      mockPost.mockResolvedValue({ data: mockInspection });

      const result = await inspectionsService.pause(1);

      expect(mockPost).toHaveBeenCalledWith('/inspections/1/pause');
      expect(result).toEqual(mockInspection);
    });
  });

  describe('resume()', () => {
    it('calls apiClient.post with correct resume endpoint', async () => {
      const baseFixture = { id: 1, objectId: 1, createdBy: 2, scheduledDate: '', closedAt: null, penaltyScore: null, reopenedBy: null, reopenedAt: null, createdAt: '', updatedAt: '' };
      const mockInspection = { ...baseFixture, status: 'in_progress' };
      mockPost.mockResolvedValue({ data: mockInspection });

      const result = await inspectionsService.resume(1);

      expect(mockPost).toHaveBeenCalledWith('/inspections/1/resume');
      expect(result).toEqual(mockInspection);
    });
  });
});
