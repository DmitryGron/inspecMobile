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

export type ObjectType = 'restaurant' | 'catering';

export interface InspectionObject {
  id: number;
  name: string;
  address: string;
  type: ObjectType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InspectionStatus = 'open' | 'closed';

export interface Inspection {
  id: number;
  objectId: number;
  object: InspectionObject;
  inspectorId: number;
  inspector: User;
  scheduledDate: string;
  status: InspectionStatus;
  penaltyScore: number | null;
  checklistItems: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export type ChecklistRating = 'bad' | 'good' | 'cant_evaluate';

export interface ChecklistItem {
  id: number;
  inspectionId: number;
  name: string;
  rating: ChecklistRating | null;
  comment: string | null;
  photos: ChecklistPhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistPhoto {
  id: number;
  checklistItemId: number;
  url: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
