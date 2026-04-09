import { apiClient } from '@/lib/api';
import { photosService } from '@/services/photos.service';

jest.mock('@/lib/api', () => ({
  apiClient: {
    post: jest.fn(),
  },
}));

const mockPost = apiClient.post as jest.Mock;

const mockAppend = jest.fn();
global.FormData = jest.fn().mockImplementation(() => ({
  append: mockAppend,
})) as unknown as typeof FormData;

describe('photosService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAppend.mockClear();
  });

  describe('upload()', () => {
    it('calls apiClient.post with multipart/form-data header', async () => {
      const mockResponse = { photos: [{ id: 1, url: 'https://example.com/photo.jpg', uploadedAt: '' }] };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await photosService.upload(1, 2, 'file:///tmp/photo.jpg');

      expect(mockPost).toHaveBeenCalledWith(
        '/inspections/1/checklist/2/photos',
        expect.any(Object),
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      expect(result).toEqual(mockResponse);
    });

    it('calls FormData.append with field name photos and photo data', async () => {
      const mockResponse = { photos: [] };
      mockPost.mockResolvedValue({ data: mockResponse });

      await photosService.upload(1, 2, 'file:///tmp/photo.jpg');

      expect(mockAppend).toHaveBeenCalledWith(
        'photos',
        expect.objectContaining({ uri: 'file:///tmp/photo.jpg', type: 'image/jpeg' }),
      );
    });
  });
});
