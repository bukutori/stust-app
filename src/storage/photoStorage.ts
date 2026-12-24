import * as FileSystem from 'expo-file-system/legacy';
import { CapturedPhoto } from '../screens/BackpackScreen';

const memoryPhotosByUser: Record<string, CapturedPhoto[]> = {};

function sanitizeUserKey(userId: string): string {
  const cleaned = userId.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned || 'guest';
}

function getPhotosDirUri(userId: string): string {
  const safeKey = sanitizeUserKey(userId);
  return `${FileSystem.documentDirectory}stust_photos_${safeKey}/`;
}

function getPhotosManifestUri(userId: string): string {
  const safeKey = sanitizeUserKey(userId);
  return `${FileSystem.documentDirectory}stust_photos_${safeKey}.json`;
}

async function ensurePhotosDir(userId: string): Promise<string | null> {
  if (!FileSystem.documentDirectory) return null;
  const dirUri = getPhotosDirUri(userId);
  try {
    const info = await FileSystem.getInfoAsync(dirUri);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(dirUri, { intermediates: true });
    }
    return dirUri;
  } catch {
    return null;
  }
}

async function writePhotosManifest(
  userId: string,
  photos: CapturedPhoto[]
): Promise<void> {
  const safeKey = sanitizeUserKey(userId);
  memoryPhotosByUser[safeKey] = [...photos];

  if (!FileSystem.documentDirectory) return;
  try {
    await FileSystem.writeAsStringAsync(
      getPhotosManifestUri(safeKey),
      JSON.stringify(photos)
    );
  } catch {
    // 寫入失敗時保留記憶體狀態
  }
}

export const photoStorage = {
  async transferUserPhotos(oldUserId: string, newUserId: string): Promise<void> {
    const newSafeKey = sanitizeUserKey(newUserId);
    const photos = await this.loadUserPhotos(oldUserId);
    memoryPhotosByUser[newSafeKey] = [...photos];
    await writePhotosManifest(newUserId, photos);
  },
  async loadUserPhotos(userId: string): Promise<CapturedPhoto[]> {
    const safeKey = sanitizeUserKey(userId);
    const fallback = memoryPhotosByUser[safeKey] ?? [];

    if (!FileSystem.documentDirectory) {
      return [...fallback];
    }

    try {
      const manifestUri = getPhotosManifestUri(safeKey);
      const info = await FileSystem.getInfoAsync(manifestUri);
      if (!info.exists) {
        return [...fallback];
      }

      const raw = await FileSystem.readAsStringAsync(manifestUri);
      if (!raw) return [...fallback];

      const parsed = JSON.parse(raw) as CapturedPhoto[];
      if (!Array.isArray(parsed)) return [...fallback];

      const validPhotos = parsed.filter((item) => Boolean(item && item.uri));
      memoryPhotosByUser[safeKey] = [...validPhotos];
      return [...validPhotos];
    } catch {
      return [...fallback];
    }
  },

  async saveCapturedPhoto(
    userId: string,
    tempUri: string,
    photoIndex: number,
    capturedAt: string
  ): Promise<CapturedPhoto[]> {
    const safeKey = sanitizeUserKey(userId);
    const currentList =
      memoryPhotosByUser[safeKey] ?? (await this.loadUserPhotos(userId));

    const id = `photo_${Date.now()}_${photoIndex}`;
    const title = `校園快照 #${String(photoIndex).padStart(2, '0')}`;

    let finalUri = tempUri;
    const dirUri = await ensurePhotosDir(userId);
    if (dirUri) {
      const extMatch = tempUri.match(/\.(jpg|jpeg|png|webp)(\?.*)?$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
      const destUri = `${dirUri}${id}.${ext}`;
      try {
        await FileSystem.copyAsync({ from: tempUri, to: destUri });
        finalUri = destUri;
      } catch {
        // 若複製失敗，退回使用原本的 tempUri
      }
    }

    const newPhoto: CapturedPhoto = {
      id,
      title,
      uri: finalUri,
      capturedAt,
    };

    const updatedList = [newPhoto, ...currentList];
    await writePhotosManifest(userId, updatedList);
    return updatedList;
  },

  async deleteCapturedPhoto(
    userId: string,
    photoId: string
  ): Promise<CapturedPhoto[]> {
    const safeKey = sanitizeUserKey(userId);
    const currentList =
      memoryPhotosByUser[safeKey] ?? (await this.loadUserPhotos(userId));
    const targetPhoto = currentList.find((photo) => photo.id === photoId);
    const updatedList = currentList.filter((photo) => photo.id !== photoId);

    if (!targetPhoto) {
      return [...currentList];
    }

    if (!FileSystem.documentDirectory) {
      memoryPhotosByUser[safeKey] = [...updatedList];
      return updatedList;
    }

    await FileSystem.writeAsStringAsync(
      getPhotosManifestUri(safeKey),
      JSON.stringify(updatedList)
    );
    memoryPhotosByUser[safeKey] = [...updatedList];

    const photosDirUri = getPhotosDirUri(safeKey);
    if (targetPhoto.uri.startsWith(photosDirUri)) {
      try {
        await FileSystem.deleteAsync(targetPhoto.uri, { idempotent: true });
      } catch (error) {
        console.error('刪除照片檔案失敗：', error);
      }
    }

    return updatedList;
  },
};