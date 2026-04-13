import { useEffect, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import axios from 'axios';

import { useQueueStore } from '@/store';
import { inspectionsService } from '@/services/inspections.service';
import { photosService } from '@/services/photos.service';
import type {
  CreateInspectionPayload,
  UpdateChecklistItemPayload,
  UploadPhotoPayload,
  CloseInspectionPayload,
  ReopenInspectionPayload,
  StartInspectionPayload,
  PauseInspectionPayload,
  ResumeInspectionPayload,
} from '@/types/queue';

export function useQueueDrain() {
  const isDrainingRef = useRef(false);

  async function drain() {
    if (isDrainingRef.current) return;
    const pending = useQueueStore.getState().mutations.filter((m) => m.status === 'pending');
    if (pending.length === 0) return;

    isDrainingRef.current = true;
    useQueueStore.getState().setSyncing(true);

    // localRef -> real server id, resolved during this drain pass
    const refMap = new Map<string, number>();

    for (const mutation of pending) {
      useQueueStore.getState().markProcessing(mutation.id);

      try {
        switch (mutation.type) {
          case 'CREATE_INSPECTION': {
            const p = mutation.payload as CreateInspectionPayload;
            const inspection = await inspectionsService.create({
              objectId: p.objectId,
              scheduledDate: p.scheduledDate,
            });
            refMap.set(p.localRef, inspection.id);
            break;
          }

          case 'UPDATE_CHECKLIST_ITEM': {
            const p = mutation.payload as UpdateChecklistItemPayload;
            const inspectionId = p.localInspectionRef
              ? (refMap.get(p.localInspectionRef) ?? null)
              : p.inspectionId;
            if (!inspectionId) {
              useQueueStore.getState().markFailed(mutation.id, 'Parent inspection not resolved');
              continue;
            }
            await inspectionsService.updateChecklistItem(inspectionId, p.itemId, {
              ...(p.rating !== undefined && { rating: p.rating }),
              ...(p.comment !== undefined && { comment: p.comment }),
            });
            break;
          }

          case 'UPLOAD_PHOTO': {
            const p = mutation.payload as UploadPhotoPayload;
            const inspectionId = p.localInspectionRef
              ? (refMap.get(p.localInspectionRef) ?? null)
              : p.inspectionId;
            if (!inspectionId) {
              useQueueStore.getState().markFailed(mutation.id, 'Parent inspection not resolved');
              continue;
            }
            await photosService.upload(inspectionId, p.itemId, p.localFileUri);
            break;
          }

          case 'CLOSE_INSPECTION': {
            const p = mutation.payload as CloseInspectionPayload;
            await inspectionsService.close(p.inspectionId);
            break;
          }

          case 'REOPEN_INSPECTION': {
            const p = mutation.payload as ReopenInspectionPayload;
            await inspectionsService.reopen(p.inspectionId);
            break;
          }

          case 'START_INSPECTION': {
            const p = mutation.payload as StartInspectionPayload;
            await inspectionsService.start(p.inspectionId);
            break;
          }

          case 'PAUSE_INSPECTION': {
            const p = mutation.payload as PauseInspectionPayload;
            await inspectionsService.pause(p.inspectionId);
            break;
          }

          case 'RESUME_INSPECTION': {
            const p = mutation.payload as ResumeInspectionPayload;
            await inspectionsService.resume(p.inspectionId);
            break;
          }
        }

        useQueueStore.getState().markDone(mutation.id);
      } catch (err) {
        const is409 = axios.isAxiosError(err) && err.response?.status === 409;
        const reason = axios.isAxiosError(err) && err.response
          ? `${err.response.status}: ${(err.response.data as { message?: string })?.message ?? 'Server error'}`
          : 'Network error';
        useQueueStore.getState().markFailed(mutation.id, reason);
        // Stop on 409 — dependent mutations need manual resolution
        if (is409) break;
      }
    }

    useQueueStore.getState().setSyncing(false);
    isDrainingRef.current = false;
  }

  useEffect(() => {
    // Reset mutations stuck in 'processing' from a crashed session
    useQueueStore.getState().resetStale();

    // Try drain on mount
    NetInfo.fetch().then((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        drain();
      }
    });

    // Drain when connectivity is restored
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        drain();
      }
    });

    return unsubscribe;
  }, []);
}
