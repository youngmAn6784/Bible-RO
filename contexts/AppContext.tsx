import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from "react";
import * as Crypto from "expo-crypto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  type BibleClass,
  type ReadingPlan,
  type ProgressLog,
  type UserProfile,
  type UserRole,
  type Difficulty,
  getDateString,
  getYearMonth,
  progressKey,
} from "@/lib/bible-data";
import * as api from "@/lib/api";

const LOCAL_KEYS = {
  USER_PROFILE: "bible_user_profile",
  BIOMETRIC_ENABLED: "bible_biometric_enabled",
};

interface AppContextValue {
  user: UserProfile | null;
  classes: BibleClass[];
  plans: ReadingPlan[];
  progressLogs: Record<string, ProgressLog>;
  allUsers: UserProfile[];
  isLoading: boolean;
  biometricEnabled: boolean;
  isAuthenticated: boolean;
  setupUser: (name: string, role: UserRole, classId: string, personalId: string) => Promise<void>;
  loginUser: (personalId: string, name: string) => Promise<void>;
  updateUser: (updates: Partial<UserProfile>) => Promise<void>;
  addClass: (name: string) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;
  addReadingPlan: (plan: Omit<ReadingPlan, "id">) => Promise<void>;
  deleteReadingPlan: (id: string) => Promise<void>;
  savePlans: (plans: ReadingPlan[]) => Promise<void>;
  toggleProgress: (date: string, difficulty: Difficulty) => Promise<void>;
  getPlanForDate: (date: string, difficulty: Difficulty) => ReadingPlan | null;
  getPlansForDate: (date: string) => { high: ReadingPlan | null; medium: ReadingPlan | null; low: ReadingPlan | null };
  getMonthlyProgress: (difficulty: Difficulty) => { total: number; completed: number; percent: number };
  getStreak: () => number;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  setBiometric: (enabled: boolean) => Promise<void>;
  setAuthenticated: (val: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [classes, setClasses] = useState<BibleClass[]>([]);
  const [plans, setPlans] = useState<ReadingPlan[]>([]);
  const [progressLogs, setProgressLogs] = useState<Record<string, ProgressLog>>({});
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const loadServerData = useCallback(async (currentUser: UserProfile | null) => {
    try {
      const [c, p, au] = await Promise.all([
        api.apiGetClasses(),
        api.apiGetPlans(),
        api.apiGetUsers(),
      ]);
      setClasses(c);
      setPlans(p);
      setAllUsers(au);

      if (currentUser) {
        const logs = await api.apiGetProgress(currentUser.id);
        setProgressLogs(logs);
      }
    } catch (e) {
      console.error("Error loading server data:", e);
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [savedUser, bio] = await Promise.all([
        AsyncStorage.getItem(LOCAL_KEYS.USER_PROFILE),
        AsyncStorage.getItem(LOCAL_KEYS.BIOMETRIC_ENABLED),
      ]);

      const u: UserProfile | null = savedUser ? JSON.parse(savedUser) : null;
      setUser(u);
      setBiometricEnabled(bio === "true");

      if (!bio || bio !== "true" || !u) {
        setIsAuthenticated(true);
      }

      await loadServerData(u);
    } catch (e) {
      console.error("Error loading data:", e);
    } finally {
      setIsLoading(false);
    }
  }, [loadServerData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setupUser = useCallback(async (name: string, role: UserRole, classId: string, personalId: string) => {
    const serverUser = await api.apiRegister(personalId, name, role, classId);
    await AsyncStorage.setItem(LOCAL_KEYS.USER_PROFILE, JSON.stringify(serverUser));
    setUser(serverUser);
    await loadServerData(serverUser);
  }, [loadServerData]);

  const loginUser = useCallback(async (personalId: string, name: string) => {
    const serverUser = await api.apiLogin(personalId, name);
    await AsyncStorage.setItem(LOCAL_KEYS.USER_PROFILE, JSON.stringify(serverUser));
    setUser(serverUser);
    await loadServerData(serverUser);
  }, [loadServerData]);

  const updateUser = useCallback(async (updates: Partial<UserProfile>) => {
    if (!user) return;
    const updated = await api.apiUpdateUser(user.id, updates);
    await AsyncStorage.setItem(LOCAL_KEYS.USER_PROFILE, JSON.stringify(updated));
    setUser(updated);
    const au = await api.apiGetUsers();
    setAllUsers(au);
  }, [user]);

  const addClass = useCallback(async (name: string) => {
    const newClass = await api.apiAddClass(name);
    setClasses((prev) => [...prev, newClass]);
  }, []);

  const deleteClass = useCallback(async (id: string) => {
    await api.apiDeleteClass(id);
    setClasses((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const addReadingPlan = useCallback(async (plan: Omit<ReadingPlan, "id">) => {
    const newPlan = await api.apiAddPlan(plan);
    setPlans((prev) => [...prev, newPlan]);
  }, []);

  const deleteReadingPlan = useCallback(async (id: string) => {
    await api.apiDeletePlan(id);
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const savePlans = useCallback(async (newPlans: ReadingPlan[]) => {
    const saved = await api.apiSavePlans(newPlans);
    setPlans(saved);
  }, []);

  const toggleProgress = useCallback(async (date: string, difficulty: Difficulty) => {
    if (!user) return;
    const key = progressKey(date, difficulty);
    const current = progressLogs[key];
    const willComplete = !(current?.completed);

    const otherDiffs: Difficulty[] = (["high", "medium", "low"] as Difficulty[]).filter((d) => d !== difficulty);
    const updates: Record<string, ProgressLog> = {};

    if (willComplete) {
      for (const od of otherDiffs) {
        const ok = progressKey(date, od);
        if (progressLogs[ok]?.completed) {
          await api.apiSaveProgress(user.id, date, od, false);
          updates[ok] = { date, difficulty: od, completed: false };
        }
      }
    }

    await api.apiSaveProgress(user.id, date, difficulty, willComplete);
    updates[key] = { date, difficulty, completed: willComplete };

    setProgressLogs((prev) => ({ ...prev, ...updates }));
  }, [user, progressLogs]);

  const getPlanForDate = useCallback((date: string, difficulty: Difficulty): ReadingPlan | null => {
    return plans.find((p) => p.date === date && p.difficulty === difficulty) || null;
  }, [plans]);

  const getPlansForDate = useCallback((date: string) => {
    return {
      high: plans.find((p) => p.date === date && p.difficulty === "high") || null,
      medium: plans.find((p) => p.date === date && p.difficulty === "medium") || null,
      low: plans.find((p) => p.date === date && p.difficulty === "low") || null,
    };
  }, [plans]);

  const getMonthlyProgress = useCallback((difficulty: Difficulty) => {
    const ym = getYearMonth(new Date());
    const monthPlans = plans.filter((p) => p.yearMonth === ym && p.difficulty === difficulty);
    const total = monthPlans.length;
    const completed = monthPlans.filter((p) => {
      const key = progressKey(p.date, difficulty);
      return progressLogs[key]?.completed;
    }).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, percent };
  }, [plans, progressLogs]);

  const getStreak = useCallback(() => {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const ds = getDateString(d);
      const hasAnyCompleted = (["high", "medium", "low"] as Difficulty[]).some((diff) => {
        const key = progressKey(ds, diff);
        return progressLogs[key]?.completed;
      });
      const hasAnyPlan = plans.some((p) => p.date === ds);
      if (!hasAnyPlan) continue;
      if (hasAnyCompleted) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }, [plans, progressLogs]);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(LOCAL_KEYS.USER_PROFILE);
    await AsyncStorage.removeItem(LOCAL_KEYS.BIOMETRIC_ENABLED);
    setUser(null);
    setProgressLogs({});
    setBiometricEnabled(false);
    setIsAuthenticated(true);
  }, []);

  const setBiometric = useCallback(async (enabled: boolean) => {
    await AsyncStorage.setItem(LOCAL_KEYS.BIOMETRIC_ENABLED, enabled ? "true" : "false");
    setBiometricEnabled(enabled);
  }, []);

  const setAuthenticated = useCallback((val: boolean) => {
    setIsAuthenticated(val);
  }, []);

  const value = useMemo(
    () => ({
      user,
      classes,
      plans,
      progressLogs,
      allUsers,
      isLoading,
      biometricEnabled,
      isAuthenticated,
      setupUser,
      loginUser,
      updateUser,
      addClass,
      deleteClass,
      addReadingPlan,
      deleteReadingPlan,
      savePlans,
      toggleProgress,
      getPlanForDate,
      getPlansForDate,
      getMonthlyProgress,
      getStreak,
      logout,
      refreshData: loadData,
      setBiometric,
      setAuthenticated,
    }),
    [user, classes, plans, progressLogs, allUsers, isLoading, biometricEnabled, isAuthenticated, setupUser, loginUser, updateUser, addClass, deleteClass, addReadingPlan, deleteReadingPlan, savePlans, toggleProgress, getPlanForDate, getPlansForDate, getMonthlyProgress, getStreak, logout, loadData, setBiometric, setAuthenticated],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}
