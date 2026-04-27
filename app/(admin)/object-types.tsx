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
} from 'react-native';

import { useDialog } from '@/components/ConfirmDialog';
import SwipeableItem from '@/components/SwipeableItem';
import { format, useTranslation } from '@/hooks/useTranslation';
import { objectTypesService } from '@/services/object-types.service';
import type { ObjectTypeDef } from '@/types/api';

export default function ObjectTypesScreen() {
  const { dictionary } = useTranslation();
  const { alertDialog, confirmDialog, dialogElement } = useDialog();
  const [types, setTypes] = useState<ObjectTypeDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newName, setNewName] = useState('');
  const [editType, setEditType] = useState<ObjectTypeDef | null>(null);
  const [editName, setEditName] = useState('');

  const fetchTypes = useCallback(() => {
    setLoading(true);
    objectTypesService
      .list()
      .then((data) => {
        setTypes(data);
        setLoading(false);
      })
      .catch(() => {
        alertDialog(dictionary.common.error, dictionary.objectTypes.errorLoad);
        setLoading(false);
      });
  }, [dictionary]);

  useFocusEffect(
    useCallback(() => {
      fetchTypes();
    }, [fetchTypes])
  );

  const handleCreate = async () => {
    const name = newName.trim().toLowerCase();
    if (!name) {
      alertDialog(dictionary.common.validation, dictionary.objectTypes.nameRequired);
      return;
    }
    if (!/^[a-z0-9-]+$/.test(name)) {
      alertDialog(dictionary.common.validation, dictionary.objectTypes.nameFormat);
      return;
    }
    setSaving(true);
    try {
      const created = await objectTypesService.create({ name });
      setTypes((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setShowCreate(false);
      setNewName('');
    } catch {
      alertDialog(dictionary.common.error, dictionary.objectTypes.errorCreate);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (type: ObjectTypeDef): Promise<void> => {
    const yes = await confirmDialog(
      dictionary.objectTypes.deleteTitle,
      format(dictionary.objectTypes.deleteMessage, { name: type.name }),
      dictionary.common.delete
    );
    if (!yes) throw new Error('cancelled');
    try {
      await objectTypesService.delete(type.id);
      setTypes((prev) => prev.filter((tp) => tp.id !== type.id));
    } catch {
      alertDialog(dictionary.common.error, dictionary.objectTypes.errorDelete);
      throw new Error('failed');
    }
  };

  const openRename = (type: ObjectTypeDef) => {
    setEditType(type);
    setEditName(type.name);
  };

  const handleRename = async () => {
    if (!editType || !editName.trim()) return;
    setSaving(true);
    try {
      const updated = await objectTypesService.update(editType.id, {
        name: editName.trim().toLowerCase(),
      });
      setTypes((prev) => prev.map((tp) => (tp.id === updated.id ? updated : tp)));
      setEditType(null);
    } catch {
      alertDialog(dictionary.common.error, dictionary.objectTypes.errorRename);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (type: ObjectTypeDef) => {
    try {
      const updated = await objectTypesService.update(type.id, { isActive: !type.isActive });
      setTypes((prev) => prev.map((tp) => (tp.id === updated.id ? updated : tp)));
    } catch {
      alertDialog(dictionary.common.error, dictionary.objectTypes.errorUpdate);
    }
  };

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
        <Text className="flex-1 text-sm text-gray-500 dark:text-gray-400">
          {format(dictionary.objectTypes.count, { count: types.length })}
        </Text>
        <Pressable className="bg-blue-600 rounded-lg px-4 py-2" onPress={() => setShowCreate(true)}>
          <Text className="text-white font-semibold">+ {dictionary.common.add}</Text>
        </Pressable>
      </View>

      <FlatList
        data={types}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <SwipeableItem onDelete={() => handleDelete(item)}>
            <View className="bg-white dark:bg-gray-800 rounded-l-lg p-4 ml-4 shadow-sm border border-gray-100 dark:border-gray-700 flex-row items-center justify-between">
              <View className="flex-1 mr-2">
                <Text className="text-base font-medium text-gray-900 dark:text-white">
                  {item.name}
                </Text>
                {!item.isActive && (
                  <Text className="text-xs text-red-500 mt-0.5">{dictionary.common.inactive}</Text>
                )}
                <View className="flex-row gap-2 mt-2">
                  <Pressable
                    className="bg-gray-100 dark:bg-gray-700 rounded px-2 py-1"
                    onPress={() => openRename(item)}
                  >
                    <Text className="text-xs text-gray-700 dark:text-gray-300">
                      {dictionary.common.rename}
                    </Text>
                  </Pressable>
                </View>
              </View>
              <Switch
                value={item.isActive}
                onValueChange={() => handleToggleActive(item)}
                trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                thumbColor={item.isActive ? '#2563eb' : '#9ca3af'}
              />
            </View>
          </SwipeableItem>
        )}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Ionicons name="pricetag-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 dark:text-gray-400 text-base mt-3">
              {dictionary.objectTypes.empty}
            </Text>
          </View>
        }
      />

      <Modal
        visible={!!editType}
        animationType="slide"
        transparent
        onRequestClose={() => setEditType(null)}
      >
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setEditType(null)}>
          <Pressable onPress={() => {}}>
            <View className="bg-white dark:bg-gray-800 rounded-t-2xl px-6 pt-6 pb-10">
              <Text className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                {dictionary.objectTypes.renameType}
              </Text>
              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.objects.name}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-6"
                placeholder={dictionary.objectTypes.namePlaceholder}
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                value={editName}
                onChangeText={setEditName}
              />
              <Pressable
                className="bg-blue-600 rounded-lg py-4 items-center"
                onPress={handleRename}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-semibold text-base">
                    {dictionary.common.save}
                  </Text>
                )}
              </Pressable>
              <Pressable className="py-3 items-center mt-2" onPress={() => setEditType(null)}>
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
                {dictionary.objectTypes.newObjectType}
              </Text>

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.objects.name}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-1"
                placeholder={dictionary.objectTypes.namePlaceholder}
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                value={newName}
                onChangeText={setNewName}
              />
              <Text className="text-xs text-gray-400 dark:text-gray-500 mb-6">
                {dictionary.objectTypes.nameHint}
              </Text>

              <Pressable
                className="bg-blue-600 rounded-lg py-4 items-center"
                onPress={handleCreate}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white font-semibold text-base">
                    {dictionary.objectTypes.createType}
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
