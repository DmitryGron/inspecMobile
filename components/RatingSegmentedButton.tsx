import { View, Text, Pressable } from 'react-native';
import type { ChecklistRating } from '@/types/api';

interface RatingSegmentedButtonProps {
  value: ChecklistRating | null;
  onChange: (rating: ChecklistRating) => void;
  disabled?: boolean;
}

const RATINGS: { value: ChecklistRating; label: string }[] = [
  { value: 'bad', label: 'Bad' },
  { value: 'good', label: 'Good' },
  { value: 'cant_evaluate', label: "Can't Evaluate" },
];

export default function RatingSegmentedButton({
  value,
  onChange,
  disabled = false,
}: RatingSegmentedButtonProps) {
  return (
    <View className="flex-row rounded-lg overflow-hidden border border-gray-300">
      {RATINGS.map((rating, index) => {
        const isSelected = value === rating.value;
        const isLast = index === RATINGS.length - 1;
        return (
          <Pressable
            key={rating.value}
            className={isSelected ? 'flex-1 py-2 bg-blue-600' : 'flex-1 py-2 bg-white'}
            style={!isLast ? { borderRightWidth: 1, borderRightColor: '#d1d5db' } : undefined}
            onPress={() => !disabled && onChange(rating.value)}
            disabled={disabled}
          >
            <Text
              className={
                isSelected
                  ? 'text-white text-center text-sm font-medium'
                  : 'text-gray-700 text-center text-sm'
              }
            >
              {rating.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
