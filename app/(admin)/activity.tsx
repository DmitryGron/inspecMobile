import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Pressable,
  Modal,
  TextInput,
} from 'react-native';

import { useTranslation } from '@/hooks/useTranslation';
import { auditLogService } from '@/services/audit-log.service';
import { usersService } from '@/services/users.service';
import type { AuditLogEntry, User } from '@/types/api';

const PAGE_SIZE = 50;

const ACTION_COLORS: Record<string, { bg: string; text: string }> = {
  INSPECTION_APPROVED: { bg: 'bg-green-100', text: 'text-green-700' },
  INSPECTION_UNAPPROVED: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
  INSPECTION_CLOSED: { bg: 'bg-gray-100', text: 'text-gray-600' },
  INSPECTION_REOPENED: { bg: 'bg-blue-100', text: 'text-blue-700' },
  INSPECTION_DELETED: { bg: 'bg-red-100', text: 'text-red-700' },
  OBJECT_DELETED: { bg: 'bg-red-100', text: 'text-red-700' },
  OBJECT_TYPE_DELETED: { bg: 'bg-red-100', text: 'text-red-700' },
  USER_CREATED: { bg: 'bg-blue-100', text: 'text-blue-700' },
  USER_DELETED: { bg: 'bg-red-100', text: 'text-red-700' },
  USER_ROLE_CHANGED: { bg: 'bg-purple-100', text: 'text-purple-700' },
  PENALTY_WEIGHT_UPDATED: { bg: 'bg-orange-100', text: 'text-orange-700' },
};

export default function ActivityScreen() {
  const { dictionary } = useTranslation();

  const ENTITY_TYPE_FILTERS = useMemo(
    () => [
      { label: dictionary.activity.entityAll, value: undefined },
      { label: dictionary.activity.entityInspection, value: 'inspection' },
      { label: dictionary.activity.entityObject, value: 'object' },
      { label: dictionary.activity.entityUser, value: 'user' },
      { label: dictionary.activity.entityPenalty, value: 'penalty_config' },
    ],
    [dictionary]
  );

  const getActionLabel = useCallback(
    (action: string): string => {
      const actionMap = dictionary.activity.action as Record<string, string>;
      return actionMap[action] ?? action;
    },
    [dictionary]
  );

  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [users, setUsers] = useState<User[]>([]);

  // Filters
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [actionFilter, setActionFilter] = useState<string | undefined>(undefined);
  const [entityTypeFilter, setEntityTypeFilter] = useState<string | undefined>(undefined);
  const [actorFilter, setActorFilter] = useState<number | undefined>(undefined);
  const [showActorPicker, setShowActorPicker] = useState(false);
  const [actorSearch, setActorSearch] = useState('');

  useEffect(() => {
    usersService
      .list(200, 0)
      .then(setUsers)
      .catch(() => {});
  }, []);

  const fetchEntries = useCallback(
    (reset = true) => {
      const offset = reset ? 0 : entries.length;
      if (reset) setLoading(true);
      else setLoadingMore(true);

      auditLogService
        .list(PAGE_SIZE, offset, {
          actorId: actorFilter,
          entityType: entityTypeFilter,
          action: actionFilter,
        })
        .then(({ data, total: count }) => {
          setEntries((prev) => (reset ? data : [...prev, ...data]));
          setTotal(count);
        })
        .catch(() => {})
        .finally(() => {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [actionFilter, entityTypeFilter, actorFilter]
  );

  useFocusEffect(
    useCallback(() => {
      fetchEntries(true);
    }, [fetchEntries])
  );

  useEffect(() => {
    fetchEntries(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionFilter, entityTypeFilter, actorFilter]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchEntries(true);
  }, [fetchEntries]);

  const loadMore = useCallback(() => {
    if (loadingMore || entries.length >= total) return;
    fetchEntries(false);
  }, [loadingMore, entries.length, total, fetchEntries]);

  const usersMap = new Map(users.map((u) => [u.id, u]));
  const selectedActor = actorFilter != null ? usersMap.get(actorFilter) : undefined;
  const filteredActors = actorSearch.trim()
    ? users.filter(
        (u) =>
          u.email.toLowerCase().includes(actorSearch.toLowerCase()) ||
          (u.name ?? '').toLowerCase().includes(actorSearch.toLowerCase())
      )
    : users;

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      {/* Entity type filter pills */}
      <View className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-4 py-2">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={ENTITY_TYPE_FILTERS}
          keyExtractor={(f) => f.label}
          renderItem={({ item: f }) => {
            const active = entityTypeFilter === f.value;
            return (
              <Pressable
                className={`rounded-full px-3 py-1.5 mr-2 ${active ? 'bg-blue-600' : 'bg-gray-100 dark:bg-gray-700'}`}
                onPress={() => setEntityTypeFilter(f.value)}
              >
                <Text
                  className={`text-xs font-medium ${active ? 'text-white' : 'text-gray-600 dark:text-gray-300'}`}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      {/* Actor filter row */}
      <Pressable
        className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex-row items-center justify-between"
        onPress={() => {
          setActorSearch('');
          setShowActorPicker(true);
        }}
      >
        <Text className="text-sm text-gray-500 dark:text-gray-400">
          {dictionary.activity.actor}
        </Text>
        <View className="flex-row items-center gap-2">
          <Text className="text-sm font-medium text-gray-900 dark:text-white">
            {selectedActor ? selectedActor.email : dictionary.common.all}
          </Text>
          {actorFilter && (
            <Pressable
              hitSlop={8}
              onPress={(e) => {
                e.stopPropagation();
                setActorFilter(undefined);
              }}
            >
              <Text className="text-gray-400 dark:text-gray-500 text-base leading-none">✕</Text>
            </Pressable>
          )}
          <Text className="text-gray-400 dark:text-gray-500 text-xs">›</Text>
        </View>
      </Pressable>

      <FlatList
        data={entries}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => {
          const label = getActionLabel(item.action);
          const colors = ACTION_COLORS[item.action] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
          return (
            <View className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-2 mx-4 shadow-sm border border-gray-100 dark:border-gray-700">
              <View className="flex-row items-center justify-between mb-1">
                <View className={`${colors.bg} rounded-full px-2 py-0.5`}>
                  <Text className={`${colors.text} text-xs font-medium`}>{label}</Text>
                </View>
                <Text className="text-gray-400 dark:text-gray-500 text-xs">
                  {new Date(item.createdAt).toLocaleString()}
                </Text>
              </View>
              <Text className="text-gray-700 dark:text-gray-300 text-sm">
                <Text className="font-medium">{item.actorEmail ?? `User #${item.actorId}`}</Text>
                {' · '}
                {item.entityType} #{item.entityId}
              </Text>
              {item.metadata && Object.keys(item.metadata).length > 0 && (
                <Text className="text-gray-400 dark:text-gray-500 text-xs mt-1" numberOfLines={2}>
                  {JSON.stringify(item.metadata)}
                </Text>
              )}
            </View>
          );
        }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListHeaderComponent={
          total > 0 ? (
            <Text className="text-xs text-gray-400 dark:text-gray-500 px-4 pt-3 pb-1">
              {dictionary.activity.entries.replace('{count}', String(total))}
            </Text>
          ) : null
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Ionicons name="time-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 dark:text-gray-400 text-base mt-3">
              {dictionary.activity.empty}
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

      {/* Actor picker */}
      <Modal
        visible={showActorPicker}
        animationType="slide"
        transparent
        onRequestClose={() => setShowActorPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white dark:bg-gray-800 rounded-t-2xl" style={{ maxHeight: '70%' }}>
            <View className="px-6 pt-6 pb-3">
              <Text className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                {dictionary.activity.filterByActor}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white"
                placeholder={dictionary.activity.searchUsers}
                placeholderTextColor="#9ca3af"
                value={actorSearch}
                onChangeText={setActorSearch}
                autoFocus
              />
            </View>
            <FlatList
              data={filteredActors}
              keyExtractor={(u) => String(u.id)}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                <Pressable
                  className="flex-row items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700"
                  onPress={() => {
                    setActorFilter(undefined);
                    setShowActorPicker(false);
                  }}
                >
                  <Text className="text-base text-gray-900 dark:text-white">
                    {dictionary.activity.allActors}
                  </Text>
                  {!actorFilter && <Text className="text-blue-600 text-base">✓</Text>}
                </Pressable>
              }
              renderItem={({ item }) => (
                <Pressable
                  className="flex-row items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700"
                  onPress={() => {
                    setActorFilter(item.id);
                    setShowActorPicker(false);
                  }}
                >
                  <Text className="text-base text-gray-900 dark:text-white">{item.email}</Text>
                  {actorFilter === item.id && <Text className="text-blue-600 text-base">✓</Text>}
                </Pressable>
              )}
              contentContainerStyle={{ paddingBottom: 32 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
