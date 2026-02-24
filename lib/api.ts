import { Platform } from "react-native";
import type { UserProfile, BibleClass, ReadingPlan, ProgressLog, Difficulty } from "./bible-data";
import { progressKey } from "./bible-data";

function getBaseUrl(): string {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") {
      const host = window.location.hostname;
      if (host !== "localhost" && host !== "127.0.0.1") {
        return `https://${host}:5000`;
      }
    }
    return "http://localhost:5000";
  }
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) {
    const cleanDomain = domain.replace(/:5000$/, "");
    return `https://${cleanDomain}:5000`;
  }
  return "http://localhost:5000";
}

const BASE_URL = getBaseUrl();

async function request(path: string, options?: RequestInit) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "요청 실패" }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function apiRegister(personalId: string, name: string, role: string, classId: string): Promise<UserProfile> {
  const data = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ personalId, name, role, classId }),
  });
  return mapUser(data.user);
}

export async function apiLogin(personalId: string, name: string): Promise<UserProfile> {
  const data = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ personalId, name }),
  });
  return mapUser(data.user);
}

export async function apiGetUsers(): Promise<UserProfile[]> {
  const data = await request("/api/users");
  return data.map(mapUser);
}

export async function apiUpdateUser(id: string, updates: Partial<UserProfile>): Promise<UserProfile> {
  const body: any = {};
  if (updates.name !== undefined) body.name = updates.name;
  if (updates.role !== undefined) body.role = updates.role;
  if (updates.classId !== undefined) body.classId = updates.classId;
  if (updates.personalId !== undefined) body.personalId = updates.personalId;
  const data = await request(`/api/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
  return mapUser(data);
}

export async function apiGetClasses(): Promise<BibleClass[]> {
  return request("/api/classes");
}

export async function apiAddClass(name: string): Promise<BibleClass> {
  return request("/api/classes", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export async function apiDeleteClass(id: string): Promise<void> {
  await request(`/api/classes/${id}`, { method: "DELETE" });
}

export async function apiGetPlans(): Promise<ReadingPlan[]> {
  return request("/api/plans");
}

export async function apiAddPlan(plan: Omit<ReadingPlan, "id">): Promise<ReadingPlan> {
  return request("/api/plans", {
    method: "POST",
    body: JSON.stringify(plan),
  });
}

export async function apiSavePlans(plans: ReadingPlan[]): Promise<ReadingPlan[]> {
  return request("/api/plans/bulk", {
    method: "PUT",
    body: JSON.stringify({ plans }),
  });
}

export async function apiDeletePlan(id: string): Promise<void> {
  await request(`/api/plans/${id}`, { method: "DELETE" });
}

export async function apiGetProgress(userId: string): Promise<Record<string, ProgressLog>> {
  return request(`/api/progress/${userId}`);
}

export async function apiSaveProgress(userId: string, date: string, difficulty: Difficulty, completed: boolean): Promise<void> {
  await request("/api/progress", {
    method: "POST",
    body: JSON.stringify({ userId, date, difficulty, completed }),
  });
}

export async function apiGetAllProgress(): Promise<any[]> {
  return request("/api/progress/all");
}

function mapUser(u: any): UserProfile {
  return {
    id: u.id,
    personalId: u.personalId || u.personal_id,
    name: u.name,
    role: u.role as any,
    classId: u.classId || u.class_id || "",
  };
}
