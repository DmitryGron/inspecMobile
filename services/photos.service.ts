import { apiClient } from '@/lib/api';
import type { Photo } from '@/types/api';

export const photosService = {
  async upload(
    inspectionId: number,
    itemId: number,
    localUri: string,
  ): Promise<{ photos: Photo[] }> {
    const formData = new FormData();
    formData.append('photos', {
      uri: localUri,
      name: `photo_${Date.now()}.jpg`,
      type: 'image/jpeg',
    } as unknown as Blob);
    const res = await apiClient.post(
      `/inspections/${inspectionId}/checklist/${itemId}/photos`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return res.data;
  },
};
