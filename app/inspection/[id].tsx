import axios from 'axios';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable } from 'react-native';

import ChecklistItemCard from '@/components/ChecklistItemCard';
import { useDialog } from '@/components/ConfirmDialog';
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
  const { alertDialog, confirmDialog, dialogElement } = useDialog();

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
    if (!inspection || inspectionId === null) return;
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
      alertDialog('Error', 'Failed to update rating.');
    }
  }

  async function handleCommentChange(itemId: number, comment: string) {
    if (!inspection || inspectionId === null) return;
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
      alertDialog('Error', 'Failed to update comment.');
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

  async function handleClose() {
    const yes = await confirmDialog(
      'Close Inspection',
      'Are you sure you want to close this inspection? The penalty score will be calculated.',
      'Close'
    );
    if (!yes) return;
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
        alertDialog('Already Closed', 'This inspection is already closed.');
      } else {
        alertDialog('Error', 'Failed to close inspection.');
      }
    } finally {
      setActionLoading(null);
    }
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
          alertDialog(
            'Cannot Reopen',
            'This inspector already has an open inspection for this object.'
          );
        } else {
          alertDialog('Not Closed', 'This inspection is not currently closed.');
        }
      } else {
        alertDialog('Error', 'Failed to reopen inspection.');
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
      alertDialog('Error', 'Failed to approve inspection.');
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
      alertDialog('Error', 'Failed to unapprove inspection.');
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
      alertDialog('Error', `Failed to ${action} inspection.`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-gray-900">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (isLocalRef) {
    return (
      <View className="flex-1 justify-center items-center px-4 bg-gray-50 dark:bg-gray-900">
        <Text className="text-base text-center text-gray-500 dark:text-gray-400">
          Inspection queued — checklist will be available after sync.
        </Text>
      </View>
    );
  }

  if (error || !inspection) {
    return (
      <View className="flex-1 justify-center items-center px-4 bg-gray-50 dark:bg-gray-900">
        <Text className="text-base text-center text-red-600">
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
    scheduled: { bg: 'bg-blue-100 dark:bg-blue-900', text: 'text-blue-700 dark:text-blue-300' },
    in_progress: {
      bg: 'bg-green-100 dark:bg-green-900',
      text: 'text-green-700 dark:text-green-300',
    },
    paused: {
      bg: 'bg-yellow-100 dark:bg-yellow-900',
      text: 'text-yellow-700 dark:text-yellow-300',
    },
    closed: { bg: 'bg-gray-200 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-300' },
  };
  const badge = statusStyles[inspection.status] ?? {
    bg: 'bg-gray-100 dark:bg-gray-700',
    text: 'text-gray-500 dark:text-gray-400',
  };

  return (
    <ScrollView
      className="flex-1 bg-gray-50 dark:bg-gray-900"
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      {/* Header */}
      <View className="px-4 pt-6 pb-4 mb-4 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 shadow-sm">
        <Text className="text-xl font-bold text-gray-900 dark:text-white">{objectName}</Text>
        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Scheduled: {new Date(inspection.scheduledDate).toLocaleDateString()}
        </Text>
        <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          {'Created: '}
          {new Date(inspection.createdAt).toLocaleString([], {
            dateStyle: 'short',
            timeStyle: 'short',
          })}
        </Text>
        <View className="flex-row flex-wrap gap-2 items-center mt-2">
          <View className={`${badge.bg} rounded-full px-2 py-0.5`}>
            <Text className={`${badge.text} text-xs font-medium`}>
              {inspection.status.replace(/_/g, ' ')}
            </Text>
          </View>
          {inspection.approvedAt && (
            <View className="bg-green-100 dark:bg-green-900 rounded-full px-2 py-0.5">
              <Text className="text-xs font-medium text-green-700 dark:text-green-300">
                Approved{approverEmail ? ` by ${approverEmail}` : ''} on{' '}
                {new Date(inspection.approvedAt).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>
        {totalCount > 0 && inspection.status !== 'closed' && (
          <View className="mt-3">
            <View className="flex-row justify-between mb-1">
              <Text className="text-xs text-gray-500 dark:text-gray-400">Progress</Text>
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {ratedCount} / {totalCount} rated
              </Text>
            </View>
            <View className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <View
                className="h-full bg-blue-500 rounded-full"
                style={{ width: `${(ratedCount / totalCount) * 100}%` }}
              />
            </View>
          </View>
        )}
        {inspection.status === 'closed' && inspection.penaltyScore !== null && (
          <View className="p-3 mt-3 bg-red-50 rounded-lg">
            <Text className="mb-2 text-base font-bold text-red-700">
              Penalty Score: {inspection.penaltyScore}
            </Text>
            {inspection.checklistItems
              .filter((ci) => ci.rating === 'bad' && ci.snapshottedWeight !== null)
              .map((ci) => (
                <View key={ci.id} className="flex-row justify-between items-center py-0.5">
                  <Text className="text-sm text-red-600 capitalize">
                    {ci.itemType.replace(/_/g, ' ')}
                  </Text>
                  <Text className="text-sm font-medium text-red-600">-{ci.snapshottedWeight}</Text>
                </View>
              ))}
            {inspection.checklistItems.filter(
              (ci) => ci.rating === 'bad' && ci.snapshottedWeight !== null
            ).length === 0 && <Text className="text-sm text-red-500">No bad-rated items.</Text>}
          </View>
        )}
      </View>

      {/* Checklist Items */}
      <Text className="px-4 mb-3 text-base font-semibold text-gray-700 dark:text-gray-200">
        Checklist Items
      </Text>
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
      <View className="gap-3 mx-4 mt-4 mb-8">
        {inspection.status === 'scheduled' && (
          <Pressable
            className="items-center py-3 bg-blue-600 rounded-lg"
            onPress={() => handleLifecycle('start')}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'start' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="font-semibold text-center text-white">Start Inspection</Text>
            )}
          </Pressable>
        )}
        {inspection.status === 'in_progress' && (
          <>
            <Pressable
              className="items-center py-3 bg-yellow-500 rounded-lg"
              onPress={() => handleLifecycle('pause')}
              disabled={actionLoading !== null}
            >
              {actionLoading === 'pause' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="font-semibold text-center text-white">Pause Inspection</Text>
              )}
            </Pressable>
            <Pressable
              className="items-center py-3 bg-red-600 rounded-lg"
              onPress={handleClose}
              disabled={actionLoading !== null}
            >
              {actionLoading === 'close' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="font-semibold text-center text-white">Close Inspection</Text>
              )}
            </Pressable>
          </>
        )}
        {inspection.status === 'paused' && (
          <Pressable
            className="items-center py-3 bg-blue-600 rounded-lg"
            onPress={() => handleLifecycle('resume')}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'resume' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="font-semibold text-center text-white">Resume Inspection</Text>
            )}
          </Pressable>
        )}
        {inspection.status === 'closed' && !inspection.approvedAt && (
          <Pressable
            className="items-center py-3 bg-blue-600 rounded-lg"
            onPress={handleReopen}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'reopen' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="font-semibold text-center text-white">Reopen Inspection</Text>
            )}
          </Pressable>
        )}
        {inspection.status === 'closed' && userRole === 'admin' && !inspection.approvedAt && (
          <Pressable
            className="items-center py-3 bg-green-600 rounded-lg"
            onPress={handleApprove}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'approve' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="font-semibold text-center text-white">Approve Inspection</Text>
            )}
          </Pressable>
        )}
        {inspection.status === 'closed' && userRole === 'admin' && inspection.approvedAt && (
          <Pressable
            className="items-center py-3 bg-orange-500 rounded-lg"
            onPress={handleUnapprove}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'unapprove' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="font-semibold text-center text-white">Unapprove Inspection</Text>
            )}
          </Pressable>
        )}
      </View>
      {dialogElement}
    </ScrollView>
  );
}
