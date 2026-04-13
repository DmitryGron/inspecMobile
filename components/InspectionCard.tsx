import { Pressable, View, Text, type StyleProp, type ViewStyle } from 'react-native';

import type { Inspection } from '@/types/api';

interface InspectionCardProps {
  inspection: Inspection;
  objectName: string;
  onPress: (inspection: Inspection) => void;
  createdByName?: string;
  style?: StyleProp<ViewStyle>;
  noPress?: boolean;
}

export default function InspectionCard({
  inspection,
  objectName,
  onPress,
  createdByName,
  style,
  noPress,
}: InspectionCardProps) {
  const statusStyles: Record<string, { bg: string; text: string; accent: string }> = {
    scheduled: { bg: 'bg-blue-100', text: 'text-blue-700', accent: '#2563eb' },
    in_progress: { bg: 'bg-green-100', text: 'text-green-700', accent: '#16a34a' },
    paused: { bg: 'bg-yellow-100', text: 'text-yellow-700', accent: '#ca8a04' },
    closed: { bg: 'bg-gray-200', text: 'text-gray-600', accent: '#6b7280' },
  };
  const badge = statusStyles[inspection.status] ?? { bg: 'bg-gray-100', text: 'text-gray-500', accent: '#9ca3af' };

  const content = (
    <>
      <Text className="text-lg font-semibold text-gray-900">{objectName}</Text>
      {createdByName && <Text className="text-sm text-gray-500 mt-0.5">{createdByName}</Text>}
      <Text className="text-sm text-gray-400 mt-1">
        Scheduled: {new Date(inspection.scheduledDate).toLocaleDateString()}
      </Text>
      <View className="flex-row items-center mt-2 flex-wrap gap-y-1">
        <View className={`${badge.bg} rounded-full px-2 py-0.5`}>
          <Text className={`${badge.text} text-xs font-medium`}>
            {inspection.status.replace(/_/g, ' ')}
          </Text>
        </View>
        {inspection.status === 'closed' && inspection.penaltyScore !== null && (
          <Text className="text-red-600 text-sm font-medium ml-2">
            Penalty: {inspection.penaltyScore}
          </Text>
        )}
        {inspection.status === 'closed' && inspection.approvedAt && (
          <View className="bg-green-100 rounded-full px-2 py-0.5 ml-2">
            <Text className="text-green-700 text-xs font-medium">Approved</Text>
          </View>
        )}
        {inspection.status === 'closed' && !inspection.approvedAt && (
          <View className="bg-yellow-100 rounded-full px-2 py-0.5 ml-2">
            <Text className="text-yellow-700 text-xs font-medium">Pending Approval</Text>
          </View>
        )}
      </View>
    </>
  );

  if (noPress) {
    return (
      <View
        className="bg-white rounded-lg p-4 mb-3 mx-4 shadow-sm border border-gray-100"
        style={[{ borderLeftWidth: 4, borderLeftColor: badge.accent }, style]}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      className="bg-white rounded-lg p-4 mb-3 mx-4 shadow-sm border border-gray-100"
      style={[{ borderLeftWidth: 4, borderLeftColor: badge.accent }, style]}
      onPress={() => onPress(inspection)}
    >
      {content}
    </Pressable>
  );
}
