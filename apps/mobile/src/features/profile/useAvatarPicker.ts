import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert } from 'react-native';
import { errorMessage } from '../../api/client';
import { api } from '../../api/endpoints';
import { useAuth } from '../../state/AuthProvider';
import { validateAvatarAsset } from './avatarValidation';

export {
  inferImageMime,
  validateAvatarAsset,
  type AvatarValidationResult,
} from './avatarValidation';

async function resolveFileSize(
  uri: string,
  reportedSize?: number | null,
): Promise<number | undefined> {
  if (typeof reportedSize === 'number' && reportedSize > 0) return reportedSize;
  try {
    const res = await fetch(uri);
    const blob = await res.blob();
    return typeof blob.size === 'number' && blob.size > 0 ? blob.size : undefined;
  } catch {
    return undefined;
  }
}

export function useAvatarPicker() {
  const { setUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  async function pickAndUpload() {
    setAvatarError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      const msg = 'Allow photo library access in your phone settings to set a profile picture.';
      setAvatarError(msg);
      Alert.alert('Photo access needed', msg);
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return null;

    const asset = result.assets[0];
    setUploading(true);
    try {
      const sizeBytes = await resolveFileSize(asset.uri, asset.fileSize);
      const checked = validateAvatarAsset({
        mimeType: asset.mimeType,
        fileSize: sizeBytes,
        filename: asset.fileName,
        uri: asset.uri,
      });
      if (!checked.ok) {
        setAvatarError(checked.error);
        Alert.alert('Photo cannot be used', checked.error);
        return null;
      }

      const updated = await api.users.uploadAvatar({
        uri: asset.uri,
        mimeType: checked.mimeType,
        filename: checked.filename,
        sizeBytes,
      });
      setUser(updated);
      return updated;
    } catch (err) {
      const msg = errorMessage(err, 'Could not update your profile photo.');
      setAvatarError(msg);
      Alert.alert('Upload failed', msg);
      return null;
    } finally {
      setUploading(false);
    }
  }

  async function removeAvatar() {
    setAvatarError(null);
    setUploading(true);
    try {
      const updated = await api.users.updateMe({ imageUrl: null });
      setUser(updated);
      return updated;
    } catch (err) {
      const msg = errorMessage(err, 'Could not remove your profile photo.');
      setAvatarError(msg);
      Alert.alert('Could not remove photo', msg);
      return null;
    } finally {
      setUploading(false);
    }
  }

  function openPhotoActions(hasPhoto: boolean) {
    if (uploading) return;
    if (!hasPhoto) {
      void pickAndUpload();
      return;
    }
    Alert.alert('Profile photo', 'Choose an option (JPG, PNG, or WebP up to 5 MB).', [
      { text: 'Choose new photo', onPress: () => void pickAndUpload() },
      { text: 'Remove photo', style: 'destructive', onPress: () => void removeAvatar() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return {
    uploading,
    avatarError,
    pickAndUpload,
    removeAvatar,
    openPhotoActions,
  };
}
