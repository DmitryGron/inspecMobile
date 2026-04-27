import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useState, useCallback } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  TextInput,
  Pressable,
  FlatList,
  Modal,
  Switch,
} from 'react-native';

import { useDialog } from '@/components/ConfirmDialog';
import SwipeableItem from '@/components/SwipeableItem';
import { format, useTranslation } from '@/hooks/useTranslation';
import { penaltyConfigService } from '@/services/penalty-config.service';
import type { PenaltyConfig } from '@/types/api';

function formatLabel(name: string): string {
  return name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function PenaltyConfigScreen() {
  const { dictionary } = useTranslation();
  const { alertDialog, confirmDialog, dialogElement } = useDialog();
  const [configs, setConfigs] = useState<PenaltyConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  // Add modal state
  const [showAdd, setShowAdd] = useState(false);
  const [newItemType, setNewItemType] = useState('');
  const [newWeight, setNewWeight] = useState('');
  const [addSaving, setAddSaving] = useState(false);

  const fetchConfigs = useCallback(() => {
    setLoading(true);
    penaltyConfigService
      .list()
      .then((data) => {
        setConfigs(data);
        const initial: Record<string, string> = {};
        data.forEach((c) => {
          initial[c.itemType] = String(c.weight);
        });
        setDrafts(initial);
        setLoading(false);
      })
      .catch(() => {
        alertDialog(dictionary.common.error, dictionary.penalty.errorLoad);
        setLoading(false);
      });
  }, [dictionary]);

  useFocusEffect(
    useCallback(() => {
      fetchConfigs();
    }, [fetchConfigs])
  );

  const handleSaveWeight = async (itemType: string) => {
    const raw = drafts[itemType];
    const value = parseInt(raw, 10);
    if (isNaN(value) || value < 0 || value > 100) {
      alertDialog(dictionary.common.validation, dictionary.penalty.weightValidation);
      return;
    }
    setSaving((prev) => ({ ...prev, [itemType]: true }));
    try {
      const updated = await penaltyConfigService.update(itemType, { weight: value });
      setConfigs((prev) => prev.map((c) => (c.itemType === itemType ? updated : c)));
    } catch {
      alertDialog(dictionary.common.error, dictionary.penalty.errorSave);
    } finally {
      setSaving((prev) => ({ ...prev, [itemType]: false }));
    }
  };

  const handleToggleActive = async (config: PenaltyConfig) => {
    try {
      const updated = await penaltyConfigService.update(config.itemType, {
        isActive: !config.isActive,
      });
      setConfigs((prev) => prev.map((c) => (c.itemType === config.itemType ? updated : c)));
    } catch {
      alertDialog(dictionary.common.error, dictionary.penalty.errorUpdate);
    }
  };

  const handleCreate = async () => {
    const name = newItemType.trim().toLowerCase();
    if (!name || !/^[a-z0-9_]+$/.test(name)) {
      alertDialog(dictionary.common.validation, dictionary.penalty.typeNameValidation);
      return;
    }
    const value = parseInt(newWeight, 10);
    if (isNaN(value) || value < 0 || value > 100) {
      alertDialog(dictionary.common.validation, dictionary.penalty.weightValidation);
      return;
    }
    setAddSaving(true);
    try {
      const created = await penaltyConfigService.create(name, value);
      setConfigs((prev) => [...prev, created].sort((a, b) => a.itemType.localeCompare(b.itemType)));
      setDrafts((prev) => ({ ...prev, [created.itemType]: String(created.weight) }));
      setShowAdd(false);
      setNewItemType('');
      setNewWeight('');
    } catch {
      alertDialog(dictionary.common.error, dictionary.penalty.errorCreate);
    } finally {
      setAddSaving(false);
    }
  };

  const handleDelete = async (itemType: string): Promise<void> => {
    const yes = await confirmDialog(
      dictionary.penalty.deleteTitle,
      format(dictionary.penalty.deleteMessage, { name: formatLabel(itemType) }),
      dictionary.common.delete
    );
    if (!yes) throw new Error('cancelled');
    try {
      await penaltyConfigService.remove(itemType);
      setConfigs((prev) => prev.filter((c) => c.itemType !== itemType));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[itemType];
        return next;
      });
    } catch {
      alertDialog(dictionary.common.error, dictionary.penalty.errorDelete);
      throw new Error('failed');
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
          {format(dictionary.penalty.count, { count: configs.length })}
        </Text>
        <Pressable className="bg-blue-600 rounded-lg px-4 py-2" onPress={() => setShowAdd(true)}>
          <Text className="text-white font-semibold">+ {dictionary.common.add}</Text>
        </Pressable>
      </View>

      <FlatList
        data={configs}
        keyExtractor={(item) => item.itemType}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 24 }}
        ListHeaderComponent={
          <Text className="text-sm text-gray-500 dark:text-gray-400 px-4 pt-4 mb-4">
            {dictionary.penalty.description}
          </Text>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Ionicons name="scale-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 dark:text-gray-400 text-base mt-3">
              {dictionary.penalty.empty}
            </Text>
          </View>
        }
        renderItem={({ item: config }) => {
          const label = formatLabel(config.itemType);
          const isSaving = saving[config.itemType] ?? false;
          const draft = drafts[config.itemType] ?? '';
          const isDirty = draft !== String(config.weight);

          return (
            <SwipeableItem onDelete={() => handleDelete(config.itemType)} itemGap={16}>
              <View className="bg-white dark:bg-gray-800 rounded-l-xl p-4 ml-4 border border-gray-100 dark:border-gray-700 shadow-sm">
                <View className="flex-row items-start justify-between mb-1">
                  <View className="flex-1 mr-2">
                    <Text className="text-base font-semibold text-gray-900 dark:text-white">
                      {label}
                    </Text>
                    <Text className="text-xs text-gray-400 dark:text-gray-500 font-mono">
                      {config.itemType}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center justify-between mt-3">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                      {config.isActive ? dictionary.common.active : dictionary.common.inactive}
                    </Text>
                    <Switch
                      value={config.isActive}
                      onValueChange={() => handleToggleActive(config)}
                      trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                      thumbColor={config.isActive ? '#2563eb' : '#9ca3af'}
                    />
                  </View>

                  <View className="flex-row items-center gap-3">
                    <TextInput
                      className="w-16 bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2 text-gray-900 dark:text-white text-base text-center"
                      keyboardType="number-pad"
                      value={draft}
                      onChangeText={(text) =>
                        setDrafts((prev) => ({ ...prev, [config.itemType]: text }))
                      }
                      maxLength={3}
                      placeholder="0"
                      placeholderTextColor="#9ca3af"
                    />
                    <Text className="text-gray-500 dark:text-gray-400 text-sm">/ 100</Text>
                    <Pressable
                      className={`rounded-lg px-4 py-2 items-center ${isDirty ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                      onPress={() => handleSaveWeight(config.itemType)}
                      disabled={!isDirty || isSaving}
                    >
                      {isSaving ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <Text
                          className={`font-semibold text-sm ${isDirty ? 'text-white' : 'text-gray-500 dark:text-gray-400'}`}
                        >
                          {dictionary.common.save}
                        </Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              </View>
            </SwipeableItem>
          );
        }}
      />

      <Modal
        visible={showAdd}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAdd(false)}
      >
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowAdd(false)}>
          <Pressable onPress={() => {}}>
            <View className="bg-white dark:bg-gray-800 rounded-t-2xl px-6 pt-6 pb-10">
              <Text className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                {dictionary.penalty.newItem}
              </Text>

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.penalty.typeName}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-1"
                placeholder={dictionary.penalty.typeNamePlaceholder}
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                autoCorrect={false}
                value={newItemType}
                onChangeText={setNewItemType}
              />
              <Text className="text-xs text-gray-400 dark:text-gray-500 mb-4">
                {dictionary.penalty.typeNameHint}
              </Text>

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.penalty.weight}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-6"
                keyboardType="number-pad"
                value={newWeight}
                onChangeText={setNewWeight}
                maxLength={3}
                placeholder={dictionary.penalty.weightPlaceholder}
                placeholderTextColor="#9ca3af"
              />

              <Pressable
                className="bg-blue-600 rounded-lg py-4 items-center"
                onPress={handleCreate}
                disabled={addSaving}
              >
                {addSaving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-semibold text-base">
                    {dictionary.common.create}
                  </Text>
                )}
              </Pressable>
              <Pressable className="py-3 items-center mt-2" onPress={() => setShowAdd(false)}>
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
