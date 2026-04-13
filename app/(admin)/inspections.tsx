import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useFocusEffect } from 'expo-router';
import { useState, useCallback, useEffect, useMemo } from 'react';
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
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import InspectionCard from '@/components/InspectionCard';
import { useObjectsCache } from '@/hooks/useObjectsCache';
import { inspectionsService } from '@/services/inspections.service';
import { objectsService } from '@/services/objects.service';
import { usersService } from '@/services/users.service';
import { useAuthStore } from '@/store/auth/authStore';
import type { Inspection, InspectionObject, InspectionStatus, User } from '@/types/api';

const PAGE_SIZE = 20;

const STATUS_FILTERS: { label: string; value: InspectionStatus | undefined }[] = [
  { label: 'All', value: undefined },
  { label: 'Scheduled', value: 'scheduled' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Paused', value: 'paused' },
  { label: 'Closed', value: 'closed' },
];

export default function AdminInspectionsScreen() {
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

  const usersMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const fetchInspections = useCallback(
    (reset = true) => {
      const offset = reset ? 0 : inspections.length;
      if (reset) setLoading(true);
      else setLoadingMore(true);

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

  const handleDelete = (insp: Inspection) => {
    Alert.alert(
      'Delete Inspection',
      'This will permanently delete the inspection and all its data.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await inspectionsService.delete(insp.id);
              setInspections((prev) => prev.filter((i) => i.id !== insp.id));
              setTotal((t) => t - 1);
            } catch {
              Alert.alert('Error', 'Failed to delete inspection.');
            }
          },
        },
      ]
    );
  };

  const handleCreate = async () => {
    if (!createObject) {
      Alert.alert('Validation', 'Object is required.');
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
        Alert.alert('Already Open', 'This user already has an open inspection for this object.');
      } else if (code === 'OBJECT_NOT_FOUND') {
        Alert.alert('Error', 'Object not found.');
      } else if (code === 'OBJECT_INACTIVE') {
        Alert.alert('Error', 'Cannot create inspection for an inactive object.');
      } else {
        Alert.alert('Error', 'Failed to create inspection.');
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
      <View className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Search bar */}
      <View className="px-4 pt-3 pb-2 bg-white border-b border-gray-200">
        <TextInput
          className="bg-gray-100 rounded-lg px-4 py-2 text-gray-900"
          placeholder="Search by object name..."
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Status filter pills */}
      <View className="bg-white border-b border-gray-100 px-4 py-2">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.value;
            return (
              <Pressable
                key={f.label}
                className={`rounded-full px-3 py-1.5 mr-2 ${active ? 'bg-blue-600' : 'bg-gray-100'}`}
                onPress={() => setStatusFilter(f.value)}
              >
                <Text className={`text-xs font-medium ${active ? 'text-white' : 'text-gray-600'}`}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Inspector filter row */}
      <Pressable
        className="bg-white border-b border-gray-200 px-4 py-3 flex-row items-center justify-between"
        onPress={() => {
          setUserSearch('');
          setShowUserPicker(true);
        }}
      >
        <Text className="text-sm text-gray-500">Inspector</Text>
        <View className="flex-row items-center gap-2">
          <Text className="text-sm font-medium text-gray-900">
            {selectedUser ? selectedUser.name || selectedUser.email : 'All'}
          </Text>
          {userFilter && (
            <Pressable
              hitSlop={8}
              onPress={(e) => {
                e.stopPropagation();
                setUserFilter(undefined);
              }}
            >
              <Text className="text-gray-400 text-base leading-none">✕</Text>
            </Pressable>
          )}
          <Text className="text-gray-400 text-xs">›</Text>
        </View>
      </Pressable>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ReanimatedSwipeable
            renderRightActions={() => (
              <View className="bg-red-500 items-center justify-center px-5 mb-3 mr-4 rounded-r-lg">
                <Ionicons name="trash-outline" size={20} color="#fff" />
                <Text className="text-white text-xs font-medium mt-1">Delete</Text>
              </View>
            )}
            onSwipeableOpen={(direction) => {
              if (direction === 'right') handleDelete(item);
            }}
          >
            <View className="flex-row items-center">
              <InspectionCard
                inspection={item}
                objectName={objectsMap.get(item.objectId)?.name ?? 'Unknown Object'}
                createdByName={
                  usersMap.get(item.createdBy)?.name || usersMap.get(item.createdBy)?.email
                }
                onPress={() => {}}
                noPress
                style={{ flex: 1, marginRight: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
              />
              <Pressable
                className="self-stretch justify-center items-center px-3 border-l border-gray-100"
                style={{ width: 52 }}
                onPress={() => router.push(`/inspection/${item.id}`)}
              >
                <Ionicons name="chevron-forward" size={22} color="#6b7280" />
                <Text className="text-gray-400 text-xs mt-0.5">Open</Text>
              </Pressable>
            </View>
          </ReanimatedSwipeable>
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListHeaderComponent={
          <View className="flex-row items-center justify-between px-4 pt-4 pb-3">
            <Text className="text-xl font-bold text-gray-900">
              All Inspections{total > 0 ? ` (${total})` : ''}
            </Text>
            <Pressable
              className="bg-blue-600 rounded-lg px-3 py-2"
              onPress={() => {
                setCreateStep('form');
                setShowCreate(true);
              }}
            >
              <Text className="text-white font-semibold text-sm">+ Create</Text>
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <Ionicons name="document-text-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 text-base mt-3">No inspections found</Text>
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
              <View className="bg-white rounded-t-2xl px-6 pt-6 pb-10">
                <Text className="text-xl font-bold text-gray-900 mb-6">New Inspection</Text>
                <Text className="text-sm font-medium text-gray-700 mb-1">Object</Text>
                <Pressable
                  className="bg-gray-100 rounded-lg px-4 py-3 mb-4"
                  onPress={() => {
                    setObjectSearch('');
                    setCreateStep('object');
                  }}
                >
                  <Text className={createObject ? 'text-gray-900' : 'text-gray-400'}>
                    {createObject ? createObject.name : 'Select object...'}
                  </Text>
                </Pressable>
                <Text className="text-sm font-medium text-gray-700 mb-1">Scheduled Date</Text>
                {Platform.OS === 'ios' ? (
                  <View className="bg-gray-100 rounded-lg mb-4">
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
                      className="bg-gray-100 rounded-lg px-4 py-3 mb-4"
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Text className="text-gray-900">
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
                <Text className="text-sm font-medium text-gray-700 mb-1">Assign To (optional)</Text>
                <Pressable
                  className="bg-gray-100 rounded-lg px-4 py-3 mb-1"
                  onPress={() => setCreateStep('assign')}
                >
                  <Text className={createAssignedTo ? 'text-gray-900' : 'text-gray-400'}>
                    {createAssignedTo
                      ? (users.find((u) => u.id === createAssignedTo)?.email ?? 'Unknown')
                      : 'Assign to self (default)'}
                  </Text>
                </Pressable>
                {(() => {
                  const effectiveId = createAssignedTo ?? currentUserId;
                  const assigneeBusy = effectiveId != null && busyUserIds.has(effectiveId);
                  return assigneeBusy ? (
                    <Text className="text-xs text-orange-500 mb-6">
                      This user already has an open inspection for this object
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
                    <Text className="text-white font-semibold text-base">Create Inspection</Text>
                  )}
                </Pressable>
                <Pressable className="py-3 items-center mt-2" onPress={() => setShowCreate(false)}>
                  <Text className="text-gray-500">Cancel</Text>
                </Pressable>
              </View>
            )}

            {createStep === 'object' && (
              <View className="bg-white rounded-t-2xl" style={{ maxHeight: screenHeight * 0.7 }}>
                <View className="px-6 pt-6 pb-3">
                  <Pressable onPress={() => setCreateStep('form')} className="mb-3">
                    <Text className="text-blue-600 text-sm">‹ Back</Text>
                  </Pressable>
                  <Text className="text-xl font-bold text-gray-900 mb-4">Select Object</Text>
                  <TextInput
                    className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900"
                    placeholder="Search..."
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
                      className="flex-row items-center justify-between px-6 py-4 border-b border-gray-100"
                      onPress={() => {
                        setCreateObject(item);
                        setCreateStep('form');
                      }}
                    >
                      <View>
                        <Text className="text-base text-gray-900">{item.name}</Text>
                        <Text className="text-sm text-gray-500">{item.address}</Text>
                      </View>
                      {createObject?.id === item.id && <Text className="text-blue-600">✓</Text>}
                    </Pressable>
                  )}
                  contentContainerStyle={{ paddingBottom: 32 }}
                />
              </View>
            )}

            {createStep === 'assign' && (
              <View className="bg-white rounded-t-2xl" style={{ maxHeight: screenHeight * 0.7 }}>
                <View className="px-6 pt-6 pb-3">
                  <Pressable onPress={() => setCreateStep('form')} className="mb-3">
                    <Text className="text-blue-600 text-sm">‹ Back</Text>
                  </Pressable>
                  <Text className="text-xl font-bold text-gray-900 mb-4">Assign To</Text>
                </View>
                <FlatList
                  data={users.filter((u) => u.role === 'user')}
                  keyExtractor={(u) => String(u.id)}
                  keyboardShouldPersistTaps="handled"
                  ListHeaderComponent={(() => {
                    const selfBusy = currentUserId != null && busyUserIds.has(currentUserId);
                    return (
                      <Pressable
                        className="flex-row items-center justify-between px-6 py-4 border-b border-gray-100"
                        onPress={() => {
                          if (selfBusy) return;
                          setCreateAssignedTo(undefined);
                          setCreateStep('form');
                        }}
                      >
                        <View>
                          <Text
                            className={`text-base ${selfBusy ? 'text-gray-400' : 'text-gray-900'}`}
                          >
                            Self (default)
                          </Text>
                          {selfBusy && (
                            <Text className="text-xs text-orange-500">
                              Already has open inspection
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
                        className="flex-row items-center justify-between px-6 py-4 border-b border-gray-100"
                        onPress={() => {
                          if (busy) return;
                          setCreateAssignedTo(item.id);
                          setCreateStep('form');
                        }}
                      >
                        <View>
                          <Text className={`text-base ${busy ? 'text-gray-400' : 'text-gray-900'}`}>
                            {item.email}
                          </Text>
                          {busy && (
                            <Text className="text-xs text-orange-500">
                              Already has open inspection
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
            <View className="bg-white rounded-t-2xl" style={{ maxHeight: screenHeight * 0.7 }}>
              <View className="px-6 pt-6 pb-3">
                <Text className="text-xl font-bold text-gray-900 mb-4">Filter by Inspector</Text>
                <TextInput
                  className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900"
                  placeholder="Search inspectors..."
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
                    className="flex-row items-center justify-between px-6 py-4 border-b border-gray-100"
                    onPress={() => {
                      setUserFilter(undefined);
                      setShowUserPicker(false);
                    }}
                  >
                    <Text className="text-base text-gray-900">All Inspectors</Text>
                    {!userFilter && <Text className="text-blue-600 text-base">✓</Text>}
                  </Pressable>
                }
                renderItem={({ item }) => (
                  <Pressable
                    className="flex-row items-center justify-between px-6 py-4 border-b border-gray-100"
                    onPress={() => {
                      setUserFilter(item.id);
                      setShowUserPicker(false);
                    }}
                  >
                    <View>
                      {item.name ? (
                        <>
                          <Text className="text-base text-gray-900">{item.name}</Text>
                          <Text className="text-sm text-gray-500">{item.email}</Text>
                        </>
                      ) : (
                        <Text className="text-base text-gray-900">{item.email}</Text>
                      )}
                    </View>
                    {userFilter === item.id && <Text className="text-blue-600 text-base">✓</Text>}
                  </Pressable>
                )}
                contentContainerStyle={{ paddingBottom: 32 }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
