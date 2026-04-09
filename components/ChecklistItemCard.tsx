import { View, Text, TextInput, Image } from 'react-native';
import type { ChecklistItemWithPhotos, ChecklistRating, ChecklistItemType } from '@/types/api';
import RatingSegmentedButton from '@/components/RatingSegmentedButton';

interface ChecklistItemCardProps {
  item: ChecklistItemWithPhotos;
  onRatingChange: (itemId: number, rating: ChecklistRating) => void;
  onCommentChange: (itemId: number, comment: string) => void;
  disabled?: boolean;
}

const ITEM_TYPE_LABELS: Record<ChecklistItemType, string> = {
  personal_hygiene: 'Personal Hygiene',
  product_expiration: 'Product Expiration Date',
  portion_standard: 'Portion Standard',
};

export default function ChecklistItemCard({
  item,
  onRatingChange,
  onCommentChange,
  disabled = false,
}: ChecklistItemCardProps) {
  return (
    <View className="bg-white rounded-lg p-4 mb-3 mx-4 shadow-sm border border-gray-100">
      <Text className="text-base font-semibold text-gray-900 mb-3">
        {ITEM_TYPE_LABELS[item.itemType]}
      </Text>
      <RatingSegmentedButton
        value={item.rating}
        onChange={(r) => onRatingChange(item.id, r)}
        disabled={disabled}
      />
      <TextInput
        className="border border-gray-300 rounded-lg p-3 mt-3 text-gray-900"
        placeholder="Add comment..."
        defaultValue={item.comment ?? ''}
        onEndEditing={(e) => onCommentChange(item.id, e.nativeEvent.text)}
        multiline
        editable={!disabled}
      />
      {item.photos.length > 0 && (
        <View className="flex-row mt-3">
          {item.photos.map((p) => (
            <Image key={p.id} source={{ uri: p.url }} className="w-16 h-16 rounded mr-2" />
          ))}
        </View>
      )}
    </View>
  );
}
