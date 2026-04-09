import { View, Text, TextInput } from 'react-native';
import type { ChecklistItemWithPhotos, ChecklistRating, ChecklistItemType, Photo } from '@/types/api';
import RatingSegmentedButton from '@/components/RatingSegmentedButton';
import PhotoRow from '@/components/PhotoRow';

interface ChecklistItemCardProps {
  item: ChecklistItemWithPhotos;
  inspectionId: number;
  onRatingChange: (itemId: number, rating: ChecklistRating) => void;
  onCommentChange: (itemId: number, comment: string) => void;
  onPhotosUpdated: (itemId: number, photos: Photo[]) => void;
  disabled?: boolean;
}

const ITEM_TYPE_LABELS: Record<ChecklistItemType, string> = {
  personal_hygiene: 'Personal Hygiene',
  product_expiration: 'Product Expiration Date',
  portion_standard: 'Portion Standard',
};

export default function ChecklistItemCard({
  item,
  inspectionId,
  onRatingChange,
  onCommentChange,
  onPhotosUpdated,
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
      <PhotoRow
        photos={item.photos}
        inspectionId={inspectionId}
        itemId={item.id}
        onPhotosUpdated={(newPhotos) => onPhotosUpdated(item.id, newPhotos)}
        disabled={disabled}
      />
    </View>
  );
}
