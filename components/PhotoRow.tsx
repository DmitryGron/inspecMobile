import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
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
  Modal,
  SafeAreaView,
} from 'react-native';

import { useDialog } from '@/components/ConfirmDialog';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { photosService } from '@/services/photos.service';
import { useQueueStore } from '@/store';
import type { Photo } from '@/types/api';

// Backend builds photo URLs from its own BASE_URL env var, which may differ from the
// address the mobile app actually uses (EXPO_PUBLIC_API_URL). Swap the origin so the
// device always fetches photos from the same host it uses for API calls.
function resolvePhotoUrl(url: string): string {
  const apiBase = process.env.EXPO_PUBLIC_API_URL ?? '';
  try {
    const { pathname } = new URL(url);
    return `${apiBase}${pathname}`;
  } catch {
    return url;
  }
}

interface PhotoRowProps {
  photos: Photo[];
  inspectionId: number;
  localInspectionRef?: string | null;
  itemId: number;
  onPhotosUpdated: (newPhotos: Photo[]) => void;
  disabled?: boolean;
}

export default function PhotoRow({
  photos,
  inspectionId,
  localInspectionRef,
  itemId,
  onPhotosUpdated,
  disabled = false,
}: PhotoRowProps) {
  const [uploading, setUploading] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const { isOnline } = useNetworkStatus();
  const enqueue = useQueueStore((s) => s.enqueue);
  const { alertDialog, confirmDialog, dialogElement } = useDialog();

  async function uploadPhoto(uri: string) {
    if (!isOnline) {
      enqueue({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2),
        type: 'UPLOAD_PHOTO',
        payload: {
          inspectionId: localInspectionRef ? null : inspectionId,
          localInspectionRef: localInspectionRef ?? null,
          itemId,
          localFileUri: uri,
        },
      });
      alertDialog('Photo Queued', "You're offline. The photo will upload when you reconnect.");
      return;
    }
    setUploading(true);
    try {
      const { photos: newPhotos } = await photosService.upload(inspectionId, itemId, uri);
      onPhotosUpdated(newPhotos);
    } catch {
      alertDialog('Upload Failed', 'Could not upload photo. Please try again.');
    } finally {
      setUploading(false);
    }
  }

  async function launchCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      alertDialog('Permission Required', 'Camera access is needed to take photos.');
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
        }
      );
    } else {
      Alert.alert('Add Photo', 'Choose an option', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: () => launchCamera() },
        { text: 'Choose from Library', onPress: () => launchLibrary() },
      ]);
    }
  }

  function handleLongPress(photo: Photo, index: number) {
    if (disabled) return;
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'View Photo', 'Delete Photo'],
          cancelButtonIndex: 0,
          destructiveButtonIndex: 2,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) setViewerIndex(index);
          if (buttonIndex === 2) confirmDelete(photo);
        }
      );
    } else {
      Alert.alert('Photo', undefined, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'View Photo', onPress: () => setViewerIndex(index) },
        { text: 'Delete Photo', style: 'destructive', onPress: () => confirmDelete(photo) },
      ]);
    }
  }

  async function confirmDelete(photo: Photo) {
    const yes = await confirmDialog('Delete Photo', 'Remove this photo?', 'Delete');
    if (!yes) return;
    try {
      await photosService.delete(inspectionId, itemId, photo.id);
      onPhotosUpdated(photos.filter((p) => p.id !== photo.id));
    } catch {
      alertDialog('Error', 'Failed to delete photo.');
    }
  }

  return (
    <View className="mt-3">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
        {photos.map((photo, index) => (
          <Pressable
            key={photo.id}
            onPress={() => setViewerIndex(index)}
            onLongPress={() => handleLongPress(photo, index)}
          >
            <Image
              source={{ uri: resolvePhotoUrl(photo.url) }}
              className="w-16 h-16 rounded mr-2"
            />
          </Pressable>
        ))}
        {!disabled && (
          <Pressable
            className="w-16 h-16 rounded bg-gray-100 dark:bg-gray-700 border border-dashed border-gray-300 items-center justify-center mr-2"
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

      <Modal
        visible={viewerIndex !== null}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setViewerIndex(null)}
      >
        <SafeAreaView className="flex-1 bg-black">
          <Pressable
            className="absolute top-12 right-4 z-10 p-2"
            onPress={() => setViewerIndex(null)}
          >
            <Ionicons name="close" size={30} color="#ffffff" />
          </Pressable>

          {viewerIndex !== null && photos[viewerIndex] && (
            <View className="flex-1 items-center justify-center">
              <Image
                source={{ uri: resolvePhotoUrl(photos[viewerIndex].url) }}
                className="w-full"
                style={{ height: '80%' }}
                resizeMode="contain"
              />
            </View>
          )}

          {photos.length > 1 && viewerIndex !== null && (
            <View className="flex-row justify-center items-center pb-8 gap-6">
              <Pressable
                onPress={() => setViewerIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                disabled={viewerIndex === 0}
              >
                <Ionicons
                  name="chevron-back"
                  size={32}
                  color={viewerIndex === 0 ? '#4b5563' : '#ffffff'}
                />
              </Pressable>
              <Ionicons name="ellipse" size={8} color="#9ca3af" />
              <Pressable
                onPress={() =>
                  setViewerIndex((i) => (i !== null && i < photos.length - 1 ? i + 1 : i))
                }
                disabled={viewerIndex === photos.length - 1}
              >
                <Ionicons
                  name="chevron-forward"
                  size={32}
                  color={viewerIndex === photos.length - 1 ? '#4b5563' : '#ffffff'}
                />
              </Pressable>
            </View>
          )}
        </SafeAreaView>
      </Modal>
      {dialogElement}
    </View>
  );
}
