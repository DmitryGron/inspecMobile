import { useState } from 'react';
import { View, Text, TextInput } from 'react-native';

import PhotoRow from '@/components/PhotoRow';
import RatingSegmentedButton from '@/components/RatingSegmentedButton';
import type {
  ChecklistItemWithPhotos,
  ChecklistRating,
  ChecklistItemType,
  Photo,
} from '@/types/api';

interface ChecklistItemCardProps {
  item: ChecklistItemWithPhotos;
  inspectionId: number;
  localInspectionRef?: string | null;
  onRatingChange: (itemId: number, rating: ChecklistRating) => void;
  onCommentChange: (itemId: number, comment: string) => void;
  onPhotosUpdated: (itemId: number, photos: Photo[]) => void;
  disabled?: boolean;
}

const ITEM_TYPE_LABELS: Record<string, string> = {
  personal_hygiene: 'Personal Hygiene',
  product_expiration: 'Product Expiration Date',
  portion_standard: 'Portion Standard',
};

function formatItemTypeLabel(itemType: ChecklistItemType): string {
  return (
    ITEM_TYPE_LABELS[itemType] ??
    itemType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

const COMMENT_MAX = 2000;

export default function ChecklistItemCard({
  item,
  inspectionId,
  localInspectionRef,
  onRatingChange,
  onCommentChange,
  onPhotosUpdated,
  disabled = false,
}: ChecklistItemCardProps) {
  const [commentLength, setCommentLength] = useState(item.comment?.length ?? 0);

  return (
    <View
      className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-3 mx-4 shadow-sm border border-gray-100 dark:border-gray-700"
      style={{ borderLeftWidth: 4, borderLeftColor: '#3b82f6' }}
    >
      <Text className="text-base font-semibold text-gray-900 dark:text-white mb-3">
        {formatItemTypeLabel(item.itemType)}
      </Text>
      <RatingSegmentedButton
        value={item.rating}
        onChange={(r) => onRatingChange(item.id, r)}
        disabled={disabled}
      />
      {disabled ? (
        <Text className="border border-gray-200 dark:border-gray-600 rounded-lg p-3 mt-3 text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 min-h-[44px]">
          {item.comment ?? ''}
        </Text>
      ) : (
        <>
          <TextInput
            className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 mt-3 text-gray-900 dark:text-white"
            placeholder="Add comment..."
            defaultValue={item.comment ?? ''}
            onChangeText={(text) => setCommentLength(text.length)}
            onEndEditing={(e) => onCommentChange(item.id, e.nativeEvent.text)}
            multiline
            maxLength={COMMENT_MAX}
          />
          <Text
            className={`text-xs mt-1 text-right ${commentLength >= COMMENT_MAX ? 'text-red-500' : 'text-gray-400 dark:text-gray-500'}`}
          >
            {commentLength}/{COMMENT_MAX}
          </Text>
        </>
      )}
      <PhotoRow
        photos={item.photos}
        inspectionId={inspectionId}
        localInspectionRef={localInspectionRef}
        itemId={item.id}
        onPhotosUpdated={(newPhotos) => onPhotosUpdated(item.id, newPhotos)}
        disabled={disabled}
      />
    </View>
  );
}
