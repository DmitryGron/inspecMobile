import { View, Text, Pressable } from 'react-native';

import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { format, useTranslation } from '@/hooks/useTranslation';
import { useQueueStore } from '@/store';

export default function SyncBanner() {
  const { isOnline } = useNetworkStatus();
  const { mutations, isSyncing, clearFailed } = useQueueStore();
  const { dictionary } = useTranslation();

  const pendingCount = mutations.filter((m) => m.status === 'pending').length;
  const failedCount = mutations.filter((m) => m.status === 'failed').length;

  if (isSyncing) {
    return (
      <View className="bg-blue-500 px-4 py-2">
        <Text className="text-white text-xs text-center font-medium">
          {dictionary.sync.syncing}
        </Text>
      </View>
    );
  }

  if (!isOnline) {
    return (
      <View className="bg-yellow-500 px-4 py-2">
        <Text className="text-white text-xs text-center font-medium">
          {pendingCount > 0
            ? format(dictionary.sync.offlinePending, { count: pendingCount })
            : dictionary.sync.offline}
        </Text>
      </View>
    );
  }

  if (failedCount > 0) {
    return (
      <Pressable className="bg-red-500 px-4 py-2" onPress={clearFailed}>
        <Text className="text-white text-xs text-center font-medium">
          {format(dictionary.sync.failedTap, { count: failedCount })}
        </Text>
      </Pressable>
    );
  }

  return null;
}
