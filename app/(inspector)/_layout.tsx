import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { View } from 'react-native';

import SyncBanner from '@/components/SyncBanner';

export default function InspectorTabLayout() {
  const { colorScheme } = useColorScheme();
  return (
    <View style={{ flex: 1 }}>
      <SyncBanner />
      <Tabs
        screenOptions={{
          tabBarStyle: {
            backgroundColor: colorScheme === 'dark' ? '#111827' : '#ffffff',
            borderTopColor: colorScheme === 'dark' ? '#1f2937' : '#e5e7eb',
          },
          tabBarActiveTintColor: '#2563eb',
          tabBarInactiveTintColor: colorScheme === 'dark' ? '#6b7280' : '#9ca3af',
        }}
      >
        <Tabs.Screen
          name="objects"
          options={{
            title: 'Objects',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? 'business' : 'business-outline'} color={color} size={24} />
            ),
          }}
        />
        <Tabs.Screen
          name="inspections"
          options={{
            title: 'My Inspections',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'clipboard' : 'clipboard-outline'}
                color={color}
                size={24}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? 'person' : 'person-outline'} color={color} size={24} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
