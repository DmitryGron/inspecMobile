// Offline queue mutation types — used in Phase 4

export type MutationType =
  | 'CREATE_INSPECTION'
  | 'UPDATE_CHECKLIST_ITEM'
  | 'UPLOAD_PHOTO'
  | 'CLOSE_INSPECTION'
  | 'REOPEN_INSPECTION'
  | 'START_INSPECTION'
  | 'PAUSE_INSPECTION'
  | 'RESUME_INSPECTION';

export interface QueuedMutation {
  id: string; // uuid — for deduplication and AsyncStorage key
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
  scheduledDate: string;
  localRef: string;
};

export type UpdateChecklistItemPayload = {
  inspectionId: number | null;
  localInspectionRef: string | null;
  itemId: number;
  rating?: 'bad' | 'good' | 'cant_evaluate';
  comment?: string | null;
};

export type UploadPhotoPayload = {
  inspectionId: number | null;
  localInspectionRef: string | null;
  itemId: number;
  localFileUri: string;
};

export type CloseInspectionPayload = {
  inspectionId: number;
};

export type ReopenInspectionPayload = {
  inspectionId: number;
};

export type StartInspectionPayload = {
  inspectionId: number;
};

export type PauseInspectionPayload = {
  inspectionId: number;
};

export type ResumeInspectionPayload = {
  inspectionId: number;
};
