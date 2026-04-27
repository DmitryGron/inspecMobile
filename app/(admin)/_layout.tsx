import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { View, Pressable, Text } from 'react-native';

import SyncBanner from '@/components/SyncBanner';
import { useTranslation } from '@/hooks/useTranslation';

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

function LanguageToggle() {
  const { locale, setLocale } = useTranslation();
  const { colorScheme } = useColorScheme();
  return (
    <View style={{ flexDirection: 'row', marginRight: 12 }}>
      <Pressable
        onPress={() => setLocale('en')}
        style={{
          paddingHorizontal: 8,
          paddingVertical: 4,
          backgroundColor:
            locale === 'en' ? '#2563eb' : colorScheme === 'dark' ? '#374151' : '#e5e7eb',
          borderTopLeftRadius: 6,
          borderBottomLeftRadius: 6,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: '600',
            color: locale === 'en' ? '#fff' : colorScheme === 'dark' ? '#d1d5db' : '#374151',
          }}
        >
          EN
        </Text>
      </Pressable>
      <Pressable
        onPress={() => setLocale('ru')}
        style={{
          paddingHorizontal: 8,
          paddingVertical: 4,
          backgroundColor:
            locale === 'ru' ? '#2563eb' : colorScheme === 'dark' ? '#374151' : '#e5e7eb',
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: '600',
            color: locale === 'ru' ? '#fff' : colorScheme === 'dark' ? '#d1d5db' : '#374151',
          }}
        >
          RU
        </Text>
      </Pressable>
      <Pressable
        onPress={() => setLocale('lv')}
        style={{
          paddingHorizontal: 8,
          paddingVertical: 4,
          backgroundColor:
            locale === 'lv' ? '#2563eb' : colorScheme === 'dark' ? '#374151' : '#e5e7eb',
          borderTopRightRadius: 6,
          borderBottomRightRadius: 6,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: '600',
            color: locale === 'lv' ? '#fff' : colorScheme === 'dark' ? '#d1d5db' : '#374151',
          }}
        >
          LV
        </Text>
      </Pressable>
    </View>
  );
}

function TabLabel({
  name,
}: {
  name: keyof ReturnType<typeof useTranslation>['dictionary']['tabs'];
}) {
  const { dictionary } = useTranslation();
  return <Text style={{ fontSize: 10 }}>{dictionary.tabs[name]}</Text>;
}

function ScreenTitle({ text }: { text: string }) {
  return <Text style={{ fontSize: 17, fontWeight: '600' }}>{text}</Text>;
}

export default function AdminTabLayout() {
  const { dictionary } = useTranslation();
  const { colorScheme } = useColorScheme();
  return (
    <View style={{ flex: 1 }}>
      <SyncBanner />
      <Tabs
        screenOptions={{
          headerRight: () => <LanguageToggle />,
          tabBarStyle: {
            backgroundColor: colorScheme === 'dark' ? '#111827' : '#ffffff',
            borderTopColor: colorScheme === 'dark' ? '#1f2937' : '#e5e7eb',
          },
          tabBarActiveTintColor: '#2563eb',
          tabBarInactiveTintColor: colorScheme === 'dark' ? '#6b7280' : '#9ca3af',
        }}
      >
        <Tabs.Screen
          name="inspections"
          options={{
            headerTitle: () => <ScreenTitle text={dictionary.tabs.inspections} />,
            tabBarLabel: () => <TabLabel name="inspections" />,
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? 'list' : 'list-outline'} color={color} size={24} />
            ),
          }}
        />
        <Tabs.Screen
          name="objects"
          options={{
            headerTitle: () => <ScreenTitle text={dictionary.tabs.objects} />,
            tabBarLabel: () => <TabLabel name="objects" />,
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? 'business' : 'business-outline'} color={color} size={24} />
            ),
          }}
        />
        <Tabs.Screen
          name="users"
          options={{
            headerTitle: () => <ScreenTitle text={dictionary.tabs.users} />,
            tabBarLabel: () => <TabLabel name="users" />,
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? 'people' : 'people-outline'} color={color} size={24} />
            ),
          }}
        />
        <Tabs.Screen
          name="configure"
          options={{
            headerTitle: () => <ScreenTitle text={dictionary.tabs.configure} />,
            tabBarLabel: () => <TabLabel name="configure" />,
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
            headerTitle: () => <ScreenTitle text={dictionary.tabs.settings} />,
            tabBarLabel: () => <TabLabel name="settings" />,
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
            headerTitle: () => <ScreenTitle text={dictionary.objectTypes.title} />,
            headerLeft: () => <BackButton href="/(admin)/configure" />,
          }}
        />
        <Tabs.Screen
          name="penalty-config"
          options={{
            href: null,
            headerShown: true,
            headerTitle: () => <ScreenTitle text={dictionary.penalty.title} />,
            headerLeft: () => <BackButton href="/(admin)/configure" />,
          }}
        />
        <Tabs.Screen
          name="activity"
          options={{
            href: null,
            headerShown: true,
            headerTitle: () => <ScreenTitle text={dictionary.activity.title} />,
            headerLeft: () => <BackButton href="/(admin)/settings" />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            href: null,
            headerShown: true,
            headerTitle: () => <ScreenTitle text={dictionary.profile.title} />,
            headerLeft: () => <BackButton href="/(admin)/settings" />,
          }}
        />
      </Tabs>
    </View>
  );
}
