import { View, Text, Pressable } from 'react-native';

import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useQueueStore } from '@/store';

export default function SyncBanner() {
  const { isOnline } = useNetworkStatus();
  const { mutations, isSyncing, clearFailed } = useQueueStore();

  const pendingCount = mutations.filter((m) => m.status === 'pending').length;
  const failedCount = mutations.filter((m) => m.status === 'failed').length;

  if (isSyncing) {
    return (
      <View className="bg-blue-500 px-4 py-2">
        <Text className="text-white text-xs text-center font-medium">Syncing changes...</Text>
      </View>
    );
  }

  if (!isOnline) {
    return (
      <View className="bg-yellow-500 px-4 py-2">
        <Text className="text-white text-xs text-center font-medium">
          {pendingCount > 0
            ? `Offline — ${pendingCount} change${pendingCount !== 1 ? 's' : ''} pending`
            : 'Offline'}
        </Text>
      </View>
    );
  }

  if (failedCount > 0) {
    return (
      <Pressable className="bg-red-500 px-4 py-2" onPress={clearFailed}>
        <Text className="text-white text-xs text-center font-medium">
          {failedCount} change{failedCount !== 1 ? 's' : ''} failed to sync — tap to dismiss
        </Text>
      </Pressable>
    );
  }

  return null;
}
