import './global.css';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useQueueDrain } from '@/hooks/useQueueDrain';
import { TranslationProvider } from '@/i18n/TranslationProvider';
import { useAuthStore } from '@/store/auth/authStore';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { initialize } = useAuthStore();
  useQueueDrain();

  useEffect(() => {
    initialize().then(() => SplashScreen.hideAsync());
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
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
    </GestureHandlerRootView>
  );
}
