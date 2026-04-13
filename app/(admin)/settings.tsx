import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { View, Text, Pressable } from 'react-native';

type MenuItem = {
  title: string;
  description: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  route: string;
};

const ITEMS: MenuItem[] = [
  {
    title: 'Activity Log',
    description: 'Audit trail of all admin actions',
    icon: 'time-outline',
    route: '/(admin)/activity',
  },
  {
    title: 'Profile',
    description: 'Your account and sign out',
    icon: 'person-outline',
    route: '/(admin)/profile',
  },
];

export default function SettingsScreen() {
  return (
    <View className="flex-1 bg-gray-50">
      <Text className="text-xl font-bold text-gray-900 px-4 pt-6 pb-4">Settings</Text>
      <View className="mx-4 bg-white rounded-xl overflow-hidden border border-gray-100">
        {ITEMS.map((item, index) => (
          <Pressable
            key={item.route}
            className={`flex-row items-center px-4 py-4 ${
              index < ITEMS.length - 1 ? 'border-b border-gray-100' : ''
            }`}
            onPress={() => router.push(item.route as never)}
          >
            <View className="bg-blue-50 rounded-lg p-2 mr-4">
              <Ionicons name={item.icon} size={22} color="#2563eb" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-medium text-gray-900">{item.title}</Text>
              <Text className="text-sm text-gray-500 mt-0.5">{item.description}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
