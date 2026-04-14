import { View, Text, Pressable } from 'react-native';

import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useTranslation } from '@/hooks/useTranslation';
import { useQueueStore } from '@/store';

export default function SyncBanner() {
  const { isOnline } = useNetworkStatus();
  const { mutations, isSyncing, clearFailed } = useQueueStore();
  const { t } = useTranslation();

  const pendingCount = mutations.filter((m) => m.status === 'pending').length;
  const failedCount = mutations.filter((m) => m.status === 'failed').length;

  if (isSyncing) {
    return (
      <View className="bg-blue-500 px-4 py-2">
        <Text className="text-white text-xs text-center font-medium">{t('sync.syncing')}</Text>
      </View>
    );
  }

  if (!isOnline) {
    return (
      <View className="bg-yellow-500 px-4 py-2">
        <Text className="text-white text-xs text-center font-medium">
          {pendingCount > 0
            ? t('sync.offlinePending', { count: pendingCount })
            : t('sync.offline')}
        </Text>
      </View>
    );
  }

  if (failedCount > 0) {
    return (
      <Pressable className="bg-red-500 px-4 py-2" onPress={clearFailed}>
        <Text className="text-white text-xs text-center font-medium">
          {t('sync.failedTap', { count: failedCount })}
        </Text>
      </Pressable>
    );
  }

  return null;
}
