import { Pressable, View, Text } from 'react-native';

import type { InspectionObject } from '@/types/api';

interface ObjectCardProps {
  object: InspectionObject;
  onPress: (object: InspectionObject) => void;
}

export default function ObjectCard({ object, onPress }: ObjectCardProps) {
  return (
    <Pressable
      className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-3 mx-4 shadow-sm border border-gray-100 dark:border-gray-700"
      style={{ borderLeftWidth: 4, borderLeftColor: '#2563eb' }}
      onPress={() => onPress(object)}
    >
      <Text className="text-lg font-semibold text-gray-900 dark:text-white">{object.name}</Text>
      <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">{object.address}</Text>
      <View className="bg-blue-100 rounded-full px-2 py-0.5 self-start mt-2">
        <Text className="text-blue-700 text-xs font-medium">{object.type}</Text>
      </View>
      {!object.isActive && (
        <View className="bg-red-100 rounded-full px-2 py-0.5 self-start mt-1">
          <Text className="text-red-700 text-xs font-medium">Inactive</Text>
        </View>
      )}
    </Pressable>
  );
}
