import * as FileSystem from 'expo-file-system/legacy';

export interface DailyStepsRecord {
  date: string;
  steps: number;
}

const memoryDailyStepsByUser: Record<string, DailyStepsRecord> = {};

function sanitizeUserKey(userId?: string): string {
  if (!userId) return 'default_user';
  const cleaned = userId.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned || 'default_user';
}

function getStepsFileUri(userId?: string): string {
  const safeKey = sanitizeUserKey(userId);
  return `${FileSystem.documentDirectory}stust_daily_steps_${safeKey}.json`;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function readStepsFile(userId?: string): Promise<DailyStepsRecord | null> {
  const safeKey = sanitizeUserKey(userId);
  const fallback = memoryDailyStepsByUser[safeKey] ?? null;

  if (!FileSystem.documentDirectory) {
    return fallback;
  }

  try {
    const uri = getStepsFileUri(safeKey);
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) {
      return fallback;
    }
    const content = await FileSystem.readAsStringAsync(uri);
    if (!content) {
      return fallback;
    }
    return JSON.parse(content) as DailyStepsRecord;
  } catch {
    return fallback;
  }
}

async function writeStepsFile(
  record: DailyStepsRecord,
  userId?: string
): Promise<void> {
  const safeKey = sanitizeUserKey(userId);
  memoryDailyStepsByUser[safeKey] = record;

  if (!FileSystem.documentDirectory) {
    return;
  }

  try {
    const uri = getStepsFileUri(safeKey);
    await FileSystem.writeAsStringAsync(uri, JSON.stringify(record));
  } catch {
    // 寫入失敗時保留記憶體狀態
  }
}

export const dailyStepsStorage = {
  async loadTodaySteps(userId?: string): Promise<number> {
    const todayKey = getLocalDateKey();
    const saved = await readStepsFile(userId);

    if (saved && saved.date === todayKey && typeof saved.steps === 'number') {
      const safeSteps = Math.max(0, Math.floor(saved.steps));
      const safeKey = sanitizeUserKey(userId);
      memoryDailyStepsByUser[safeKey] = { date: todayKey, steps: safeSteps };
      return safeSteps;
    }

    const resetRecord: DailyStepsRecord = { date: todayKey, steps: 0 };
    await writeStepsFile(resetRecord, userId);
    return 0;
  },

  async saveTodaySteps(stepsOrUserId: number | string, maybeSteps?: number): Promise<void> {
    const todayKey = getLocalDateKey();

    let userId: string | undefined;
    let rawSteps: number;

    if (typeof stepsOrUserId === 'string') {
      userId = stepsOrUserId;
      rawSteps = typeof maybeSteps === 'number' ? maybeSteps : 0;
    } else {
      rawSteps = stepsOrUserId;
      userId = undefined;
    }

    const record: DailyStepsRecord = {
      date: todayKey,
      steps: Math.max(0, Math.floor(rawSteps)),
    };
    await writeStepsFile(record, userId);
  },
};