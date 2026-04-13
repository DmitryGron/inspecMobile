import axios from 'axios';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Alert, Pressable } from 'react-native';

import ChecklistItemCard from '@/components/ChecklistItemCard';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useObjectsCache } from '@/hooks/useObjectsCache';
import { inspectionsService } from '@/services/inspections.service';
import { usersService } from '@/services/users.service';
import { useQueueStore } from '@/store';
import { useAuthStore } from '@/store/auth/authStore';
import type { InspectionDetail, ChecklistRating, Photo } from '@/types/api';

export default function InspectionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const numericId = Number(id);
  const isLocalRef = isNaN(numericId);
  const inspectionId = isLocalRef ? null : numericId;
  const navigation = useNavigation();

  const [inspection, setInspection] = useState<InspectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [approverEmail, setApproverEmail] = useState<string | null>(null);
  const { objectsMap } = useObjectsCache();
  const { isOnline } = useNetworkStatus();
  const enqueue = useQueueStore((s) => s.enqueue);
  const userRole = useAuthStore((s) => s.role);

  useEffect(() => {
    if (isLocalRef) {
      setLoading(false);
      return;
    }
    inspectionsService
      .getById(inspectionId!)
      .then(async (data) => {
        setInspection(data);
        if (data.approvedBy) {
          try {
            const users = await usersService.list(200, 0);
            const approver = users.find((u) => u.id === data.approvedBy);
            setApproverEmail(approver?.email ?? null);
          } catch {
            // non-critical
          }
        }
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load inspection');
        setLoading(false);
      });
  }, [inspectionId, isLocalRef]);

  useEffect(() => {
    if (inspection) {
      const objName = objectsMap.get(inspection.objectId)?.name ?? 'Inspection';
      navigation.setOptions({ title: objName });
    }
  }, [inspection, objectsMap]);

  async function handleRatingChange(itemId: number, rating: ChecklistRating) {
    if (!inspection) return;
    // Optimistic update
    setInspection((prev) =>
      prev
        ? {
            ...prev,
            checklistItems: prev.checklistItems.map((ci) =>
              ci.id === itemId ? { ...ci, rating } : ci
            ),
          }
        : prev
    );
    if (!isOnline) {
      enqueue({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        type: 'UPDATE_CHECKLIST_ITEM',
        payload: { inspectionId, localInspectionRef: isLocalRef ? id : null, itemId, rating },
      });
      return;
    }
    try {
      await inspectionsService.updateChecklistItem(inspectionId, itemId, { rating });
    } catch {
      Alert.alert('Error', 'Failed to update rating.');
    }
  }

  async function handleCommentChange(itemId: number, comment: string) {
    if (!inspection) return;
    const commentValue = comment || null;
    // Optimistic update
    setInspection((prev) =>
      prev
        ? {
            ...prev,
            checklistItems: prev.checklistItems.map((ci) =>
              ci.id === itemId ? { ...ci, comment: commentValue } : ci
            ),
          }
        : prev
    );
    if (!isOnline) {
      enqueue({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        type: 'UPDATE_CHECKLIST_ITEM',
        payload: {
          inspectionId,
          localInspectionRef: isLocalRef ? id : null,
          itemId,
          comment: commentValue,
        },
      });
      return;
    }
    try {
      await inspectionsService.updateChecklistItem(inspectionId, itemId, { comment: commentValue });
    } catch {
      Alert.alert('Error', 'Failed to update comment.');
    }
  }

  function handlePhotosUpdated(itemId: number, newPhotos: Photo[]) {
    setInspection((prev) =>
      prev
        ? {
            ...prev,
            checklistItems: prev.checklistItems.map((ci) =>
              ci.id === itemId ? { ...ci, photos: newPhotos } : ci
            ),
          }
        : prev
    );
  }

  function handleClose() {
    Alert.alert(
      'Close Inspection',
      'Are you sure you want to close this inspection? The penalty score will be calculated.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close',
          style: 'destructive',
          onPress: async () => {
            if (!isOnline) {
              enqueue({
                id: Date.now().toString(36) + Math.random().toString(36).slice(2),
                type: 'CLOSE_INSPECTION',
                payload: { inspectionId },
              });
              setInspection((prev) =>
                prev
                  ? {
                      ...prev,
                      status: 'closed',
                      penaltyScore: null,
                      closedAt: new Date().toISOString(),
                    }
                  : prev
              );
              return;
            }
            setActionLoading('close');
            try {
              const updated = await inspectionsService.close(inspectionId!);
              setInspection((prev) =>
                prev
                  ? {
                      ...prev,
                      status: updated.status,
                      penaltyScore: updated.penaltyScore,
                      closedAt: updated.closedAt,
                    }
                  : prev
              );
            } catch (err) {
              if (axios.isAxiosError(err) && err.response?.status === 409) {
                Alert.alert('Already Closed', 'This inspection is already closed.');
              } else {
                Alert.alert('Error', 'Failed to close inspection.');
              }
            } finally {
              setActionLoading(null);
            }
          },
        },
      ]
    );
  }

  async function handleReopen() {
    if (!isOnline) {
      enqueue({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        type: 'REOPEN_INSPECTION',
        payload: { inspectionId },
      });
      setInspection((prev) =>
        prev ? { ...prev, status: 'in_progress', penaltyScore: null, closedAt: null } : prev
      );
      return;
    }
    setActionLoading('reopen');
    try {
      const updated = await inspectionsService.reopen(inspectionId!);
      setInspection((prev) =>
        prev
          ? {
              ...prev,
              status: updated.status,
              penaltyScore: updated.penaltyScore,
              closedAt: updated.closedAt,
            }
          : prev
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        const code = (err.response.data as { code?: string })?.code;
        if (code === 'INSPECTION_ALREADY_OPEN') {
          Alert.alert('Cannot Reopen', 'This inspector already has an open inspection for this object.');
        } else {
          Alert.alert('Not Closed', 'This inspection is not currently closed.');
        }
      } else {
        Alert.alert('Error', 'Failed to reopen inspection.');
      }
    } finally {
      setActionLoading(null);
    }
  }

  async function handleApprove() {
    setActionLoading('approve');
    try {
      const updated = await inspectionsService.approve(inspectionId!);
      setInspection((prev) =>
        prev ? { ...prev, approvedAt: updated.approvedAt, approvedBy: updated.approvedBy } : prev
      );
      if (updated.approvedBy) {
        const users = await usersService.list(200, 0);
        const approver = users.find((u) => u.id === updated.approvedBy);
        setApproverEmail(approver?.email ?? null);
      }
    } catch {
      Alert.alert('Error', 'Failed to approve inspection.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleUnapprove() {
    setActionLoading('unapprove');
    try {
      const updated = await inspectionsService.unapprove(inspectionId!);
      setInspection((prev) =>
        prev ? { ...prev, approvedAt: updated.approvedAt, approvedBy: updated.approvedBy } : prev
      );
      setApproverEmail(null);
    } catch {
      Alert.alert('Error', 'Failed to unapprove inspection.');
    } finally {
      setActionLoading(null);
    }
  }

  const lifecycleQueueType = {
    start: 'START_INSPECTION',
    pause: 'PAUSE_INSPECTION',
    resume: 'RESUME_INSPECTION',
  } as const;

  const lifecycleNextStatus = {
    start: 'in_progress',
    pause: 'paused',
    resume: 'in_progress',
  } as const;

  const handleLifecycle = async (action: 'start' | 'pause' | 'resume') => {
    if (!inspection) return;
    if (!isOnline) {
      enqueue({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        type: lifecycleQueueType[action],
        payload: { inspectionId: inspectionId! },
      });
      setInspection((prev) => (prev ? { ...prev, status: lifecycleNextStatus[action] } : prev));
      return;
    }
    setActionLoading(action);
    try {
      const updated = await inspectionsService[action](inspectionId!);
      setInspection((prev) => (prev ? { ...prev, status: updated.status } : prev));
    } catch {
      Alert.alert('Error', `Failed to ${action} inspection.`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (isLocalRef) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-4">
        <Text className="text-gray-500 text-base text-center">
          Inspection queued — checklist will be available after sync.
        </Text>
      </View>
    );
  }

  if (error || !inspection) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-4">
        <Text className="text-red-600 text-base text-center">
          {error ?? 'Inspection not found'}
        </Text>
      </View>
    );
  }

  const objectName = objectsMap.get(inspection.objectId)?.name ?? 'Unknown';
  const isEditable = inspection.status === 'in_progress';

  const ratedCount = inspection.checklistItems.filter((ci) => ci.rating !== null).length;
  const totalCount = inspection.checklistItems.length;

  const statusStyles: Record<string, { bg: string; text: string }> = {
    scheduled: { bg: 'bg-blue-100', text: 'text-blue-700' },
    in_progress: { bg: 'bg-green-100', text: 'text-green-700' },
    paused: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
    closed: { bg: 'bg-gray-200', text: 'text-gray-600' },
  };
  const badge = statusStyles[inspection.status] ?? { bg: 'bg-gray-100', text: 'text-gray-500' };

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ paddingBottom: 32 }}>
      {/* Header */}
      <View className="bg-white px-4 pt-6 pb-4 mb-4 shadow-sm border-b border-gray-100">
        <Text className="text-xl font-bold text-gray-900">{objectName}</Text>
        <Text className="text-sm text-gray-500 mt-1">
          Scheduled: {new Date(inspection.scheduledDate).toLocaleDateString()}
        </Text>
        <Text className="text-sm text-gray-500 mt-0.5">
          {'Created: '}
          {new Date(inspection.createdAt).toLocaleString([], {
            dateStyle: 'short',
            timeStyle: 'short',
          })}
        </Text>
        <View className="flex-row items-center mt-2 flex-wrap gap-2">
          <View className={`${badge.bg} rounded-full px-2 py-0.5`}>
            <Text className={`${badge.text} text-xs font-medium`}>
              {inspection.status.replace(/_/g, ' ')}
            </Text>
          </View>
          {inspection.approvedAt && (
            <View className="bg-green-100 rounded-full px-2 py-0.5">
              <Text className="text-green-700 text-xs font-medium">
                Approved{approverEmail ? ` by ${approverEmail}` : ''} on{' '}
                {new Date(inspection.approvedAt).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>
        {totalCount > 0 && inspection.status !== 'closed' && (
          <View className="mt-3">
            <View className="flex-row justify-between mb-1">
              <Text className="text-xs text-gray-500">Progress</Text>
              <Text className="text-xs text-gray-500">
                {ratedCount} / {totalCount} rated
              </Text>
            </View>
            <View className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <View
                className="h-full bg-blue-500 rounded-full"
                style={{ width: `${(ratedCount / totalCount) * 100}%` }}
              />
            </View>
          </View>
        )}
        {inspection.status === 'closed' && inspection.penaltyScore !== null && (
          <View className="bg-red-50 rounded-lg p-3 mt-3">
            <Text className="text-red-700 font-bold text-base mb-2">
              Penalty Score: {inspection.penaltyScore}
            </Text>
            {inspection.checklistItems
              .filter((ci) => ci.rating === 'bad' && ci.snapshottedWeight !== null)
              .map((ci) => (
                <View key={ci.id} className="flex-row justify-between items-center py-0.5">
                  <Text className="text-red-600 text-sm capitalize">
                    {ci.itemType.replace(/_/g, ' ')}
                  </Text>
                  <Text className="text-red-600 text-sm font-medium">-{ci.snapshottedWeight}</Text>
                </View>
              ))}
            {inspection.checklistItems.filter(
              (ci) => ci.rating === 'bad' && ci.snapshottedWeight !== null
            ).length === 0 && <Text className="text-red-500 text-sm">No bad-rated items.</Text>}
          </View>
        )}
      </View>

      {/* Checklist Items */}
      <Text className="text-base font-semibold text-gray-700 px-4 mb-3">Checklist Items</Text>
      {inspection.checklistItems.map((item) => (
        <ChecklistItemCard
          key={item.id}
          item={item}
          inspectionId={inspectionId!}
          localInspectionRef={isLocalRef ? id : null}
          onRatingChange={handleRatingChange}
          onCommentChange={handleCommentChange}
          onPhotosUpdated={handlePhotosUpdated}
          disabled={!isEditable}
        />
      ))}

      {/* Action Buttons */}
      <View className="mx-4 mt-4 mb-8 gap-3">
        {inspection.status === 'scheduled' && (
          <Pressable
            className="bg-blue-600 rounded-lg py-3 items-center"
            onPress={() => handleLifecycle('start')}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'start' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white text-center font-semibold">Start Inspection</Text>
            )}
          </Pressable>
        )}
        {inspection.status === 'in_progress' && (
          <>
            <Pressable
              className="bg-yellow-500 rounded-lg py-3 items-center"
              onPress={() => handleLifecycle('pause')}
              disabled={actionLoading !== null}
            >
              {actionLoading === 'pause' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white text-center font-semibold">Pause Inspection</Text>
              )}
            </Pressable>
            <Pressable
              className="bg-red-600 rounded-lg py-3 items-center"
              onPress={handleClose}
              disabled={actionLoading !== null}
            >
              {actionLoading === 'close' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white text-center font-semibold">Close Inspection</Text>
              )}
            </Pressable>
          </>
        )}
        {inspection.status === 'paused' && (
          <Pressable
            className="bg-blue-600 rounded-lg py-3 items-center"
            onPress={() => handleLifecycle('resume')}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'resume' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white text-center font-semibold">Resume Inspection</Text>
            )}
          </Pressable>
        )}
        {inspection.status === 'closed' && !inspection.approvedAt && (
          <Pressable
            className="bg-blue-600 rounded-lg py-3 items-center"
            onPress={handleReopen}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'reopen' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white text-center font-semibold">Reopen Inspection</Text>
            )}
          </Pressable>
        )}
        {inspection.status === 'closed' && userRole === 'admin' && !inspection.approvedAt && (
          <Pressable
            className="bg-green-600 rounded-lg py-3 items-center"
            onPress={handleApprove}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'approve' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white text-center font-semibold">Approve Inspection</Text>
            )}
          </Pressable>
        )}
        {inspection.status === 'closed' && userRole === 'admin' && inspection.approvedAt && (
          <Pressable
            className="bg-orange-500 rounded-lg py-3 items-center"
            onPress={handleUnapprove}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'unapprove' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white text-center font-semibold">Unapprove Inspection</Text>
            )}
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
