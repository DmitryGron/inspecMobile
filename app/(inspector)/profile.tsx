import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

import { authService } from '@/services/auth';
import { usersService } from '@/services/users.service';
import { useAuthStore } from '@/store/auth/authStore';

export default function InspectorProfileScreen() {
  const { refreshToken, clearTokens, role } = useAuthStore();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  useEffect(() => {
    usersService
      .getProfile()
      .then((user) => {
        setEmail(user.email);
        setName(user.name ?? '');
      })
      .catch(() => {});
  }, []);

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

      {name ? (
        <View className="bg-slate-50 rounded-xl p-4 mb-4">
          <Text className="text-sm text-slate-500 mb-1">Name</Text>
          <Text className="text-base text-slate-800">{name}</Text>
        </View>
      ) : null}
      <View className="bg-slate-50 rounded-xl p-4 mb-4">
        <Text className="text-sm text-slate-500 mb-1">Email</Text>
        <Text className="text-base text-slate-800">{email}</Text>
      </View>

      <View className="bg-slate-50 rounded-xl p-4 mb-8">
        <Text className="text-sm text-slate-500 mb-1">Role</Text>
        <Text className="text-base text-slate-800">{role === 'admin' ? 'Admin' : 'Inspector'}</Text>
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
