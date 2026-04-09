import { View, Text, TouchableOpacity } from 'react-native';

import { authService } from '@/services/auth';
import { useAuthStore } from '@/store/auth/authStore';

export default function InspectorProfileScreen() {
  const { accessToken, refreshToken, clearTokens } = useAuthStore();

  // Decode email from JWT (backend includes email in payload)
  const email = accessToken ? JSON.parse(atob(accessToken.split('.')[1])).email : '';

  const handleLogout = async () => {
    // Per D-10: immediate logout, no confirmation dialog
    // Fire-and-forget: POST /auth/logout (ignore failures)
    if (refreshToken) {
      authService.logout(refreshToken).catch(() => {});
    }
    await clearTokens();
    // Root layout automatically routes to /(auth)/login when status becomes 'unauthenticated'
  };

  return (
    <View className="flex-1 bg-white px-6 pt-16">
      <Text className="text-2xl font-bold text-slate-800 mb-8">Profile</Text>

      <View className="bg-slate-50 rounded-xl p-4 mb-4">
        <Text className="text-sm text-slate-500 mb-1">Email</Text>
        <Text className="text-base text-slate-800">{email}</Text>
      </View>

      <View className="bg-slate-50 rounded-xl p-4 mb-8">
        <Text className="text-sm text-slate-500 mb-1">Role</Text>
        <Text className="text-base text-slate-800">Inspector</Text>
      </View>

      <TouchableOpacity
        className="w-full bg-red-500 rounded-lg py-3 items-center"
        onPress={handleLogout}
      >
        <Text className="text-white text-base font-semibold">Logout</Text>
      </TouchableOpacity>
    </View>
  );
}
