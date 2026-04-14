import {
  Pressable,
  View,
  Text,
  type StyleProp,
  type ViewStyle,
  type LayoutChangeEvent,
} from 'react-native';

import { useTranslation } from '@/hooks/useTranslation';
import type { Inspection } from '@/types/api';

interface InspectionCardProps {
  inspection: Inspection;
  objectName: string;
  onPress: (inspection: Inspection) => void;
  createdByName?: string;
  style?: StyleProp<ViewStyle>;
  onLayout?: (e: LayoutChangeEvent) => void;
}

export default function InspectionCard({
  inspection,
  objectName,
  onPress,
  createdByName,
  style,
  onLayout,
}: InspectionCardProps) {
  const { t } = useTranslation();

  const statusStyles: Record<string, { bg: string; text: string; accent: string }> = {
    scheduled: { bg: 'bg-blue-100', text: 'text-blue-700', accent: '#2563eb' },
    in_progress: { bg: 'bg-green-100', text: 'text-green-700', accent: '#16a34a' },
    paused: { bg: 'bg-yellow-100', text: 'text-yellow-700', accent: '#ca8a04' },
    closed: { bg: 'bg-gray-200', text: 'text-gray-600', accent: '#6b7280' },
  };
  const badge = statusStyles[inspection.status] ?? {
    bg: 'bg-gray-100',
    text: 'text-gray-500',
    accent: '#9ca3af',
  };

  return (
    <Pressable
      className="bg-white rounded-lg p-4 mb-3 shadow-sm border border-gray-100"
      style={[
        { marginLeft: 16, marginRight: 16, borderLeftWidth: 4, borderLeftColor: badge.accent },
        style,
      ]}
      onPress={() => onPress(inspection)}
      onLayout={onLayout}
    >
      <View className="flex-row items-baseline gap-2">
        <Text className="text-lg font-semibold text-gray-900">{objectName}</Text>
        <Text className="text-xs text-gray-400">#{inspection.id}</Text>
      </View>
      {createdByName && <Text className="text-sm text-gray-500 mt-0.5">{createdByName}</Text>}
      <Text className="text-sm text-gray-400 mt-1">
        {t('inspectionCard.scheduled', {
          date: new Date(inspection.scheduledDate).toLocaleDateString(),
        })}
      </Text>
      <View className="flex-row items-center mt-2 flex-wrap gap-y-1">
        <View className={`${badge.bg} rounded-full px-2 py-0.5`}>
          <Text className={`${badge.text} text-xs font-medium`}>
            {inspection.status.replace(/_/g, ' ')}
          </Text>
        </View>
        {inspection.status === 'closed' && inspection.penaltyScore !== null && (
          <Text className="text-red-600 text-sm font-medium ml-2">
            {t('inspectionCard.penalty', { score: inspection.penaltyScore })}
          </Text>
        )}
        {inspection.status === 'closed' && inspection.approvedAt && (
          <View className="bg-green-100 rounded-full px-2 py-0.5 ml-2">
            <Text className="text-green-700 text-xs font-medium">
              {t('inspectionCard.approved')}
            </Text>
          </View>
        )}
        {inspection.status === 'closed' && !inspection.approvedAt && (
          <View className="bg-yellow-100 rounded-full px-2 py-0.5 ml-2">
            <Text className="text-yellow-700 text-xs font-medium">
              {t('inspectionCard.pendingApproval')}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}
