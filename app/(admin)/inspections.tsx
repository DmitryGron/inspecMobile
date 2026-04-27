import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useFocusEffect } from 'expo-router';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  ScrollView,
  Pressable,
  Modal,
  Platform,
  useWindowDimensions,
} from 'react-native';

import { useDialog } from '@/components/ConfirmDialog';
import InspectionCard from '@/components/InspectionCard';
import SwipeableItem from '@/components/SwipeableItem';
import { useObjectsCache } from '@/hooks/useObjectsCache';
import { useTranslation } from '@/hooks/useTranslation';
import { inspectionsService } from '@/services/inspections.service';
import { objectsService } from '@/services/objects.service';
import { usersService } from '@/services/users.service';
import { useAuthStore } from '@/store/auth/authStore';
import type { Inspection, InspectionObject, InspectionStatus, User } from '@/types/api';

const PAGE_SIZE = 20;

export default function AdminInspectionsScreen() {
  const { dictionary } = useTranslation();
  const { alertDialog, confirmDialog, dialogElement } = useDialog();

  const STATUS_FILTERS: { label: string; value: InspectionStatus | undefined }[] = useMemo(
    () => [
      { label: dictionary.inspections.status.all, value: undefined },
      { label: dictionary.inspections.status.scheduled, value: 'scheduled' },
      { label: dictionary.inspections.status.in_progress, value: 'in_progress' },
      { label: dictionary.inspections.status.paused, value: 'paused' },
      { label: dictionary.inspections.status.closed, value: 'closed' },
    ],
    [dictionary]
  );

  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InspectionStatus | undefined>(undefined);
  const [userFilter, setUserFilter] = useState<number | undefined>(undefined);
  const [users, setUsers] = useState<User[]>([]);
  const [showUserPicker, setShowUserPicker] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createStep, setCreateStep] = useState<'form' | 'object' | 'assign'>('form');
  const [createSaving, setCreateSaving] = useState(false);
  const [createDate, setCreateDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [createAssignedTo, setCreateAssignedTo] = useState<number | undefined>(undefined);
  const [createObject, setCreateObject] = useState<InspectionObject | null>(null);
  const [objectSearch, setObjectSearch] = useState('');
  const [allObjects, setAllObjects] = useState<InspectionObject[]>([]);
  const [busyUserIds, setBusyUserIds] = useState<Set<number>>(new Set());
  const { objectsMap } = useObjectsCache();
  const { height: screenHeight } = useWindowDimensions();
  const currentUserId = useAuthStore((s) => s.userId);
  // Track whether we've completed at least one load so focus-refetches don't flash a full-screen spinner
  const hasLoaded = useRef(false);

  const usersMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  // When filters change, reset hasLoaded so the spinner shows for the new filter set
  useEffect(() => {
    hasLoaded.current = false;
  }, [statusFilter, userFilter]);

  const fetchInspections = useCallback(
    (reset = true) => {
      const offset = reset ? 0 : inspections.length;
      if (reset) {
        if (!hasLoaded.current) setLoading(true);
        // else: FlatList stays visible; RefreshControl or silent background refresh
      } else {
        setLoadingMore(true);
      }

      const filters: { status?: InspectionStatus; createdBy?: number } = {};
      if (statusFilter) filters.status = statusFilter;
      if (userFilter) filters.createdBy = userFilter;

      inspectionsService
        .list(PAGE_SIZE, offset, filters)
        .then(({ data, total: count }) => {
          setInspections((prev) => (reset ? data : [...prev, ...data]));
          setTotal(count);
        })
        .catch(() => {})
        .finally(() => {
          hasLoaded.current = true;
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [statusFilter, userFilter]
  );

  useEffect(() => {
    usersService
      .list(100, 0)
      .then(setUsers)
      .catch(() => {});
    objectsService
      .list(100, 0)
      .then(setAllObjects)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!createObject) {
      setBusyUserIds(new Set());
      return;
    }
    inspectionsService
      .list(100, 0, { objectId: createObject.id })
      .then(({ data }) => {
        const ids = new Set(data.filter((i) => i.status !== 'closed').map((i) => i.createdBy));
        setBusyUserIds(ids);
      })
      .catch(() => {});
  }, [createObject]);

  const handleDelete = async (insp: Inspection): Promise<void> => {
    const yes = await confirmDialog(
      dictionary.inspections.deleteTitle,
      dictionary.inspections.deleteMessage,
      dictionary.common.delete
    );
    if (!yes) throw new Error('cancelled');
    try {
      await inspectionsService.delete(insp.id);
      setInspections((prev) => prev.filter((i) => i.id !== insp.id));
      setTotal((tot) => tot - 1);
    } catch {
      alertDialog(dictionary.common.error, dictionary.inspections.errorDelete);
      throw new Error('failed');
    }
  };

  const handleCreate = async () => {
    if (!createObject) {
      alertDialog(dictionary.common.validation, dictionary.inspections.objectRequired);
      return;
    }
    setCreateSaving(true);
    try {
      const scheduledDate = createDate.toISOString();
      await inspectionsService.create({
        objectId: createObject.id,
        scheduledDate,
        assignedTo: createAssignedTo,
      });
      setShowCreate(false);
      setCreateObject(null);
      setCreateDate(new Date());
      setCreateAssignedTo(undefined);
      fetchInspections(true);
    } catch (err: unknown) {
      const code =
        err &&
        typeof err === 'object' &&
        'response' in err &&
        (err as { response?: { data?: { code?: string } } }).response?.data?.code;
      if (code === 'INSPECTION_ALREADY_OPEN') {
        alertDialog(
          dictionary.inspections.alreadyOpenTitle,
          dictionary.inspections.alreadyOpenMessage
        );
      } else if (code === 'OBJECT_NOT_FOUND') {
        alertDialog(dictionary.common.error, dictionary.inspections.objectNotFound);
      } else if (code === 'OBJECT_INACTIVE') {
        alertDialog(dictionary.common.error, dictionary.inspections.objectInactive);
      } else {
        alertDialog(dictionary.common.error, dictionary.inspections.errorCreate);
      }
    } finally {
      setCreateSaving(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchInspections(true);
    }, [fetchInspections])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchInspections(true);
  }, [fetchInspections]);

  const loadMore = useCallback(() => {
    if (loadingMore || inspections.length >= total) return;
    fetchInspections(false);
  }, [loadingMore, inspections.length, total, fetchInspections]);

  const filtered = search.trim()
    ? inspections.filter((i) =>
        (objectsMap.get(i.objectId)?.name ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : inspections;

  const selectedUser = userFilter ? usersMap.get(userFilter) : undefined;

  const filteredUsers = userSearch.trim()
    ? users.filter(
        (u) =>
          (u.name ?? '').toLowerCase().includes(userSearch.toLowerCase()) ||
          u.email.toLowerCase().includes(userSearch.toLowerCase())
      )
    : users;

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-900">
      {/* Search bar */}
      <View className="px-4 pt-3 pb-2 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <TextInput
          className="px-4 py-2 text-gray-900 dark:text-white bg-gray-100 dark:bg-gray-700 rounded-lg"
          placeholder={dictionary.inspections.searchPlaceholder}
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Status filter pills */}
      <View className="px-4 py-2 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.value;
            return (
              <Pressable
                key={f.label}
                className={`rounded-full px-3 py-1.5 mr-2 ${active ? 'bg-blue-600' : 'bg-gray-100 dark:bg-gray-700'}`}
                onPress={() => setStatusFilter(f.value)}
              >
                <Text
                  className={`text-xs font-medium ${active ? 'text-white' : 'text-gray-600 dark:text-gray-300'}`}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Inspector filter row */}
      <Pressable
        className="flex-row justify-between items-center px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700"
        onPress={() => {
          setUserSearch('');
          setShowUserPicker(true);
        }}
      >
        <Text className="text-sm text-gray-500 dark:text-gray-400">
          {dictionary.inspections.inspector}
        </Text>
        <View className="flex-row gap-2 items-center">
          <Text className="text-sm font-medium text-gray-900 dark:text-white">
            {selectedUser ? selectedUser.name || selectedUser.email : dictionary.common.all}
          </Text>
          {userFilter && (
            <Pressable
              hitSlop={8}
              onPress={(e) => {
                e.stopPropagation();
                setUserFilter(undefined);
              }}
            >
              <Text className="text-base leading-none text-gray-400 dark:text-gray-500">✕</Text>
            </Pressable>
          )}
          <Text className="text-xs text-gray-400 dark:text-gray-500">›</Text>
        </View>
      </Pressable>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <SwipeableItem onDelete={() => handleDelete(item)}>
            <InspectionCard
              inspection={item}
              objectName={
                objectsMap.get(item.objectId)?.name ?? dictionary.inspectionCard.unknownObject
              }
              createdByName={
                usersMap.get(item.createdBy)?.name || usersMap.get(item.createdBy)?.email
              }
              onPress={(insp) => router.push(`/inspection/${insp.id}`)}
              style={{
                marginRight: 0,
                marginBottom: 0,
                borderTopRightRadius: 0,
                borderBottomRightRadius: 0,
              }}
            />
          </SwipeableItem>
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListHeaderComponent={
          <View className="flex-row justify-between items-center px-4 pt-4 pb-3">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              {dictionary.inspections.title}
              {total > 0 ? ` (${total})` : ''}
            </Text>
            <Pressable
              className="px-3 py-2 bg-blue-600 rounded-lg"
              onPress={() => {
                setCreateStep('form');
                setShowCreate(true);
              }}
            >
              <Text className="text-sm font-semibold text-white">
                {dictionary.inspections.create}
              </Text>
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <View className="justify-center items-center py-16">
            <Ionicons name="document-text-outline" size={48} color="#d1d5db" />
            <Text className="mt-3 text-base text-gray-500 dark:text-gray-400">
              {dictionary.inspections.empty}
            </Text>
          </View>
        }
        ListFooterComponent={
          loadingMore ? (
            <View className="items-center py-4">
              <ActivityIndicator size="small" color="#2563eb" />
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />

      {/* Create inspection modal — single modal with internal step navigation to avoid iOS stacked-modal issues */}
      <Modal
        visible={showCreate}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (createStep !== 'form') setCreateStep('form');
          else setShowCreate(false);
        }}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => {
            if (createStep !== 'form') setCreateStep('form');
            else setShowCreate(false);
          }}
        >
          <Pressable onPress={() => {}}>
            {createStep === 'form' && (
              <View className="px-6 pt-6 pb-10 bg-white dark:bg-gray-800 rounded-t-2xl">
                <Text className="mb-6 text-xl font-bold text-gray-900 dark:text-white">
                  {dictionary.inspections.newInspection}
                </Text>
                <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                  {dictionary.inspections.object}
                </Text>
                <Pressable
                  className="px-4 py-3 mb-4 bg-gray-100 dark:bg-gray-700 rounded-lg"
                  onPress={() => {
                    setObjectSearch('');
                    setCreateStep('object');
                  }}
                >
                  <Text
                    className={createObject ? 'text-gray-900 dark:text-white' : 'text-gray-400'}
                  >
                    {createObject ? createObject.name : dictionary.inspections.selectObject}
                  </Text>
                </Pressable>
                <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                  {dictionary.inspections.scheduledDate}
                </Text>
                {Platform.OS === 'ios' ? (
                  <View className="mb-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
                    <DateTimePicker
                      mode="date"
                      display="spinner"
                      value={createDate}
                      minimumDate={new Date()}
                      onChange={(_e, date) => date && setCreateDate(date)}
                      textColor="#111827"
                    />
                  </View>
                ) : (
                  <>
                    <Pressable
                      className="px-4 py-3 mb-4 bg-gray-100 dark:bg-gray-700 rounded-lg"
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Text className="text-gray-900 dark:text-white">
                        {createDate.toLocaleDateString('en-CA')}
                      </Text>
                    </Pressable>
                    {showDatePicker && (
                      <DateTimePicker
                        mode="date"
                        display="default"
                        value={createDate}
                        minimumDate={new Date()}
                        onChange={(_e, date) => {
                          setShowDatePicker(false);
                          if (date) setCreateDate(date);
                        }}
                      />
                    )}
                  </>
                )}
                <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                  {dictionary.inspections.assignTo}
                </Text>
                <Pressable
                  className="px-4 py-3 mb-1 bg-gray-100 dark:bg-gray-700 rounded-lg"
                  onPress={() => setCreateStep('assign')}
                >
                  <Text
                    className={createAssignedTo ? 'text-gray-900 dark:text-white' : 'text-gray-400'}
                  >
                    {createAssignedTo
                      ? (users.find((u) => u.id === createAssignedTo)?.email ?? 'Unknown')
                      : dictionary.inspections.assignToSelf}
                  </Text>
                </Pressable>
                {(() => {
                  const effectiveId = createAssignedTo ?? currentUserId;
                  const assigneeBusy = effectiveId != null && busyUserIds.has(effectiveId);
                  return assigneeBusy ? (
                    <Text className="mb-6 text-xs text-orange-500">
                      {dictionary.inspections.busyWarning}
                    </Text>
                  ) : (
                    <View className="mb-6" />
                  );
                })()}
                <Pressable
                  className={`rounded-lg py-4 items-center ${
                    (() => {
                      const effectiveId = createAssignedTo ?? currentUserId;
                      return effectiveId != null && busyUserIds.has(effectiveId);
                    })()
                      ? 'bg-gray-300'
                      : 'bg-blue-600'
                  }`}
                  onPress={handleCreate}
                  disabled={
                    createSaving ||
                    (() => {
                      const effectiveId = createAssignedTo ?? currentUserId;
                      return effectiveId != null && busyUserIds.has(effectiveId);
                    })()
                  }
                >
                  {createSaving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text className="text-base font-semibold text-white">
                      {dictionary.inspections.createInspection}
                    </Text>
                  )}
                </Pressable>
                <Pressable className="items-center py-3 mt-2" onPress={() => setShowCreate(false)}>
                  <Text className="text-gray-500 dark:text-gray-400">
                    {dictionary.common.cancel}
                  </Text>
                </Pressable>
              </View>
            )}

            {createStep === 'object' && (
              <View
                className="bg-white dark:bg-gray-800 rounded-t-2xl"
                style={{ maxHeight: screenHeight * 0.7 }}
              >
                <View className="px-6 pt-6 pb-3">
                  <Pressable onPress={() => setCreateStep('form')} className="mb-3">
                    <Text className="text-sm text-blue-600">‹ {dictionary.common.back}</Text>
                  </Pressable>
                  <Text className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
                    {dictionary.inspections.selectObject_title}
                  </Text>
                  <TextInput
                    className="px-4 py-3 text-gray-900 dark:text-white bg-gray-100 dark:bg-gray-700 rounded-lg"
                    placeholder={dictionary.common.search}
                    placeholderTextColor="#9ca3af"
                    value={objectSearch}
                    onChangeText={setObjectSearch}
                  />
                </View>
                <FlatList
                  data={
                    objectSearch.trim()
                      ? allObjects.filter((o) =>
                          o.name.toLowerCase().includes(objectSearch.toLowerCase())
                        )
                      : allObjects
                  }
                  keyExtractor={(o) => String(o.id)}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <Pressable
                      className="flex-row justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700"
                      onPress={() => {
                        setCreateObject(item);
                        setCreateStep('form');
                      }}
                    >
                      <View>
                        <Text className="text-base text-gray-900 dark:text-white">{item.name}</Text>
                        <Text className="text-sm text-gray-500 dark:text-gray-400">
                          {item.address}
                        </Text>
                      </View>
                      {createObject?.id === item.id && <Text className="text-blue-600">✓</Text>}
                    </Pressable>
                  )}
                  contentContainerStyle={{ paddingBottom: 32 }}
                />
              </View>
            )}

            {createStep === 'assign' && (
              <View
                className="bg-white dark:bg-gray-800 rounded-t-2xl"
                style={{ maxHeight: screenHeight * 0.7 }}
              >
                <View className="px-6 pt-6 pb-3">
                  <Pressable onPress={() => setCreateStep('form')} className="mb-3">
                    <Text className="text-sm text-blue-600">‹ {dictionary.common.back}</Text>
                  </Pressable>
                  <Text className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
                    {dictionary.inspections.assignTo_title}
                  </Text>
                </View>
                <FlatList
                  data={users.filter((u) => u.role === 'user')}
                  keyExtractor={(u) => String(u.id)}
                  keyboardShouldPersistTaps="handled"
                  ListHeaderComponent={(() => {
                    const selfBusy = currentUserId != null && busyUserIds.has(currentUserId);
                    return (
                      <Pressable
                        className="flex-row justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700"
                        onPress={() => {
                          if (selfBusy) return;
                          setCreateAssignedTo(undefined);
                          setCreateStep('form');
                        }}
                      >
                        <View>
                          <Text
                            className={`text-base ${selfBusy ? 'text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-white'}`}
                          >
                            {dictionary.inspections.selfDefault}
                          </Text>
                          {selfBusy && (
                            <Text className="text-xs text-orange-500">
                              {dictionary.inspections.alreadyHasOpen}
                            </Text>
                          )}
                        </View>
                        {!createAssignedTo && !selfBusy && <Text className="text-blue-600">✓</Text>}
                      </Pressable>
                    );
                  })()}
                  renderItem={({ item }) => {
                    const busy = busyUserIds.has(item.id);
                    return (
                      <Pressable
                        className="flex-row justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700"
                        onPress={() => {
                          if (busy) return;
                          setCreateAssignedTo(item.id);
                          setCreateStep('form');
                        }}
                      >
                        <View>
                          <Text
                            className={`text-base ${busy ? 'text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-white'}`}
                          >
                            {item.email}
                          </Text>
                          {busy && (
                            <Text className="text-xs text-orange-500">
                              {dictionary.inspections.alreadyHasOpen}
                            </Text>
                          )}
                        </View>
                        {createAssignedTo === item.id && !busy && (
                          <Text className="text-blue-600">✓</Text>
                        )}
                      </Pressable>
                    );
                  }}
                  contentContainerStyle={{ paddingBottom: 32 }}
                />
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Inspector picker modal */}
      <Modal
        visible={showUserPicker}
        animationType="slide"
        transparent
        onRequestClose={() => setShowUserPicker(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setShowUserPicker(false)}
        >
          <Pressable onPress={() => {}}>
            <View
              className="bg-white dark:bg-gray-800 rounded-t-2xl"
              style={{ maxHeight: screenHeight * 0.7 }}
            >
              <View className="px-6 pt-6 pb-3">
                <Text className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
                  {dictionary.inspections.filterByInspector}
                </Text>
                <TextInput
                  className="px-4 py-3 text-gray-900 dark:text-white bg-gray-100 dark:bg-gray-700 rounded-lg"
                  placeholder={dictionary.inspections.searchInspectors}
                  placeholderTextColor="#9ca3af"
                  value={userSearch}
                  onChangeText={setUserSearch}
                  autoFocus
                />
              </View>

              <FlatList
                data={filteredUsers}
                keyExtractor={(u) => String(u.id)}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={
                  <Pressable
                    className="flex-row justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700"
                    onPress={() => {
                      setUserFilter(undefined);
                      setShowUserPicker(false);
                    }}
                  >
                    <Text className="text-base text-gray-900 dark:text-white">
                      {dictionary.inspections.allInspectors}
                    </Text>
                    {!userFilter && <Text className="text-base text-blue-600">✓</Text>}
                  </Pressable>
                }
                renderItem={({ item }) => (
                  <Pressable
                    className="flex-row justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700"
                    onPress={() => {
                      setUserFilter(item.id);
                      setShowUserPicker(false);
                    }}
                  >
                    <View>
                      {item.name ? (
                        <>
                          <Text className="text-base text-gray-900 dark:text-white">
                            {item.name}
                          </Text>
                          <Text className="text-sm text-gray-500 dark:text-gray-400">
                            {item.email}
                          </Text>
                        </>
                      ) : (
                        <Text className="text-base text-gray-900 dark:text-white">
                          {item.email}
                        </Text>
                      )}
                    </View>
                    {userFilter === item.id && <Text className="text-base text-blue-600">✓</Text>}
                  </Pressable>
                )}
                contentContainerStyle={{ paddingBottom: 32 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      {dialogElement}
    </View>
  );
}
