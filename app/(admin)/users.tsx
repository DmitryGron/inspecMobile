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
  RefreshControl,
} from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { usersService } from '@/services/users.service';
import type { User, UserRole } from '@/types/api';

const PAGE_SIZE = 20;

export default function AdminUsersScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');

  const fetchUsers = useCallback(() => {
    setLoading(true);
    usersService
      .list(PAGE_SIZE, 0)
      .then((data) => {
        setUsers(data);

        setHasMore(data.length >= PAGE_SIZE);
        setLoading(false);
      })
      .catch(() => {
        Alert.alert('Error', 'Failed to load users.');
        setLoading(false);
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUsers();
    }, [fetchUsers])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    usersService
      .list(PAGE_SIZE, 0)
      .then((data) => {
        setUsers(data);

        setRefreshing(false);
      })
      .catch(() => setRefreshing(false));
  }, []);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    usersService
      .list(PAGE_SIZE, users.length)
      .then((data) => {
        setUsers((prev) => [...prev, ...data]);
        setHasMore(data.length >= PAGE_SIZE);
        setLoadingMore(false);
      })
      .catch(() => setLoadingMore(false));
  }, [loadingMore, users.length, hasMore]);

  const handleCreate = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Validation', 'Email and password are required.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Validation', 'Password must be at least 8 characters.');
      return;
    }
    setSaving(true);
    try {
      await usersService.create({ email: email.trim(), password, role });
      setShowCreate(false);
      setEmail('');
      setPassword('');
      setRole('user');
      fetchUsers();
    } catch {
      Alert.alert('Error', 'Failed to create user. Email may already exist.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      const updated = await usersService.update(user.id, { isActive: !user.isActive });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch {
      Alert.alert('Error', 'Failed to update user.');
    }
  };

  const handleToggleRole = async (user: User) => {
    const newRole: UserRole = user.role === 'admin' ? 'user' : 'admin';
    const label = newRole === 'admin' ? 'Admin' : 'Inspector';
    Alert.alert('Change Role', `Make ${user.email} a ${label}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: `Make ${label}`,
        onPress: async () => {
          try {
            const updated = await usersService.update(user.id, { role: newRole });
            setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
          } catch {
            Alert.alert('Error', 'Failed to update role.');
          }
        },
      },
    ]);
  };

  const handleDelete = (user: User) => {
    Alert.alert('Remove User', `Remove ${user.email}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await usersService.delete(user.id);
            setUsers((prev) => prev.filter((u) => u.id !== user.id));
          } catch {
            Alert.alert(
              'Error',
              'Failed to remove user. They may have existing inspections — deactivate instead.'
            );
          }
        },
      },
    ]);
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
      <View className="px-4 py-3 bg-white border-b border-gray-200 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-gray-900">{users.length} users</Text>
        <Pressable className="bg-blue-600 rounded-lg px-4 py-2" onPress={() => setShowCreate(true)}>
          <Text className="text-white font-semibold">+ Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={users}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ReanimatedSwipeable
            renderRightActions={() => (
              <View className="bg-red-500 items-center justify-center px-5 mb-3 rounded-r-lg">
                <Ionicons name="trash-outline" size={20} color="#fff" />
                <Text className="text-white text-xs font-medium mt-1">Remove</Text>
              </View>
            )}
            onSwipeableOpen={(direction) => {
              if (direction === 'right') handleDelete(item);
            }}
          >
            <View className="bg-white rounded-l-lg p-4 mb-3 ml-4 shadow-sm border border-gray-100">
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-3">
                  {item.name ? (
                    <>
                      <Text className="text-base font-semibold text-gray-900">{item.name}</Text>
                      <Text className="text-sm text-gray-500">{item.email}</Text>
                    </>
                  ) : (
                    <Text className="text-base font-semibold text-gray-900">{item.email}</Text>
                  )}
                  <View className="flex-row items-center mt-2 gap-2">
                    <Pressable
                      className={`rounded-full px-2.5 py-1 ${item.role === 'admin' ? 'bg-purple-100' : 'bg-blue-100'}`}
                      onPress={() => handleToggleRole(item)}
                    >
                      <Text
                        className={`text-xs font-medium ${item.role === 'admin' ? 'text-purple-700' : 'text-blue-700'}`}
                      >
                        {item.role === 'admin' ? 'Admin' : 'Inspector'} ↕
                      </Text>
                    </Pressable>
                    {!item.isActive && (
                      <View className="bg-red-100 rounded-full px-2 py-0.5">
                        <Text className="text-red-700 text-xs font-medium">Inactive</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View className="items-center gap-1">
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
            <Ionicons name="people-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 text-base mt-3">No users found</Text>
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
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowCreate(false)}>
          <Pressable onPress={() => {}}>
            <View className="bg-white rounded-t-2xl px-6 pt-6 pb-10">
              <Text className="text-xl font-bold text-gray-900 mb-6">New User</Text>

              <Text className="text-sm font-medium text-gray-700 mb-1">Email</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900 mb-4"
                placeholder="user@example.com"
                placeholderTextColor="#9ca3af"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <Text className="text-sm font-medium text-gray-700 mb-1">Password</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900 mb-4"
                placeholder="Minimum 8 characters"
                placeholderTextColor="#9ca3af"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              <Text className="text-sm font-medium text-gray-700 mb-2">Role</Text>
              <View className="flex-row gap-3 mb-6">
                <Pressable
                  className={`flex-1 rounded-lg py-3 items-center ${role === 'user' ? 'bg-blue-600' : 'bg-gray-200'}`}
                  onPress={() => setRole('user')}
                >
                  <Text className={role === 'user' ? 'text-white font-semibold' : 'text-gray-700'}>
                    Inspector
                  </Text>
                </Pressable>
                <Pressable
                  className={`flex-1 rounded-lg py-3 items-center ${role === 'admin' ? 'bg-blue-600' : 'bg-gray-200'}`}
                  onPress={() => setRole('admin')}
                >
                  <Text className={role === 'admin' ? 'text-white font-semibold' : 'text-gray-700'}>
                    Admin
                  </Text>
                </Pressable>
              </View>

              <Pressable
                className="bg-blue-600 rounded-lg py-4 items-center"
                onPress={handleCreate}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white font-semibold text-base">Create User</Text>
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
