import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, router } from 'expo-router';
import { View, Pressable } from 'react-native';

import SyncBanner from '@/components/SyncBanner';

function BackButton({ href }: { href: string }) {
  return (
    <Pressable
      onPress={() => router.navigate(href as never)}
      hitSlop={8}
      style={{ paddingLeft: 8 }}
    >
      <Ionicons name="chevron-back" size={26} color="#2563eb" />
    </Pressable>
  );
}

export default function AdminTabLayout() {
  return (
    <View style={{ flex: 1 }}>
      <SyncBanner />
      <Tabs>
        <Tabs.Screen
          name="inspections"
          options={{
            title: 'Inspections',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? 'list' : 'list-outline'} color={color} size={24} />
            ),
          }}
        />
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
          name="users"
          options={{
            title: 'Users',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? 'people' : 'people-outline'} color={color} size={24} />
            ),
          }}
        />
        <Tabs.Screen
          name="configure"
          options={{
            title: 'Configure',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'ellipsis-horizontal-circle' : 'ellipsis-horizontal-circle-outline'}
                color={color}
                size={24}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? 'settings' : 'settings-outline'} color={color} size={24} />
            ),
          }}
        />
        {/* Hidden from tab bar — navigated to from Configure and Settings hubs */}
        <Tabs.Screen
          name="object-types"
          options={{
            href: null,
            headerShown: true,
            title: 'Object Types',
            headerLeft: () => <BackButton href="/(admin)/configure" />,
          }}
        />
        <Tabs.Screen
          name="penalty-config"
          options={{
            href: null,
            headerShown: true,
            title: 'Penalty Config',
            headerLeft: () => <BackButton href="/(admin)/configure" />,
          }}
        />
        <Tabs.Screen
          name="activity"
          options={{
            href: null,
            headerShown: true,
            title: 'Activity Log',
            headerLeft: () => <BackButton href="/(admin)/settings" />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            href: null,
            headerShown: true,
            title: 'Profile',
            headerLeft: () => <BackButton href="/(admin)/settings" />,
          }}
        />
      </Tabs>
    </View>
  );
}
