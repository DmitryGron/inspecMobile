import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Modal,
  Pressable,
  ActivityIndicator,
  Switch,
  ScrollView,
  RefreshControl,
} from 'react-native';

import { useDialog } from '@/components/ConfirmDialog';
import SwipeableItem from '@/components/SwipeableItem';
import { format, useTranslation } from '@/hooks/useTranslation';
import { objectTypesService } from '@/services/object-types.service';
import { objectsService } from '@/services/objects.service';
import type { InspectionObject, ObjectTypeDef } from '@/types/api';

const PAGE_SIZE = 20;

export default function AdminObjectsScreen() {
  const { dictionary } = useTranslation();
  const { alertDialog, confirmDialog, dialogElement } = useDialog();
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
        alertDialog(dictionary.common.error, dictionary.objects.errorLoad);
        setLoading(false);
      });
  }, [type, dictionary]);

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
      alertDialog(dictionary.common.validation, dictionary.objects.nameAddressRequired);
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
      alertDialog(dictionary.common.error, dictionary.objects.errorCreate);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (obj: InspectionObject): Promise<void> => {
    const yes = await confirmDialog(
      dictionary.objects.deleteTitle,
      format(dictionary.objects.deleteMessage, { name: obj.name }),
      dictionary.common.delete
    );
    if (!yes) throw new Error('cancelled');
    try {
      await objectsService.remove(obj.id);
      setObjects((prev) => prev.filter((o) => o.id !== obj.id));
    } catch {
      alertDialog(dictionary.common.error, dictionary.objects.errorDelete);
      throw new Error('failed');
    }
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
      alertDialog(dictionary.common.validation, dictionary.objects.nameAddressRequired);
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
      alertDialog(dictionary.common.error, dictionary.objects.errorUpdate);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (obj: InspectionObject) => {
    try {
      const updated = await objectsService.update(obj.id, { isActive: !obj.isActive });
      setObjects((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch {
      alertDialog(dictionary.common.error, dictionary.objects.errorUpdate);
    }
  };

  const filtered = objects.filter((o) => o.name.toLowerCase().includes(search.toLowerCase()));

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      <View className="px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-row items-center gap-2">
        <TextInput
          className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-2 text-gray-900 dark:text-white"
          placeholder={dictionary.objects.searchPlaceholder}
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
        <Pressable className="bg-blue-600 rounded-lg px-4 py-2" onPress={() => setShowCreate(true)}>
          <Text className="text-white font-semibold">+ {dictionary.common.add}</Text>
        </Pressable>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <SwipeableItem onDelete={() => handleDelete(item)}>
            <View className="bg-white dark:bg-gray-800 rounded-l-lg p-4 ml-4 shadow-sm border border-gray-100 dark:border-gray-700">
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-3">
                  <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                    {item.name}
                  </Text>
                  <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {item.address}
                  </Text>
                  <View className="flex-row items-center mt-2 gap-2 flex-wrap">
                    <View className="bg-blue-100 rounded-full px-2 py-0.5">
                      <Text className="text-blue-700 text-xs font-medium">{item.type}</Text>
                    </View>
                    {!item.isActive && (
                      <View className="bg-red-100 rounded-full px-2 py-0.5">
                        <Text className="text-red-700 text-xs font-medium">
                          {dictionary.common.inactive}
                        </Text>
                      </View>
                    )}
                    {item.evaluationScore !== null && item.evaluationScore !== undefined && (
                      <View className="bg-purple-100 rounded-full px-2 py-0.5">
                        <Text className="text-purple-700 text-xs font-medium">
                          {format(dictionary.objects.score, { score: item.evaluationScore })}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                <View className="items-center gap-2">
                  <Pressable
                    className="bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-1.5"
                    onPress={() => openEdit(item)}
                  >
                    <Text className="text-gray-700 dark:text-gray-300 text-xs font-medium">
                      {dictionary.common.edit}
                    </Text>
                  </Pressable>
                  <Switch
                    value={item.isActive}
                    onValueChange={() => handleToggleActive(item)}
                    trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                    thumbColor={item.isActive ? '#2563eb' : '#9ca3af'}
                  />
                </View>
              </View>
            </View>
          </SwipeableItem>
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Ionicons name="business-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 dark:text-gray-400 text-base mt-3">
              {dictionary.objects.empty}
            </Text>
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
            <View className="bg-white dark:bg-gray-800 rounded-t-2xl px-6 pt-6 pb-10">
              <Text className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                {dictionary.objects.editObject}
              </Text>

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.objects.name}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-4"
                placeholder={dictionary.objects.namePlaceholder}
                placeholderTextColor="#9ca3af"
                value={editName}
                onChangeText={setEditName}
              />

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.objects.address}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-4"
                placeholder={dictionary.objects.addressPlaceholder}
                placeholderTextColor="#9ca3af"
                value={editAddress}
                onChangeText={setEditAddress}
              />

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {dictionary.objects.type}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6">
                {objectTypes.map((ot) => (
                  <Pressable
                    key={ot.id}
                    className={`rounded-full px-3 py-1.5 mr-2 ${editType === ot.name ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'}`}
                    onPress={() => setEditType(ot.name)}
                  >
                    <Text
                      className={
                        editType === ot.name
                          ? 'text-white text-sm font-medium'
                          : 'text-gray-700 dark:text-gray-300 text-sm'
                      }
                    >
                      {ot.name}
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
                  <Text className="text-white font-semibold text-base">
                    {dictionary.objects.saveChanges}
                  </Text>
                )}
              </Pressable>

              <Pressable className="py-3 items-center mt-2" onPress={() => setShowEdit(false)}>
                <Text className="text-gray-500 dark:text-gray-400">{dictionary.common.cancel}</Text>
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
            <View className="bg-white dark:bg-gray-800 rounded-t-2xl px-6 pt-6 pb-10">
              <Text className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                {dictionary.objects.newObject}
              </Text>

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.objects.name}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-4"
                placeholder={dictionary.objects.namePlaceholder}
                placeholderTextColor="#9ca3af"
                value={name}
                onChangeText={setName}
              />

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.objects.address}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-4"
                placeholder={dictionary.objects.addressPlaceholder}
                placeholderTextColor="#9ca3af"
                value={address}
                onChangeText={setAddress}
              />

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {dictionary.objects.type}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-6">
                {objectTypes.map((ot) => (
                  <Pressable
                    key={ot.id}
                    className={`rounded-full px-3 py-1.5 mr-2 ${type === ot.name ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'}`}
                    onPress={() => setType(ot.name)}
                  >
                    <Text
                      className={
                        type === ot.name
                          ? 'text-white text-sm font-medium'
                          : 'text-gray-700 dark:text-gray-300 text-sm'
                      }
                    >
                      {ot.name}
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
                  <Text className="text-white font-semibold text-base">
                    {dictionary.objects.createObject}
                  </Text>
                )}
              </Pressable>

              <Pressable className="py-3 items-center mt-2" onPress={() => setShowCreate(false)}>
                <Text className="text-gray-500 dark:text-gray-400">{dictionary.common.cancel}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      {dialogElement}
    </View>
  );
}
