import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from "react";
import * as Crypto from "expo-crypto";
import {
  type BibleClass,
  type ReadingPlan,
  type ProgressLog,
  type UserProfile,
  type Difficulty,
  getDateString,
  getYearMonth,
} from "@/lib/bible-data";
import * as store from "@/lib/storage";

interface AppContextValue {
  user: UserProfile | null;
  classes: BibleClass[];
  plans: ReadingPlan[];
  progressLogs: Record<string, ProgressLog>;
  allUsers: UserProfile[];
  isLoading: boolean;
  setupUser: (name: string, role: "student" | "admin", classId: string, difficulty: Difficulty) => Promise<void>;
  updateUser: (updates: Partial<UserProfile>) => Promise<void>;
  addClass: (name: string) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;
  addReadingPlan: (plan: Omit<ReadingPlan, "id">) => Promise<void>;
  deleteReadingPlan: (id: string) => Promise<void>;
  savePlans: (plans: ReadingPlan[]) => Promise<void>;
  toggleProgress: (date: string) => Promise<void>;
  getTodayPlan: () => ReadingPlan | null;
  getMonthlyProgress: () => { total: number; completed: number; percent: number };
  getStreak: () => number;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [classes, setClasses] = useState<BibleClass[]>([]);
  const [plans, setPlans] = useState<ReadingPlan[]>([]);
  const [progressLogs, setProgressLogs] = useState<Record<string, ProgressLog>>({});
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [u, c, p, l, au] = await Promise.all([
        store.getUserProfile(),
        store.getClasses(),
        store.getReadingPlans(),
        store.getProgressLogs(),
        store.getAllUsers(),
      ]);
      setUser(u);
      setClasses(c);
      setPlans(p);
      setProgressLogs(l);
      setAllUsers(au);
    } catch (e) {
      console.error("Error loading data:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setupUser = useCallback(async (name: string, role: "student" | "admin", classId: string, difficulty: Difficulty) => {
    const profile: UserProfile = {
      id: Crypto.randomUUID(),
      name,
      role,
      classId,
      difficulty,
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

  const toggleProgress = useCallback(async (date: string) => {
    const current = progressLogs[date];
    const completed = !(current?.completed);
    await store.saveProgressLog(date, completed);
    setProgressLogs((prev) => ({
      ...prev,
      [date]: { date, completed },
    }));
  }, [progressLogs]);

  const getTodayPlan = useCallback((): ReadingPlan | null => {
    if (!user) return null;
    const today = getDateString(new Date());
    return plans.find((p) => p.date === today && p.difficulty === user.difficulty) || null;
  }, [user, plans]);

  const getMonthlyProgress = useCallback(() => {
    if (!user) return { total: 0, completed: 0, percent: 0 };
    const ym = getYearMonth(new Date());
    const monthPlans = plans.filter((p) => p.yearMonth === ym && p.difficulty === user.difficulty);
    const total = monthPlans.length;
    const completed = monthPlans.filter((p) => progressLogs[p.date]?.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, percent };
  }, [user, plans, progressLogs]);

  const getStreak = useCallback(() => {
    if (!user) return 0;
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const ds = getDateString(d);
      const hasPlan = plans.some((p) => p.date === ds && p.difficulty === user.difficulty);
      if (!hasPlan) continue;
      if (progressLogs[ds]?.completed) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }, [user, plans, progressLogs]);

  const logout = useCallback(async () => {
    await store.clearAllData();
    setUser(null);
    setClasses([]);
    setPlans([]);
    setProgressLogs({});
    setAllUsers([]);
  }, []);

  const value = useMemo(
    () => ({
      user,
      classes,
      plans,
      progressLogs,
      allUsers,
      isLoading,
      setupUser,
      updateUser,
      addClass,
      deleteClass,
      addReadingPlan,
      deleteReadingPlan,
      savePlans,
      toggleProgress,
      getTodayPlan,
      getMonthlyProgress,
      getStreak,
      logout,
      refreshData: loadData,
    }),
    [user, classes, plans, progressLogs, allUsers, isLoading, setupUser, updateUser, addClass, deleteClass, addReadingPlan, deleteReadingPlan, savePlans, toggleProgress, getTodayPlan, getMonthlyProgress, getStreak, logout, loadData],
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
