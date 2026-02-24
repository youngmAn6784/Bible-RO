import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from "react";
import * as Crypto from "expo-crypto";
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
import * as store from "@/lib/storage";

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

  const loadData = useCallback(async () => {
    try {
      const [u, c, p, l, au, bio] = await Promise.all([
        store.getUserProfile(),
        store.getClasses(),
        store.getReadingPlans(),
        store.getProgressLogs(),
        store.getAllUsers(),
        store.getBiometricEnabled(),
      ]);
      setUser(u);
      setClasses(c);
      setPlans(p);
      setProgressLogs(l);
      setAllUsers(au);
      setBiometricEnabled(bio);
      if (!bio || !u) {
        setIsAuthenticated(true);
      }
    } catch (e) {
      console.error("Error loading data:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setupUser = useCallback(async (name: string, role: UserRole, classId: string, personalId: string) => {
    const profile: UserProfile = {
      id: Crypto.randomUUID(),
      personalId,
      name,
      role,
      classId,
    };
    await store.saveUserProfile(profile);
    setUser(profile);
    const au = await store.getAllUsers();
    setAllUsers(au);
  }, []);

  const updateUser = useCallback(async (updates: Partial<UserProfile>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    await store.saveUserProfile(updated);
    setUser(updated);
    const au = await store.getAllUsers();
    setAllUsers(au);
  }, [user]);

  const addClass = useCallback(async (name: string) => {
    const newClass: BibleClass = { id: Crypto.randomUUID(), name };
    const updated = [...classes, newClass];
    await store.saveClasses(updated);
    setClasses(updated);
  }, [classes]);

  const deleteClass = useCallback(async (id: string) => {
    const updated = classes.filter((c) => c.id !== id);
    await store.saveClasses(updated);
    setClasses(updated);
  }, [classes]);

  const addReadingPlan = useCallback(async (plan: Omit<ReadingPlan, "id">) => {
    const newPlan: ReadingPlan = { ...plan, id: Crypto.randomUUID() };
    const updated = [...plans, newPlan];
    await store.saveReadingPlans(updated);
    setPlans(updated);
  }, [plans]);

  const deleteReadingPlan = useCallback(async (id: string) => {
    const updated = plans.filter((p) => p.id !== id);
    await store.saveReadingPlans(updated);
    setPlans(updated);
  }, [plans]);

  const savePlans = useCallback(async (newPlans: ReadingPlan[]) => {
    await store.saveReadingPlans(newPlans);
    setPlans(newPlans);
  }, []);

  const toggleProgress = useCallback(async (date: string, difficulty: Difficulty) => {
    const key = progressKey(date, difficulty);
    const current = progressLogs[key];
    const willComplete = !(current?.completed);

    const otherDiffs: Difficulty[] = (["high", "medium", "low"] as Difficulty[]).filter((d) => d !== difficulty);
    const updates: Record<string, ProgressLog> = {};

    if (willComplete) {
      for (const od of otherDiffs) {
        const ok = progressKey(date, od);
        if (progressLogs[ok]?.completed) {
          await store.saveProgressLog(date, od, false);
          updates[ok] = { date, difficulty: od, completed: false };
        }
      }
    }

    await store.saveProgressLog(date, difficulty, willComplete);
    updates[key] = { date, difficulty, completed: willComplete };

    setProgressLogs((prev) => ({ ...prev, ...updates }));
  }, [progressLogs]);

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
    await store.clearAllData();
    setUser(null);
    setClasses([]);
    setPlans([]);
    setProgressLogs({});
    setAllUsers([]);
    setBiometricEnabled(false);
    setIsAuthenticated(true);
  }, []);

  const setBiometric = useCallback(async (enabled: boolean) => {
    await store.setBiometricEnabled(enabled);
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
    [user, classes, plans, progressLogs, allUsers, isLoading, biometricEnabled, isAuthenticated, setupUser, updateUser, addClass, deleteClass, addReadingPlan, deleteReadingPlan, savePlans, toggleProgress, getPlanForDate, getPlansForDate, getMonthlyProgress, getStreak, logout, loadData, setBiometric, setAuthenticated],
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
