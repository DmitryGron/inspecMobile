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

export type ObjectType =
  | 'restaurant'
  | 'catering'
  | 'cafe'
  | 'bistro'
  | 'bakery'
  | 'pizzeria'
  | 'grill'
  | 'seafood'
  | 'lounge'
  | 'bar'
  | 'pub'
  | 'food-court';

export interface InspectionObject {
  id: number;
  name: string;
  address: string;
  type: ObjectType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InspectionStatus = 'scheduled' | 'in_progress' | 'paused' | 'closed';

export type ChecklistItemType = 'personal_hygiene' | 'product_expiration' | 'portion_standard';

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

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface ApiError {
  code: string;
  message: string;
}
