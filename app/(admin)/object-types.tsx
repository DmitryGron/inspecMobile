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
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import SwipeableItem from '@/components/SwipeableItem';
import { objectTypesService } from '@/services/object-types.service';
import type { ObjectTypeDef } from '@/types/api';

export default function ObjectTypesScreen() {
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
        Alert.alert('Error', 'Failed to load object types.');
        setLoading(false);
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchTypes();
    }, [fetchTypes])
  );

  const handleCreate = async () => {
    const name = newName.trim().toLowerCase();
    if (!name) {
      Alert.alert('Validation', 'Name is required.');
      return;
    }
    if (!/^[a-z0-9-]+$/.test(name)) {
      Alert.alert('Validation', 'Name must be lowercase letters, digits, or hyphens.');
      return;
    }
    setSaving(true);
    try {
      const created = await objectTypesService.create({ name });
      setTypes((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setShowCreate(false);
      setNewName('');
    } catch {
      Alert.alert('Error', 'Failed to create type. It may already exist.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (type: ObjectTypeDef): Promise<void> =>
    new Promise((resolve, reject) => {
      Alert.alert(
        'Delete Type',
        `Delete "${type.name}"? Types in use by objects cannot be deleted.`,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => reject() },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await objectTypesService.delete(type.id);
                setTypes((prev) => prev.filter((t) => t.id !== type.id));
                resolve();
              } catch {
                reject();
                Alert.alert(
                  'Error',
                  'Cannot delete — type is in use by existing objects. Deactivate it instead.'
                );
              }
            },
          },
        ]
      );
    });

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
      setTypes((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setEditType(null);
    } catch {
      Alert.alert('Error', 'Failed to rename type.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (type: ObjectTypeDef) => {
    try {
      const updated = await objectTypesService.update(type.id, { isActive: !type.isActive });
      setTypes((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch {
      Alert.alert('Error', 'Failed to update type.');
    }
  };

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
        <Text className="flex-1 text-sm text-gray-500">
          {types.length} type{types.length !== 1 ? 's' : ''}
        </Text>
        <Pressable className="bg-blue-600 rounded-lg px-4 py-2" onPress={() => setShowCreate(true)}>
          <Text className="text-white font-semibold">+ Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={types}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <SwipeableItem onDelete={() => handleDelete(item)}>
            <View className="bg-white rounded-l-lg p-4 ml-4 shadow-sm border border-gray-100 flex-row items-center justify-between">
              <View className="flex-1 mr-2">
                <Text className="text-base font-medium text-gray-900">{item.name}</Text>
                {!item.isActive && <Text className="text-xs text-red-500 mt-0.5">Inactive</Text>}
                <View className="flex-row gap-2 mt-2">
                  <Pressable
                    className="bg-gray-100 rounded px-2 py-1"
                    onPress={() => openRename(item)}
                  >
                    <Text className="text-xs text-gray-700">Rename</Text>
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
            <Text className="text-gray-500 text-base mt-3">No object types defined</Text>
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
            <View className="bg-white rounded-t-2xl px-6 pt-6 pb-10">
              <Text className="text-xl font-bold text-gray-900 mb-6">Rename Type</Text>
              <Text className="text-sm font-medium text-gray-700 mb-1">Name</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900 mb-6"
                placeholder="e.g. brewery"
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
                  <Text className="text-white font-semibold text-base">Save</Text>
                )}
              </Pressable>
              <Pressable className="py-3 items-center mt-2" onPress={() => setEditType(null)}>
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
              <Text className="text-xl font-bold text-gray-900 mb-6">New Object Type</Text>

              <Text className="text-sm font-medium text-gray-700 mb-1">Name</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900 mb-1"
                placeholder="e.g. brewery"
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                value={newName}
                onChangeText={setNewName}
              />
              <Text className="text-xs text-gray-400 mb-6">
                Lowercase letters, digits, and hyphens only
              </Text>

              <Pressable
                className="bg-blue-600 rounded-lg py-4 items-center"
                onPress={handleCreate}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white font-semibold text-base">Create Type</Text>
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
