import './global.css';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useQueueDrain } from '@/hooks/useQueueDrain';
import { TranslationProvider } from '@/i18n/TranslationProvider';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { useAuthStore } from '@/store/auth/authStore';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { initialize, status, role } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();
  useQueueDrain();

  useEffect(() => {
    initialize().then(() => SplashScreen.hideAsync());
  }, []);

  useEffect(() => {
    if (status === 'loading') return;

    const inAuthGroup = segments[0] === '(auth)';

    if (status === 'unauthenticated' && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (status === 'authenticated' && inAuthGroup) {
      router.replace(role === 'admin' ? '/(admin)/inspections' : '/(inspector)/objects');
    }
  }, [status, role]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <TranslationProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(inspector)" />
            <Stack.Screen name="(admin)" />
            <Stack.Screen
              name="inspection/[id]"
              options={{ headerShown: true, title: 'Inspection' }}
            />
            <Stack.Screen name="+not-found" />
          </Stack>
        </TranslationProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
