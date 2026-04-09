import { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';

import { inspectionsService } from '@/services/inspections.service';
import { useObjectsCache } from '@/hooks/useObjectsCache';
import ChecklistItemCard from '@/components/ChecklistItemCard';
import type { InspectionDetail, ChecklistRating } from '@/types/api';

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
          onRatingChange={handleRatingChange}
          onCommentChange={handleCommentChange}
          disabled={inspection.status === 'closed'}
        />
      ))}
    </ScrollView>
  );
}
