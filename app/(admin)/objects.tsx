import { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Modal,
  Pressable,
  Alert,
  ActivityIndicator,
  Switch,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from 'expo-router';

import { objectsService } from '@/services/objects.service';
import type { InspectionObject, ObjectType } from '@/types/api';

const OBJECT_TYPES: ObjectType[] = [
  'restaurant',
  'catering',
  'cafe',
  'bistro',
  'bakery',
  'pizzeria',
  'grill',
  'seafood',
  'lounge',
  'bar',
  'pub',
  'food-court',
];

const PAGE_SIZE = 20;

export default function AdminObjectsScreen() {
  const [objects, setObjects] = useState<InspectionObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [type, setType] = useState<ObjectType>('restaurant');

  const fetchObjects = useCallback(() => {
    setLoading(true);
    objectsService
      .list(PAGE_SIZE, 0)
      .then((data) => {
        setObjects(data);
        setLoading(false);
      })
      .catch(() => {
        Alert.alert('Error', 'Failed to load objects.');
        setLoading(false);
      });
  }, []);

  useFocusEffect(useCallback(() => { fetchObjects(); }, [fetchObjects]));

  const loadMore = useCallback(() => {
    if (loadingMore || objects.length < PAGE_SIZE) return;
    setLoadingMore(true);
    objectsService
      .list(PAGE_SIZE, objects.length)
      .then((data) => {
        setObjects((prev) => [...prev, ...data]);
        setLoadingMore(false);
      })
      .catch(() => setLoadingMore(false));
  }, [loadingMore, objects.length]);

  const handleCreate = async () => {
    if (!name.trim() || !address.trim()) {
      Alert.alert('Validation', 'Name and address are required.');
      return;
    }
    setSaving(true);
    try {
      await objectsService.create({ name: name.trim(), address: address.trim(), type });
      setShowCreate(false);
      setName('');
      setAddress('');
      setType('restaurant');
      fetchObjects();
    } catch {
      Alert.alert('Error', 'Failed to create object.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (obj: InspectionObject) => {
    try {
      const updated = await objectsService.update(obj.id, { isActive: !obj.isActive });
      setObjects((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch {
      Alert.alert('Error', 'Failed to update object.');
    }
  };

  const filtered = objects.filter((o) =>
    o.name.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <View className="px-4 py-3 bg-white border-b border-gray-200 flex-row items-center gap-2">
        <TextInput
          className="flex-1 bg-gray-100 rounded-lg px-4 py-2 text-gray-900"
          placeholder="Search objects..."
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
        <Pressable
          className="bg-blue-600 rounded-lg px-4 py-2"
          onPress={() => setShowCreate(true)}
        >
          <Text className="text-white font-semibold">+ Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View className="bg-white rounded-lg p-4 mb-3 mx-4 shadow-sm border border-gray-100">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 mr-3">
                <Text className="text-lg font-semibold text-gray-900">{item.name}</Text>
                <Text className="text-sm text-gray-500 mt-1">{item.address}</Text>
                <View className="flex-row items-center mt-2 gap-2">
                  <View className="bg-blue-100 rounded-full px-2 py-0.5">
                    <Text className="text-blue-700 text-xs font-medium">{item.type}</Text>
                  </View>
                  {!item.isActive && (
                    <View className="bg-red-100 rounded-full px-2 py-0.5">
                      <Text className="text-red-700 text-xs font-medium">Inactive</Text>
                    </View>
                  )}
                </View>
              </View>
              <Switch
                value={item.isActive}
                onValueChange={() => handleToggleActive(item)}
                trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                thumbColor={item.isActive ? '#2563eb' : '#9ca3af'}
              />
            </View>
          </View>
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        ListEmptyComponent={
          <View className="items-center mt-16">
            <Text className="text-gray-500 text-base">No objects found</Text>
          </View>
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
        visible={showCreate}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreate(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-2xl px-6 pt-6 pb-10">
            <Text className="text-xl font-bold text-gray-900 mb-6">New Object</Text>

            <Text className="text-sm font-medium text-gray-700 mb-1">Name</Text>
            <TextInput
              className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900 mb-4"
              placeholder="Object name"
              placeholderTextColor="#9ca3af"
              value={name}
              onChangeText={setName}
            />

            <Text className="text-sm font-medium text-gray-700 mb-1">Address</Text>
            <TextInput
              className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900 mb-4"
              placeholder="Address"
              placeholderTextColor="#9ca3af"
              value={address}
              onChangeText={setAddress}
            />

            <Text className="text-sm font-medium text-gray-700 mb-2">Type</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-6"
            >
              {OBJECT_TYPES.map((t) => (
                <Pressable
                  key={t}
                  className={`rounded-full px-3 py-1.5 mr-2 ${type === t ? 'bg-blue-600' : 'bg-gray-200'}`}
                  onPress={() => setType(t)}
                >
                  <Text className={type === t ? 'text-white text-sm font-medium' : 'text-gray-700 text-sm'}>
                    {t}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              className="bg-blue-600 rounded-lg py-4 items-center"
              onPress={handleCreate}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-white font-semibold text-base">Create Object</Text>
              )}
            </Pressable>

            <Pressable className="py-3 items-center mt-2" onPress={() => setShowCreate(false)}>
              <Text className="text-gray-500">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
