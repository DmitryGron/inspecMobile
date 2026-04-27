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
  RefreshControl,
} from 'react-native';

import { useDialog } from '@/components/ConfirmDialog';
import SwipeableItem from '@/components/SwipeableItem';
import { format, useTranslation } from '@/hooks/useTranslation';
import { usersService } from '@/services/users.service';
import type { User, UserRole } from '@/types/api';

const PAGE_SIZE = 20;

export default function AdminUsersScreen() {
  const { dictionary } = useTranslation();
  const { alertDialog, confirmDialog, dialogElement } = useDialog();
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
        alertDialog(dictionary.common.error, dictionary.users.errorLoad);
        setLoading(false);
      });
  }, [dictionary]);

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
      alertDialog(dictionary.common.validation, dictionary.users.emailPasswordRequired);
      return;
    }
    if (password.length < 8) {
      alertDialog(dictionary.common.validation, dictionary.users.passwordMinLength);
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
      alertDialog(dictionary.common.error, dictionary.users.errorCreate);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      const updated = await usersService.update(user.id, { isActive: !user.isActive });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch {
      alertDialog(dictionary.common.error, dictionary.users.errorUpdate);
    }
  };

  const handleToggleRole = async (user: User) => {
    const newRole: UserRole = user.role === 'admin' ? 'user' : 'admin';
    const label = newRole === 'admin' ? dictionary.users.roleAdmin : dictionary.users.roleInspector;
    const yes = await confirmDialog(
      dictionary.users.changeRole,
      format(dictionary.users.makeRole, { email: user.email, role: label }),
      format(dictionary.users.makeRoleButton, { role: label })
    );
    if (!yes) return;
    try {
      const updated = await usersService.update(user.id, { role: newRole });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch {
      alertDialog(dictionary.common.error, dictionary.users.errorRole);
    }
  };

  const handleDelete = async (user: User): Promise<void> => {
    const yes = await confirmDialog(
      dictionary.users.removeTitle,
      format(dictionary.users.removeMessage, { email: user.email }),
      dictionary.common.remove
    );
    if (!yes) throw new Error('cancelled');
    try {
      await usersService.delete(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch {
      alertDialog(dictionary.common.error, dictionary.users.errorRemove);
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
      <View className="px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          {format(dictionary.users.title, { count: users.length })}
        </Text>
        <Pressable className="bg-blue-600 rounded-lg px-4 py-2" onPress={() => setShowCreate(true)}>
          <Text className="text-white font-semibold">+ {dictionary.common.add}</Text>
        </Pressable>
      </View>

      <FlatList
        data={users}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <SwipeableItem onDelete={() => handleDelete(item)} label={dictionary.common.remove}>
            <View className="bg-white dark:bg-gray-800 rounded-l-lg p-4 ml-4 shadow-sm border border-gray-100 dark:border-gray-700">
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-3">
                  {item.name ? (
                    <>
                      <Text className="text-base font-semibold text-gray-900 dark:text-white">
                        {item.name}
                      </Text>
                      <Text className="text-sm text-gray-500 dark:text-gray-400">{item.email}</Text>
                    </>
                  ) : (
                    <Text className="text-base font-semibold text-gray-900 dark:text-white">
                      {item.email}
                    </Text>
                  )}
                  <View className="flex-row items-center mt-2 gap-2">
                    <Pressable
                      className={`rounded-full px-2.5 py-1 ${item.role === 'admin' ? 'bg-purple-100' : 'bg-blue-100'}`}
                      onPress={() => handleToggleRole(item)}
                    >
                      <Text
                        className={`text-xs font-medium ${item.role === 'admin' ? 'text-purple-700' : 'text-blue-700'}`}
                      >
                        {item.role === 'admin'
                          ? dictionary.users.roleAdmin
                          : dictionary.users.roleInspector}{' '}
                        ↕
                      </Text>
                    </Pressable>
                    {!item.isActive && (
                      <View className="bg-red-100 rounded-full px-2 py-0.5">
                        <Text className="text-red-700 text-xs font-medium">
                          {dictionary.common.inactive}
                        </Text>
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
            <Ionicons name="people-outline" size={48} color="#d1d5db" />
            <Text className="text-gray-500 dark:text-gray-400 text-base mt-3">
              {dictionary.users.empty}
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
        visible={showCreate}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreate(false)}
      >
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowCreate(false)}>
          <Pressable onPress={() => {}}>
            <View className="bg-white dark:bg-gray-800 rounded-t-2xl px-6 pt-6 pb-10">
              <Text className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                {dictionary.users.newUser}
              </Text>

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.users.email}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-4"
                placeholder={dictionary.users.emailPlaceholder}
                placeholderTextColor="#9ca3af"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {dictionary.users.password}
              </Text>
              <TextInput
                className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-3 text-gray-900 dark:text-white mb-4"
                placeholder={dictionary.users.passwordPlaceholder}
                placeholderTextColor="#9ca3af"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {dictionary.users.role}
              </Text>
              <View className="flex-row gap-3 mb-6">
                <Pressable
                  className={`flex-1 rounded-lg py-3 items-center ${role === 'user' ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'}`}
                  onPress={() => setRole('user')}
                >
                  <Text
                    className={
                      role === 'user'
                        ? 'text-white font-semibold'
                        : 'text-gray-700 dark:text-gray-300'
                    }
                  >
                    {dictionary.users.roleInspector}
                  </Text>
                </Pressable>
                <Pressable
                  className={`flex-1 rounded-lg py-3 items-center ${role === 'admin' ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'}`}
                  onPress={() => setRole('admin')}
                >
                  <Text
                    className={
                      role === 'admin'
                        ? 'text-white font-semibold'
                        : 'text-gray-700 dark:text-gray-300'
                    }
                  >
                    {dictionary.users.roleAdmin}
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
                  <Text className="text-white font-semibold text-base">
                    {dictionary.users.createUser}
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
