import { useState, useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';

import { useTranslation } from '@/hooks/useTranslation';
import { authService } from '@/services/auth';
import { usersService } from '@/services/users.service';
import { useAuthStore } from '@/store/auth/authStore';

export default function AdminProfileScreen() {
  const { refreshToken, clearTokens, role } = useAuthStore();
  const { dictionary } = useTranslation();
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
    <View className="flex-1 bg-gray-50 dark:bg-gray-900 px-6 pt-16">
      <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-8">
        {dictionary.profile.title}
      </Text>

      {name ? (
        <View className="bg-gray-100 dark:bg-gray-700 rounded-xl p-4 mb-4">
          <Text className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            {dictionary.profile.name}
          </Text>
          <Text className="text-base text-gray-900 dark:text-white">{name}</Text>
        </View>
      ) : null}

      <View className="bg-gray-100 dark:bg-gray-700 rounded-xl p-4 mb-4">
        <Text className="text-sm text-gray-500 dark:text-gray-400 mb-1">
          {dictionary.profile.email}
        </Text>
        <Text className="text-base text-gray-900 dark:text-white">{email}</Text>
      </View>

      <View className="bg-gray-100 dark:bg-gray-700 rounded-xl p-4 mb-8">
        <Text className="text-sm text-gray-500 dark:text-gray-400 mb-1">
          {dictionary.profile.role}
        </Text>
        <Text className="text-base text-gray-900 dark:text-white">
          {role === 'admin' ? dictionary.users.roleAdmin : dictionary.users.roleInspector}
        </Text>
      </View>

      <Pressable className="w-full bg-red-600 rounded-xl py-3 items-center" onPress={handleLogout}>
        <Text className="text-white text-base font-semibold">{dictionary.profile.logout}</Text>
      </Pressable>
    </View>
  );
}
