import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

import SyncBanner from '@/components/SyncBanner';

export default function InspectorTabLayout() {
  return (
    <View style={{ flex: 1 }}>
      <SyncBanner />
      <Tabs>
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
