import { Redirect } from 'expo-router';

import { useAuthStore } from '@/store/auth/authStore';

export default function RootIndex() {
  const { status, role } = useAuthStore();

  if (status === 'loading') return null;

  if (status === 'unauthenticated') {
    return <Redirect href="/(auth)/login" />;
  }

  if (role === 'admin') {
    return <Redirect href="/(admin)/inspections" />;
  }

  return <Redirect href="/(inspector)/objects" />;
}
