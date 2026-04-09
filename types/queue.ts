// Queue mutation types for offline queue

export type MutationType =
  | 'CREATE_INSPECTION'
  | 'UPDATE_CHECKLIST_ITEM'
  | 'UPLOAD_PHOTO'
  | 'CLOSE_INSPECTION'
  | 'REOPEN_INSPECTION';

export interface QueuedMutation {
  id: string; // uuid — for deduplication
  type: MutationType;
  payload: unknown; // typed per mutation type below
  localRef?: string; // for CREATE_INSPECTION: local temp id to remap to server id
  status: 'pending' | 'processing' | 'failed';
  failureReason?: string;
  enqueuedAt: string; // ISO timestamp
  attempts: number;
}

export type CreateInspectionPayload = {
  objectId: number;
  scheduledDate: string; // ISO
  localRef: string; // UUID generated client-side, used to link follow-up mutations
};

export type UpdateChecklistItemPayload = {
  inspectionId: number | null; // null until CREATE_INSPECTION synced; use localRef instead
  localInspectionRef: string | null;
  itemId: number;
  rating: 'bad' | 'good' | 'cant_evaluate';
  comment?: string;
};

export type UploadPhotoPayload = {
  inspectionId: number | null;
  localInspectionRef: string | null;
  itemId: number;
  localFileUri: string; // file:// URI from camera, stored until sync
};

export type CloseInspectionPayload = {
  inspectionId: number;
};

export type ReopenInspectionPayload = {
  inspectionId: number;
};
