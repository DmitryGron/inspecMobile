import { Pressable, View, Text } from 'react-native';
import type { Inspection } from '@/types/api';

interface InspectionCardProps {
  inspection: Inspection;
  objectName: string;
  onPress: (inspection: Inspection) => void;
}

export default function InspectionCard({ inspection, objectName, onPress }: InspectionCardProps) {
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
        {inspection.status === 'closed' && inspection.penaltyScore !== null && (
          <Text className="text-red-600 text-sm font-medium ml-2">
            Penalty: {inspection.penaltyScore}
          </Text>
        )}
      </View>
    </Pressable>
  );
}
