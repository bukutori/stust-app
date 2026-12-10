import * as FileSystem from 'expo-file-system/legacy';

function sanitizeUserKey(userId: string): string {
  const cleaned = userId.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned || 'guest';
}

export const avatarStorage = {
  async saveUserAvatar(userId: string, sourceUri: string): Promise<string> {
    if (!FileSystem.documentDirectory) {
      throw new Error('應用程式文件目錄無法使用');
    }

    const safeKey = sanitizeUserKey(userId);
    const extension = sourceUri.match(/\.(jpg|jpeg|png|webp)(\?.*)?$/i)?.[1];
    const fileExtension = extension ? extension.toLowerCase() : 'jpg';
    const destinationUri = `${FileSystem.documentDirectory}stust_avatar_${safeKey}_${Date.now()}.${fileExtension}`;

    await FileSystem.copyAsync({ from: sourceUri, to: destinationUri });
    return destinationUri;
  },

  async removeUserAvatar(userId: string, avatarUri: string): Promise<void> {
    if (!FileSystem.documentDirectory) return;

    const safeKey = sanitizeUserKey(userId);
    const ownedAvatarPrefix = `${FileSystem.documentDirectory}stust_avatar_${safeKey}_`;
    if (avatarUri.startsWith(ownedAvatarPrefix)) {
      await FileSystem.deleteAsync(avatarUri, { idempotent: true });
    }
  },
};