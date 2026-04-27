import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from 'axios';
import { router } from 'expo-router';
import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Modal,
  Pressable,
  ActivityIndicator,
  Platform,
  RefreshControl,
} from 'react-native';

import { useDialog } from '@/components/ConfirmDialog';
import ObjectCard from '@/components/ObjectCard';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { inspectionsService } from '@/services/inspections.service';
import { objectsService } from '@/services/objects.service';
import { useQueueStore } from '@/store';
import type { InspectionObject, ApiError } from '@/types/api';

const PAGE_SIZE = 20;

export default function ObjectsScreen() {
  const { alertDialog, confirmDialog, dialogElement } = useDialog();
  const [objects, setObjects] = useState<InspectionObject[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedObject, setSelectedObject] = useState<InspectionObject | null>(null);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { isOnline } = useNetworkStatus();
  const enqueue = useQueueStore((s) => s.enqueue);

  const fetchObjects = useCallback(async () => {
    try {
      setLoading(true);
      const result = await objectsService.list(PAGE_SIZE, 0);
      setObjects(result);
      setHasMore(result.length >= PAGE_SIZE);
    } catch {
      alertDialog('Error', 'Failed to load objects. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchObjects();
  }, [fetchObjects]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await objectsService.list(PAGE_SIZE, 0);
      setObjects(result);
      setHasMore(result.length >= PAGE_SIZE);
    } catch {
      alertDialog('Error', 'Failed to refresh objects.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      const result = await objectsService.list(PAGE_SIZE, objects.length);
      setObjects((prev) => [...prev, ...result]);
      setHasMore(result.length >= PAGE_SIZE);
    } catch {
      alertDialog('Error', 'Failed to load more objects.');
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, objects.length]);

  const filtered = objects.filter((o) => o.name.toLowerCase().includes(search.toLowerCase()));

  function handleObjectPress(object: InspectionObject) {
    setSelectedObject(object);
    setDate(new Date());
    setShowDatePicker(false);
  }

  async function handleCreateInspection() {
    if (!selectedObject) return;

    if (!isOnline) {
      const localRef = Date.now().toString(36) + Math.random().toString(36).slice(2);
      enqueue({
        id: localRef,
        type: 'CREATE_INSPECTION',
        payload: { objectId: selectedObject.id, scheduledDate: date.toISOString(), localRef },
      });
      setSelectedObject(null);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      router.push(`/inspection/${localRef}` as any);
      return;
    }

    setCreating(true);
    try {
      const inspection = await inspectionsService.create({
        objectId: selectedObject.id,
        scheduledDate: date.toISOString(),
      });
      setSelectedObject(null);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      router.push(`/inspection/${inspection.id}` as any);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        const code = (err.response.data as ApiError)?.code;
        if (code === 'INSPECTION_ALREADY_OPEN') {
          try {
            const { data } = await inspectionsService.list(100, 0);
            const existing = data.find(
              (i) => i.objectId === selectedObject.id && i.status !== 'closed'
            );
            if (existing) {
              const yes = await confirmDialog(
                'Inspection Already Open',
                'This object already has an open inspection.',
                'View Inspection'
              );
              if (yes) {
                setSelectedObject(null);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                router.push(`/inspection/${existing.id}` as any);
              }
            } else {
              alertDialog('Inspection Already Open', 'This object already has an open inspection.');
            }
          } catch {
            alertDialog('Inspection Already Open', 'This object already has an open inspection.');
          }
        } else if (code === 'OBJECT_NOT_FOUND') {
          alertDialog('Object Not Found', 'This object no longer exists.');
        } else if (code === 'OBJECT_INACTIVE') {
          alertDialog('Object Inactive', 'Cannot create inspection for an inactive object.');
        } else {
          alertDialog(
            'Error',
            (err.response.data as ApiError)?.message ?? 'Failed to create inspection.'
          );
        }
      } else {
        alertDialog('Error', 'Failed to create inspection. Please try again.');
      }
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <View className="px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <TextInput
          className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-2 text-gray-900 dark:text-white"
          placeholder="Search objects..."
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ObjectCard object={item} onPress={handleObjectPress} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        ListEmptyComponent={
          !loading ? (
            <View className="items-center justify-center py-16">
              <Ionicons name="business-outline" size={48} color="#d1d5db" />
              <Text className="text-gray-500 dark:text-gray-400 text-base mt-3">
                No objects found
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          loadingMore ? (
            <View className="py-4">
              <ActivityIndicator size="small" color="#2563eb" />
            </View>
          ) : null
        }
      />

      <Modal
        visible={selectedObject !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedObject(null)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white dark:bg-gray-800 rounded-t-2xl px-6 pt-6 pb-10">
            <Text className="text-xl font-bold text-gray-900 dark:text-white mb-1">
              Create Inspection
            </Text>
            <Text className="text-base text-gray-500 dark:text-gray-400 mb-6">
              {selectedObject?.name}
            </Text>

            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Inspection Date
            </Text>

            {Platform.OS === 'android' && !showDatePicker && (
              <Pressable
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 mb-4"
                onPress={() => setShowDatePicker(true)}
              >
                <Text className="text-gray-800 dark:text-white">{date.toLocaleDateString()}</Text>
              </Pressable>
            )}

            {(Platform.OS === 'ios' || showDatePicker) && (
              <DateTimePicker
                value={date}
                mode="date"
                display={Platform.OS === 'ios' ? 'compact' : 'default'}
                minimumDate={new Date()}
                onChange={(_event, selectedDate) => {
                  if (Platform.OS === 'android') {
                    setShowDatePicker(false);
                  }
                  if (selectedDate) {
                    setDate(selectedDate);
                  }
                }}
                style={{ alignSelf: 'flex-start', marginBottom: 8 }}
              />
            )}

            <Pressable
              className="bg-blue-600 rounded-lg py-4 items-center mt-4"
              onPress={handleCreateInspection}
              disabled={creating}
            >
              {creating ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-white font-semibold text-base">Create Inspection</Text>
              )}
            </Pressable>

            <Pressable className="py-3 items-center mt-2" onPress={() => setSelectedObject(null)}>
              <Text className="text-gray-500 dark:text-gray-400">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      {dialogElement}
    </View>
  );
}
