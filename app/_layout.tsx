import './global.css';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useQueueDrain } from '@/hooks/useQueueDrain';
import { useAuthStore } from '@/store/auth/authStore';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { status, role, initialize } = useAuthStore();
  useQueueDrain();

  useEffect(() => {
    initialize().then(() => SplashScreen.hideAsync());
  }, []);

  useEffect(() => {
    if (status === 'loading') return;

    if (status === 'unauthenticated') {
      router.replace('/(auth)/login');
      return;
    }

    if (role === 'admin') {
      router.replace('/(admin)/inspections');
    } else {
      router.replace('/(inspector)/objects');
    }
  }, [status, role]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(inspector)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="inspection/[id]" options={{ headerShown: true, title: 'Inspection' }} />
        <Stack.Screen name="+not-found" />
      </Stack>
    </GestureHandlerRootView>
  );
}
