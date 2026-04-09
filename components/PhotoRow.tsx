import { useState } from 'react';
import {
  View,
  ScrollView,
  Image,
  Pressable,
  Alert,
  ActionSheetIOS,
  Platform,
  ActivityIndicator,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { photosService } from '@/services/photos.service';
import type { Photo } from '@/types/api';

interface PhotoRowProps {
  photos: Photo[];
  inspectionId: number;
  itemId: number;
  onPhotosUpdated: (newPhotos: Photo[]) => void;
  disabled?: boolean;
}

export default function PhotoRow({
  photos,
  inspectionId,
  itemId,
  onPhotosUpdated,
  disabled = false,
}: PhotoRowProps) {
  const [uploading, setUploading] = useState(false);

  async function uploadPhoto(uri: string) {
    setUploading(true);
    try {
      const { photos: newPhotos } = await photosService.upload(inspectionId, itemId, uri);
      onPhotosUpdated(newPhotos);
    } catch {
      Alert.alert('Upload Failed', 'Could not upload photo. Please try again.');
    } finally {
      setUploading(false);
    }
  }

  async function launchCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera access is needed to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]) {
      await uploadPhoto(result.assets[0].uri);
    }
  }

  async function launchLibrary() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]) {
      await uploadPhoto(result.assets[0].uri);
    }
  }

  function handleAddPhoto() {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Take Photo', 'Choose from Library'],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) launchCamera();
          if (buttonIndex === 2) launchLibrary();
        },
      );
    } else {
      // Android: use Alert.alert with buttons
      Alert.alert('Add Photo', 'Choose an option', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: () => launchCamera() },
        { text: 'Choose from Library', onPress: () => launchLibrary() },
      ]);
    }
  }

  return (
    <View className="mt-3">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
        {photos.map((photo) => (
          <Image
            key={photo.id}
            source={{ uri: photo.url }}
            className="w-16 h-16 rounded mr-2"
          />
        ))}
        {!disabled && (
          <Pressable
            className="w-16 h-16 rounded bg-gray-100 border border-dashed border-gray-300 items-center justify-center mr-2"
            onPress={handleAddPhoto}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator size="small" color="#6b7280" />
            ) : (
              <Ionicons name="camera-outline" size={24} color="#6b7280" />
            )}
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
