import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useColorScheme } from 'nativewind';
import { View, Text, Pressable } from 'react-native';

import type { ChecklistRating } from '@/types/api';

interface RatingSegmentedButtonProps {
  value: ChecklistRating | null;
  onChange: (rating: ChecklistRating) => void;
  disabled?: boolean;
}

const RATINGS: {
  value: ChecklistRating;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  selectedBg: string;
  selectedText: string;
  selectedColor: string;
}[] = [
  {
    value: 'bad',
    label: 'Bad',
    icon: 'close-circle',
    selectedBg: 'bg-red-500',
    selectedText: 'text-white',
    selectedColor: '#fff',
  },
  {
    value: 'good',
    label: 'Good',
    icon: 'checkmark-circle',
    selectedBg: 'bg-green-500',
    selectedText: 'text-white',
    selectedColor: '#fff',
  },
  {
    value: 'cant_evaluate',
    label: "Can't Evaluate",
    icon: 'help-circle',
    selectedBg: 'bg-gray-500',
    selectedText: 'text-white',
    selectedColor: '#fff',
  },
];

export default function RatingSegmentedButton({
  value,
  onChange,
  disabled = false,
}: RatingSegmentedButtonProps) {
  const { colorScheme } = useColorScheme();
  return (
    <View className="flex-row rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
      {RATINGS.map((rating, index) => {
        const isSelected = value === rating.value;
        const isLast = index === RATINGS.length - 1;
        return (
          <Pressable
            key={rating.value}
            className={`flex-1 py-2 items-center ${isSelected ? rating.selectedBg : 'bg-white dark:bg-gray-800'}`}
            style={
              !isLast
                ? {
                    borderRightWidth: 1,
                    borderRightColor: colorScheme === 'dark' ? '#4b5563' : '#d1d5db',
                  }
                : undefined
            }
            onPress={() => {
              if (disabled) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onChange(rating.value);
            }}
            disabled={disabled}
          >
            <Ionicons
              name={rating.icon}
              size={18}
              color={isSelected ? rating.selectedColor : '#9ca3af'}
            />
            <Text
              className={`text-xs mt-0.5 font-medium ${isSelected ? rating.selectedText : 'text-gray-500 dark:text-gray-400'}`}
            >
              {rating.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
