import { useFocusEffect } from 'expo-router';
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
  RefreshControl,
} from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { objectTypesService } from '@/services/object-types.service';
import { objectsService } from '@/services/objects.service';
import type { InspectionObject, ObjectTypeDef } from '@/types/api';

const PAGE_SIZE = 20;

export default function AdminObjectsScreen() {
  const [objects, setObjects] = useState<InspectionObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [objectTypes, setObjectTypes] = useState<ObjectTypeDef[]>([]);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [type, setType] = useState('');
  const [showEdit, setShowEdit] = useState(false);
  const [editObj, setEditObj] = useState<InspectionObject | null>(null);
  const [editName, setEditName] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editType, setEditType] = useState('');

  const fetchObjects = useCallback(() => {
    setLoading(true);
    Promise.all([objectsService.list(PAGE_SIZE, 0), objectTypesService.list()])
      .then(([objects, types]) => {
        setObjects(objects);
        setHasMore(objects.length >= PAGE_SIZE);
        const activeTypes = types.filter((t) => t.isActive);
        setObjectTypes(activeTypes);
        if (!type && activeTypes.length > 0) {
          setType(activeTypes[0].name);
        }
        setLoading(false);
      })
      .catch(() => {
        Alert.alert('Error', 'Failed to load objects.');
        setLoading(false);
      });
  }, [type]);

  useFocusEffect(
    useCallback(() => {
      fetchObjects();
    }, [fetchObjects])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    objectsService
      .list(PAGE_SIZE, 0)
      .then((data) => {
        setObjects(data);
        setRefreshing(false);
      })
      .catch(() => setRefreshing(false));
  }, []);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    objectsService
      .list(PAGE_SIZE, objects.length)
      .then((data) => {
        setObjects((prev) => [...prev, ...data]);
        setHasMore(data.length >= PAGE_SIZE);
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
      setType(objectTypes[0]?.name ?? '');
      fetchObjects();
    } catch {
      Alert.alert('Error', 'Failed to create object.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (obj: InspectionObject) => {
    Alert.alert(
      'Delete Object',
      `Delete "${obj.name}"? This cannot be undone. Objects with inspections cannot be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await objectsService.remove(obj.id);
              setObjects((prev) => prev.filter((o) => o.id !== obj.id));
            } catch {
              Alert.alert(
                'Error',
                'Cannot delete this object. It may have existing inspections — deactivate it instead.'
              );
            }
          },
        },
      ]
    );
  };

  const openEdit = (obj: InspectionObject) => {
    setEditObj(obj);
    setEditName(obj.name);
    setEditAddress(obj.address);
    setEditType(obj.type);
    setShowEdit(true);
  };

  const handleEdit = async () => {
    if (!editObj || !editName.trim() || !editAddress.trim()) {
      Alert.alert('Validation', 'Name and address are required.');
      return;
    }
    setSaving(true);
    try {
      const updated = await objectsService.update(editObj.id, {
        name: editName.trim(),
        address: editAddress.trim(),
        type: editType,
      });
      setObjects((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setShowEdit(false);
      setEditObj(null);
    } catch {
      Alert.alert('Error', 'Failed to update object.');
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

  const filtered = objects.filter((o) => o.name.toLowerCase().includes(search.toLowerCase()));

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
        <Pressable className="bg-blue-600 rounded-lg px-4 py-2" onPress={() => setShowCreate(true)}>
          <Text className="text-white font-semibold">+ Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ReanimatedSwipeable
            renderRightActions={() => (
              <View className="bg-red-500 items-center justify-center px-5 mb-3 rounded-r-lg">
                <Ionicons name="trash-outline" size={20} color="#fff" />
                <Text className="text-white text-xs font-medium mt-1">Delete</Text>
              </View>
            )}
            onSwipeableOpen={(direction) => {
              if (direction === 'right') handleDelete(item);
            }}
          >
            <View className="bg-white rounded-l-lg p-4 mb-3 ml-4 shadow-sm border border-gray-100">
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-3">
                  <Text className="text-lg font-semibold text-gray-900">{item.name}</Text>
                  <Text className="text-sm text-gray-500 mt-1">{item.address}</Text>
                  <View className="flex-row items-center mt-2 gap-2 flex-wrap">
                    <View className="bg-blue-100 rounded-full px-2 py-0.5">
                      <Text className="text-blue-700 text-xs font-medium">{item.type}</Text>
                    </View>
                    {!item.isActive && (
                      <View className="bg-red-100 rounded-full px-2 py-0.5">
                        <Text className="text-red-700 text-xs font-medium">Inactive</Text>
                      </View>
                    )}
                    {item.evaluationScore !== null && item.evaluationScore !== undefined && (
                      <View className="bg-purple-100 rounded-full px-2 py-0.5">
                        <Text className="text-purple-700 text-xs font-medium">
                          Score: {item.evaluationScore}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                <View className="items-center gap-2">
                  <Pressable
                    className="bg-gray-100 rounded-lg px-3 py-1.5"
                    onPress={() => openEdit(item)}
                  >
                    <Text className="text-gray-700 text-xs font-medium">Edit</Text>
                  </Pressable>
                  <Switch
                    value={item.isActive}
                    onValueChange={() => handleToggleActive(item)}
                    trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                    thumbColor={item.isActive ? '#2563eb' : '#9ca3af'}
                  />
                  <Ionicons name="chevron-back" size={14} color="#d1d5db" />
                </View>
              </View>
            </View>
          </ReanimatedSwipeable>
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        ListEmptyComponent={
          <View className="items-center mt-16">
            <Ionicons name="business-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 text-base mt-3">No objects found</Text>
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
        visible={showEdit}
        animationType="slide"
        transparent
        onRequestClose={() => setShowEdit(false)}
      >
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowEdit(false)}>
          <Pressable onPress={() => {}}>
            <View className="bg-white rounded-t-2xl px-6 pt-6 pb-10">
              <Text className="text-xl font-bold text-gray-900 mb-6">Edit Object</Text>

              <Text className="text-sm font-medium text-gray-700 mb-1">Name</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900 mb-4"
                placeholder="Object name"
                placeholderTextColor="#9ca3af"
                value={editName}
                onChangeText={setEditName}
              />

              <Text className="text-sm font-medium text-gray-700 mb-1">Address</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900 mb-4"
                placeholder="Address"
                placeholderTextColor="#9ca3af"
                value={editAddress}
                onChangeText={setEditAddress}
              />

              <Text className="text-sm font-medium text-gray-700 mb-2">Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6">
                {objectTypes.map((t) => (
                  <Pressable
                    key={t.id}
                    className={`rounded-full px-3 py-1.5 mr-2 ${editType === t.name ? 'bg-blue-600' : 'bg-gray-200'}`}
                    onPress={() => setEditType(t.name)}
                  >
                    <Text
                      className={
                        editType === t.name
                          ? 'text-white text-sm font-medium'
                          : 'text-gray-700 text-sm'
                      }
                    >
                      {t.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Pressable
                className="bg-blue-600 rounded-lg py-4 items-center"
                onPress={handleEdit}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white font-semibold text-base">Save Changes</Text>
                )}
              </Pressable>

              <Pressable className="py-3 items-center mt-2" onPress={() => setShowEdit(false)}>
                <Text className="text-gray-500">Cancel</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showCreate}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreate(false)}
      >
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowCreate(false)}>
          <Pressable onPress={() => {}}>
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
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6">
                {objectTypes.map((t) => (
                  <Pressable
                    key={t.id}
                    className={`rounded-full px-3 py-1.5 mr-2 ${type === t.name ? 'bg-blue-600' : 'bg-gray-200'}`}
                    onPress={() => setType(t.name)}
                  >
                    <Text
                      className={
                        type === t.name ? 'text-white text-sm font-medium' : 'text-gray-700 text-sm'
                      }
                    >
                      {t.name}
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
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
