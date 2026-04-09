import { apiClient } from '@/lib/api';
import { objectsService } from '@/services/objects.service';

jest.mock('@/lib/api', () => ({
  apiClient: {
    get: jest.fn(),
  },
}));

const mockGet = apiClient.get as jest.Mock;

describe('objectsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('list()', () => {
    it('calls apiClient.get with default limit and offset', async () => {
      const mockData = { data: [], total: 0 };
      mockGet.mockResolvedValue({ data: mockData });

      const result = await objectsService.list();

      expect(mockGet).toHaveBeenCalledWith('/objects', { params: { limit: 20, offset: 0 } });
      expect(result).toEqual(mockData);
    });

    it('calls apiClient.get with custom limit and offset', async () => {
      const mockData = { data: [], total: 0 };
      mockGet.mockResolvedValue({ data: mockData });

      await objectsService.list(50, 20);

      expect(mockGet).toHaveBeenCalledWith('/objects', { params: { limit: 50, offset: 20 } });
    });
  });

  describe('getById()', () => {
    it('calls apiClient.get with correct object id', async () => {
      const mockObject = { id: 1, name: 'Test Restaurant', address: '123 Main St', type: 'restaurant', isActive: true, createdAt: '', updatedAt: '' };
      mockGet.mockResolvedValue({ data: mockObject });

      const result = await objectsService.getById(1);

      expect(mockGet).toHaveBeenCalledWith('/objects/1');
      expect(result).toEqual(mockObject);
    });
  });
});
