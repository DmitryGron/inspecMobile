// Typed route constants for all screen paths

export const ROUTES = {
  auth: {
    login: '/(auth)/login' as const,
  },
  inspector: {
    objects: '/(inspector)/objects' as const,
    inspections: '/(inspector)/inspections' as const,
    profile: '/(inspector)/profile' as const,
  },
  admin: {
    inspections: '/(admin)/inspections' as const,
    objects: '/(admin)/objects' as const,
    users: '/(admin)/users' as const,
    profile: '/(admin)/profile' as const,
  },
} as const;

export type AppRoute =
  (typeof ROUTES)[keyof typeof ROUTES][keyof (typeof ROUTES)[keyof typeof ROUTES]];
