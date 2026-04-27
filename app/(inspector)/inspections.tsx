import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useState, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, RefreshControl } from 'react-native';

import InspectionCard from '@/components/InspectionCard';
import { useObjectsCache } from '@/hooks/useObjectsCache';
import { inspectionsService } from '@/services/inspections.service';
import type { Inspection } from '@/types/api';

export default function InspectionsScreen() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { objectsMap } = useObjectsCache();

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      inspectionsService
        .list(20, 0)
        .then(({ data, total: count }) => {
          const sorted = [...data].sort(
            (a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()
          );
          setInspections(sorted);
          setTotal(count);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, [])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    inspectionsService
      .list(20, 0)
      .then(({ data, total: count }) => {
        const sorted = [...data].sort(
          (a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()
        );
        setInspections(sorted);
        setTotal(count);
        setRefreshing(false);
      })
      .catch(() => setRefreshing(false));
  }, []);

  const loadMore = useCallback(() => {
    if (loadingMore || inspections.length >= total) return;
    setLoadingMore(true);
    inspectionsService
      .list(20, inspections.length)
      .then(({ data }) => {
        setInspections((prev) => {
          const all = [...prev, ...data];
          return all.sort(
            (a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()
          );
        });
        setLoadingMore(false);
      })
      .catch(() => setLoadingMore(false));
  }, [inspections.length, total, loadingMore]);

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListHeaderComponent={
          <Text className="text-xl font-bold text-gray-900 dark:text-white px-4 pt-6 pb-3">
            My Inspections
          </Text>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Ionicons name="document-text-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 dark:text-gray-400 text-base mt-3">
              No inspections yet
            </Text>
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
