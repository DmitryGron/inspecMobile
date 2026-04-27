import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';

import { useTranslation } from '@/hooks/useTranslation';

type MenuItem = {
  title: string;
  description: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  route: string;
};

export default function ConfigureScreen() {
  const { dictionary } = useTranslation();

  const items: MenuItem[] = useMemo(
    () => [
      {
        title: dictionary.configure.objectTypes,
        description: dictionary.configure.objectTypesDesc,
        icon: 'pricetag-outline',
        route: '/(admin)/object-types',
      },
      {
        title: dictionary.configure.penaltyConfig,
        description: dictionary.configure.penaltyConfigDesc,
        icon: 'scale-outline',
        route: '/(admin)/penalty-config',
      },
    ],
    [dictionary]
  );

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <Text className="text-xl font-bold text-gray-900 dark:text-white px-4 pt-6 pb-4">
        {dictionary.configure.title}
      </Text>
      <View className="mx-4 bg-white dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-100 dark:border-gray-700">
        {items.map((item, index) => (
          <Pressable
            key={item.route}
            className={`flex-row items-center px-4 py-4 ${
              index < items.length - 1 ? 'border-b border-gray-100 dark:border-gray-700' : ''
            }`}
            onPress={() => router.push(item.route as never)}
          >
            <View className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-2 mr-4">
              <Ionicons name={item.icon} size={22} color="#2563eb" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-medium text-gray-900 dark:text-white">
                {item.title}
              </Text>
              <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                {item.description}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
