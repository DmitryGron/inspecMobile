import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Modal,
  Pressable,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from 'axios';
import { router } from 'expo-router';
import { objectsService } from '@/services/objects.service';
import { inspectionsService } from '@/services/inspections.service';
import ObjectCard from '@/components/ObjectCard';
import type { InspectionObject, ApiError } from '@/types/api';

const PAGE_SIZE = 20;

export default function ObjectsScreen() {
  const [objects, setObjects] = useState<InspectionObject[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedObject, setSelectedObject] = useState<InspectionObject | null>(null);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(Platform.OS === 'ios');
  const [creating, setCreating] = useState(false);

  const fetchObjects = useCallback(async () => {
    try {
      setLoading(true);
      const result = await objectsService.list(PAGE_SIZE, 0);
      setObjects(result);
      setTotal(result.length);
    } catch {
      Alert.alert('Error', 'Failed to load objects. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchObjects();
  }, [fetchObjects]);

  const loadMore = useCallback(async () => {
    if (loadingMore || objects.length >= total) return;
    try {
      setLoadingMore(true);
      const result = await objectsService.list(PAGE_SIZE, objects.length);
      setObjects((prev) => [...prev, ...result]);
      setTotal((prev) => prev + result.length);
    } catch {
      Alert.alert('Error', 'Failed to load more objects.');
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, objects.length, total]);

  const filtered = objects.filter((o) =>
    o.name.toLowerCase().includes(search.toLowerCase()),
  );

  function handleObjectPress(object: InspectionObject) {
    setSelectedObject(object);
    setDate(new Date());
    setShowDatePicker(Platform.OS === 'ios');
  }

  async function handleCreateInspection() {
    if (!selectedObject) return;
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
            const data = await inspectionsService.list(100, 0);
            const existing = data.find(
              (i) => i.objectId === selectedObject.id && i.status === 'open',
            );
            Alert.alert(
              'Inspection Already Open',
              'This object already has an open inspection.',
              [
                { text: 'Cancel', style: 'cancel' },
                ...(existing
                  ? [
                      {
                        text: 'View Inspection',
                        onPress: () => {
                          setSelectedObject(null);
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          router.push(`/inspection/${existing.id}` as any);
                        },
                      },
                    ]
                  : []),
              ],
            );
          } catch {
            Alert.alert(
              'Inspection Already Open',
              'This object already has an open inspection.',
            );
          }
        } else if (code === 'OBJECT_INACTIVE') {
          Alert.alert(
            'Object Inactive',
            'Cannot create inspection for an inactive object.',
          );
        } else {
          Alert.alert(
            'Error',
            (err.response.data as ApiError)?.message ?? 'Failed to create inspection.',
          );
        }
      } else {
        Alert.alert('Error', 'Failed to create inspection. Please try again.');
      }
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <View className="px-4 py-3 bg-white border-b border-gray-200">
        <TextInput
          className="bg-gray-100 rounded-lg px-4 py-2 text-gray-900"
          placeholder="Search objects..."
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ObjectCard object={item} onPress={handleObjectPress} />
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        ListEmptyComponent={
          !loading ? (
            <View className="items-center mt-16">
              <Text className="text-gray-500 text-base">No objects found</Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          loadingMore ? (
            <View className="py-4">
              <ActivityIndicator size="small" color="#3b82f6" />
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
          <View className="bg-white rounded-t-2xl px-6 pt-6 pb-10">
            <Text className="text-xl font-bold text-gray-900 mb-1">
              Create Inspection
            </Text>
            <Text className="text-base text-gray-600 mb-6">
              {selectedObject?.name}
            </Text>

            <Text className="text-sm font-medium text-gray-700 mb-2">
              Inspection Date
            </Text>

            {Platform.OS === 'android' && !showDatePicker && (
              <Pressable
                className="bg-gray-100 rounded-lg px-4 py-3 mb-4"
                onPress={() => setShowDatePicker(true)}
              >
                <Text className="text-gray-800">
                  {date.toLocaleDateString()}
                </Text>
              </Pressable>
            )}

            {showDatePicker && (
              <View style={{ height: 180, overflow: 'hidden' }}>
                <DateTimePicker
                  value={date}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(_event, selectedDate) => {
                    if (Platform.OS === 'android') {
                      setShowDatePicker(false);
                    }
                    if (selectedDate) {
                      setDate(selectedDate);
                    }
                  }}
                  style={{ flex: 1 }}
                />
              </View>
            )}

            <Pressable
              className="bg-blue-600 rounded-lg py-4 items-center mt-4"
              onPress={handleCreateInspection}
              disabled={creating}
            >
              {creating ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-white font-semibold text-base">
                  Create Inspection
                </Text>
              )}
            </Pressable>

            <Pressable
              className="py-3 items-center mt-2"
              onPress={() => setSelectedObject(null)}
            >
              <Text className="text-gray-500">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
