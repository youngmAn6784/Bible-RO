import AsyncStorage from "@react-native-async-storage/async-storage";
import type { BibleClass, ReadingPlan, ProgressLog, UserProfile, Difficulty } from "./bible-data";
import { progressKey } from "./bible-data";

const KEYS = {
  USER_PROFILE: "bible_user_profile",
  CLASSES: "bible_classes",
  READING_PLANS: "bible_reading_plans",
  PROGRESS_LOGS: "bible_progress_logs",
  ALL_USERS: "bible_all_users",
  BIOMETRIC_ENABLED: "bible_biometric_enabled",
};

export async function getUserProfile(): Promise<UserProfile | null> {
  const data = await AsyncStorage.getItem(KEYS.USER_PROFILE);
  return data ? JSON.parse(data) : null;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER_PROFILE, JSON.stringify(profile));
  const allUsers = await getAllUsers();
  const idx = allUsers.findIndex((u) => u.id === profile.id);
  if (idx >= 0) {
    allUsers[idx] = profile;
  } else {
    allUsers.push(profile);
  }
  await AsyncStorage.setItem(KEYS.ALL_USERS, JSON.stringify(allUsers));
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const data = await AsyncStorage.getItem(KEYS.ALL_USERS);
  return data ? JSON.parse(data) : [];
}

export async function getClasses(): Promise<BibleClass[]> {
  const data = await AsyncStorage.getItem(KEYS.CLASSES);
  return data ? JSON.parse(data) : [];
}

export async function saveClasses(classes: BibleClass[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.CLASSES, JSON.stringify(classes));
}

export async function getReadingPlans(): Promise<ReadingPlan[]> {
  const data = await AsyncStorage.getItem(KEYS.READING_PLANS);
  return data ? JSON.parse(data) : [];
}

export async function saveReadingPlans(plans: ReadingPlan[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.READING_PLANS, JSON.stringify(plans));
}

export async function getProgressLogs(): Promise<Record<string, ProgressLog>> {
  const data = await AsyncStorage.getItem(KEYS.PROGRESS_LOGS);
  return data ? JSON.parse(data) : {};
}

export async function saveProgressLog(date: string, difficulty: Difficulty, completed: boolean): Promise<void> {
  const logs = await getProgressLogs();
  const key = progressKey(date, difficulty);
  logs[key] = { date, difficulty, completed };
  await AsyncStorage.setItem(KEYS.PROGRESS_LOGS, JSON.stringify(logs));
}

export async function getBiometricEnabled(): Promise<boolean> {
  const data = await AsyncStorage.getItem(KEYS.BIOMETRIC_ENABLED);
  return data === "true";
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.BIOMETRIC_ENABLED, enabled ? "true" : "false");
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
