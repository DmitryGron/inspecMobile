import { useState, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { inspectionsService } from '@/services/inspections.service';
import { useObjectsCache } from '@/hooks/useObjectsCache';
import InspectionCard from '@/components/InspectionCard';
import type { Inspection } from '@/types/api';

export default function AdminInspectionsScreen() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const { objectsMap } = useObjectsCache();

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      inspectionsService
        .list(20, 0)
        .then(({ data, total: count }) => {
          const sorted = [...data].sort(
            (a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime(),
          );
          setInspections(sorted);
          setTotal(count);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, []),
  );

  const loadMore = useCallback(() => {
    if (loadingMore || inspections.length >= total) return;
    setLoadingMore(true);
    inspectionsService
      .list(20, inspections.length)
      .then(({ data }) => {
        setInspections((prev) => {
          const all = [...prev, ...data];
          return all.sort(
            (a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime(),
          );
        });
        setLoadingMore(false);
      })
      .catch(() => setLoadingMore(false));
  }, [inspections.length, total, loadingMore]);

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <FlatList
        data={inspections}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <InspectionCard
            inspection={item}
            objectName={objectsMap.get(item.objectId)?.name ?? 'Unknown Object'}
            onPress={(insp) => router.push(`/inspection/${insp.id}`)}
          />
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <Text className="text-xl font-bold text-gray-900 px-4 pt-6 pb-3">All Inspections</Text>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Text className="text-gray-500 text-base">No inspections yet</Text>
          </View>
        }
        ListFooterComponent={
          loadingMore ? (
            <View className="py-4 items-center">
              <ActivityIndicator size="small" color="#2563eb" />
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}
