// API response shapes from inspecBE

export type UserRole = 'admin' | 'user';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export interface UserProfile {
  id: number;
  email: string;
  role: UserRole;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InspectionObject {
  id: number;
  name: string;
  address: string;
  type: 'restaurant' | 'catering';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: number;
  inspectionId: number;
  name: string;
  rating: 'bad' | 'good' | 'cant_evaluate' | null;
  comment: string | null;
  photos: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Inspection {
  id: number;
  objectId: number;
  object: InspectionObject;
  inspectorId: number;
  inspector: UserProfile;
  status: 'open' | 'closed';
  scheduledDate: string;
  checklistItems: ChecklistItem[];
  penaltyScore: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
