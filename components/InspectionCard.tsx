import { Pressable, View, Text } from 'react-native';
import type { Inspection } from '@/types/api';

interface InspectionCardProps {
  inspection: Inspection;
  objectName: string;
  onPress: (inspection: Inspection) => void;
}

export default function InspectionCard({ inspection, objectName, onPress }: InspectionCardProps) {
  const statusStyles: Record<string, { bg: string; text: string }> = {
    scheduled:   { bg: 'bg-blue-100',   text: 'text-blue-700' },
    in_progress: { bg: 'bg-green-100',  text: 'text-green-700' },
    paused:      { bg: 'bg-yellow-100', text: 'text-yellow-700' },
    closed:      { bg: 'bg-gray-200',   text: 'text-gray-600' },
  };
  const badge = statusStyles[inspection.status] ?? { bg: 'bg-gray-100', text: 'text-gray-500' };

  return (
    <Pressable
      className="bg-white rounded-lg p-4 mb-3 mx-4 shadow-sm border border-gray-100"
      onPress={() => onPress(inspection)}
    >
      <Text className="text-lg font-semibold text-gray-900">{objectName}</Text>
      <Text className="text-sm text-gray-500 mt-1">
        Scheduled: {new Date(inspection.scheduledDate).toLocaleDateString()}
      </Text>
      <View className="flex-row items-center mt-2">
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
      </View>
    </Pressable>
  );
}
