import { Link, Stack } from 'expo-router';
import { View, Text } from 'react-native';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not Found' }} />
      <View className="flex-1 items-center justify-center bg-white">
        <Text className="text-xl font-semibold mb-4">This screen does not exist.</Text>
        <Link href="/" className="text-blue-600 underline">
          Go to home screen
        </Link>
      </View>
    </>
  );
}
