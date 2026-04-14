// Backend response shapes — aligned with inspecBE API contract

export type UserRole = 'admin' | 'user';

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Alias for compatibility
export type UserProfile = User;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

// ObjectType is now a plain string — values are managed via the /object-types API
export type ObjectType = string;

export interface ObjectTypeDef {
  id: number;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InspectionObject {
  id: number;
  name: string;
  address: string;
  type: ObjectType;
  isActive: boolean;
  evaluationScore: number | null;
  createdAt: string;
  updatedAt: string;
}

export type InspectionStatus = 'scheduled' | 'in_progress' | 'paused' | 'closed';

export type ChecklistItemType = string;

export type ChecklistRating = 'bad' | 'good' | 'cant_evaluate';

export interface Inspection {
  id: number;
  objectId: number;
  createdBy: number;
  scheduledDate: string;
  status: InspectionStatus;
  closedAt: string | null;
  penaltyScore: number | null;
  reopenedBy: number | null;
  reopenedAt: string | null;
  approvedAt: string | null;
  approvedBy: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface InspectionDetail extends Inspection {
  checklistItems: ChecklistItemWithPhotos[];
}

export interface ChecklistItem {
  id: number;
  inspectionId: number;
  itemType: ChecklistItemType;
  rating: ChecklistRating | null;
  comment: string | null;
  snapshottedWeight: number | null;
  updatedAt: string;
}

export interface ChecklistItemWithPhotos extends ChecklistItem {
  photos: Photo[];
}

export interface Photo {
  id: number;
  url: string;
  uploadedAt: string;
}

export interface PenaltyConfig {
  id: number;
  itemType: ChecklistItemType;
  weight: number;
  isActive: boolean;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface AuditLogEntry {
  id: number;
  actorId: number;
  actorEmail: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: number;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}
