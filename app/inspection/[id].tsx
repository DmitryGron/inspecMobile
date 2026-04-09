import { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Alert, Pressable } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import axios from 'axios';

import { inspectionsService } from '@/services/inspections.service';
import { useObjectsCache } from '@/hooks/useObjectsCache';
import ChecklistItemCard from '@/components/ChecklistItemCard';
import type { InspectionDetail, ChecklistRating, Photo } from '@/types/api';

export default function InspectionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const inspectionId = Number(id); // CRITICAL: always parse to number
  const navigation = useNavigation();

  const [inspection, setInspection] = useState<InspectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { objectsMap } = useObjectsCache();

  useEffect(() => {
    inspectionsService.getById(inspectionId).then((data) => {
        setInspection(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load inspection');
        setLoading(false);
      });
  }, [inspectionId]);

  useEffect(() => {
    if (inspection) {
      const objName = objectsMap.get(inspection.objectId)?.name ?? 'Inspection';
      navigation.setOptions({ title: objName });
    }
  }, [inspection, objectsMap]);

  async function handleRatingChange(itemId: number, rating: ChecklistRating) {
    if (!inspection) return;
    try {
      await inspectionsService.updateChecklistItem(inspectionId, itemId, { rating });
      // Optimistic update
      setInspection((prev) =>
        prev
          ? {
              ...prev,
              checklistItems: prev.checklistItems.map((ci) =>
                ci.id === itemId ? { ...ci, rating } : ci,
              ),
            }
          : prev,
      );
    } catch {
      Alert.alert('Error', 'Failed to update rating.');
    }
  }

  async function handleCommentChange(itemId: number, comment: string) {
    if (!inspection) return;
    try {
      await inspectionsService.updateChecklistItem(inspectionId, itemId, {
        comment: comment || null,
      });
      setInspection((prev) =>
        prev
          ? {
              ...prev,
              checklistItems: prev.checklistItems.map((ci) =>
                ci.id === itemId ? { ...ci, comment: comment || null } : ci,
              ),
            }
          : prev,
      );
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
              ci.id === itemId ? { ...ci, photos: newPhotos } : ci,
            ),
          }
        : prev,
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
            try {
              const updated = await inspectionsService.close(inspectionId);
              setInspection((prev) =>
                prev
                  ? {
                      ...prev,
                      status: updated.status,
                      penaltyScore: updated.penaltyScore,
                      closedAt: updated.closedAt,
                    }
                  : prev,
              );
            } catch (err) {
              if (axios.isAxiosError(err) && err.response?.status === 409) {
                Alert.alert('Already Closed', 'This inspection is already closed.');
              } else {
                Alert.alert('Error', 'Failed to close inspection.');
              }
            }
          },
        },
      ],
    );
  }

  async function handleReopen() {
    try {
      const updated = await inspectionsService.reopen(inspectionId);
      setInspection((prev) =>
        prev
          ? {
              ...prev,
              status: updated.status,
              penaltyScore: updated.penaltyScore,
              closedAt: updated.closedAt,
            }
          : prev,
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        Alert.alert('Not Closed', 'This inspection is not currently closed.');
      } else {
        Alert.alert('Error', 'Failed to reopen inspection.');
      }
    }
  }

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (error || !inspection) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center px-4">
        <Text className="text-red-600 text-base text-center">{error ?? 'Inspection not found'}</Text>
      </View>
    );
  }

  const objectName = objectsMap.get(inspection.objectId)?.name ?? 'Unknown';

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ paddingBottom: 32 }}>
      {/* Header */}
      <View className="bg-white px-4 pt-6 pb-4 mb-4 shadow-sm border-b border-gray-100">
        <Text className="text-xl font-bold text-gray-900">{objectName}</Text>
        <Text className="text-sm text-gray-500 mt-1">
          Scheduled: {new Date(inspection.scheduledDate).toLocaleDateString()}
        </Text>
        <View className="flex-row items-center mt-2">
          <View
            className={
              inspection.status === 'open'
                ? 'bg-green-100 rounded-full px-2 py-0.5'
                : 'bg-gray-200 rounded-full px-2 py-0.5'
            }
          >
            <Text
              className={
                inspection.status === 'open'
                  ? 'text-green-700 text-xs font-medium'
                  : 'text-gray-600 text-xs font-medium'
              }
            >
              {inspection.status}
            </Text>
          </View>
        </View>
        {inspection.status === 'closed' && inspection.penaltyScore !== null && (
          <View className="bg-red-50 rounded-lg p-3 mt-3">
            <Text className="text-red-700 font-semibold">
              Penalty Score: {inspection.penaltyScore}
            </Text>
          </View>
        )}
      </View>

      {/* Checklist Items */}
      <Text className="text-base font-semibold text-gray-700 px-4 mb-3">Checklist Items</Text>
      {inspection.checklistItems.map((item) => (
        <ChecklistItemCard
          key={item.id}
          item={item}
          inspectionId={inspectionId}
          onRatingChange={handleRatingChange}
          onCommentChange={handleCommentChange}
          onPhotosUpdated={handlePhotosUpdated}
          disabled={inspection.status === 'closed'}
        />
      ))}

      {/* Close / Reopen Button */}
      {inspection.status === 'open' ? (
        <Pressable
          className="bg-red-600 rounded-lg py-3 mx-4 mt-4 mb-8"
          onPress={handleClose}
        >
          <Text className="text-white text-center font-semibold">Close Inspection</Text>
        </Pressable>
      ) : (
        <Pressable
          className="bg-blue-600 rounded-lg py-3 mx-4 mt-4 mb-8"
          onPress={handleReopen}
        >
          <Text className="text-white text-center font-semibold">Reopen Inspection</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}
