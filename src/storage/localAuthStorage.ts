import * as FileSystem from 'expo-file-system/legacy';
import { UserAccount } from '../screens/LoginScreen';

const USERS_FILE_URI = `${FileSystem.documentDirectory}stust_registered_users.json`;
const SESSION_FILE_URI = `${FileSystem.documentDirectory}stust_current_user.json`;

let memoryUsers: UserAccount[] = [];
let memoryCurrentUser: UserAccount | null = null;

async function readJsonFile<T>(uri: string, fallback: T): Promise<T> {
  if (!FileSystem.documentDirectory) {
    return fallback;
  }
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) {
      return fallback;
    }
    const content = await FileSystem.readAsStringAsync(uri);
    if (!content) {
      return fallback;
    }
    return JSON.parse(content) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonFile<T>(uri: string, data: T): Promise<void> {
  if (!FileSystem.documentDirectory) {
    return;
  }
  try {
    await FileSystem.writeAsStringAsync(uri, JSON.stringify(data));
  } catch {
    // 寫入失敗時保留記憶體狀態
  }
}

async function deleteFileIfExists(uri: string): Promise<void> {
  if (!FileSystem.documentDirectory) {
    return;
  }
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
  } catch {
    // 忽略刪除異常
  }
}

export const localAuthStorage = {
  async loadRegisteredUsers(): Promise<UserAccount[]> {
    const users = await readJsonFile<UserAccount[]>(USERS_FILE_URI, memoryUsers);
    memoryUsers = [...users];
    return [...users];
  },

  async saveRegisteredUsers(users: UserAccount[]): Promise<void> {
    memoryUsers = [...users];
    await writeJsonFile(USERS_FILE_URI, users);
  },

  async loadCurrentUser(): Promise<UserAccount | null> {
    const user = await readJsonFile<UserAccount | null>(
      SESSION_FILE_URI,
      memoryCurrentUser
    );
    memoryCurrentUser = user;
    return user;
  },

  async saveCurrentUser(user: UserAccount | null): Promise<void> {
    memoryCurrentUser = user;
    if (user) {
      await writeJsonFile(SESSION_FILE_URI, user);
    } else {
      await deleteFileIfExists(SESSION_FILE_URI);
    }
  },
};