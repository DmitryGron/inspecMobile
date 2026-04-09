import { View, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';

import { useAuthStore } from '@/store/auth/authStore';

export default function NotFoundScreen() {
  const { status, role } = useAuthStore();

  const handleGoBack = () => {
    if (status !== 'authenticated') {
      router.replace('/(auth)/login');
      return;
    }
    if (role === 'admin') {
      router.replace('/(admin)/inspections');
    } else {
      router.replace('/(inspector)/objects');
    }
  };

  return (
    <View className="flex-1 bg-white items-center justify-center px-6">
      <Text className="text-6xl mb-4">404</Text>
      <Text className="text-xl font-bold text-slate-800 mb-2">Page Not Found</Text>
      <Text className="text-base text-slate-500 text-center mb-8">
        The page you&apos;re looking for doesn&apos;t exist or you don&apos;t have access.
      </Text>
      <TouchableOpacity
        className="bg-blue-600 rounded-lg px-6 py-3"
        onPress={handleGoBack}
      >
        <Text className="text-white text-base font-semibold">Go Home</Text>
      </TouchableOpacity>
    </View>
  );
}
