import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { db } from "./db";
import { users, classes, readingPlans, progressLogs } from "@shared/schema";
import { eq, and, ne } from "drizzle-orm";

const ADMIN_PERSONAL_ID = "SHIN12";
const ADMIN_NAME = "관리자";

async function ensureAdminAccount() {
  const existing = await db.select().from(users).where(eq(users.personalId, ADMIN_PERSONAL_ID));
  if (existing.length === 0) {
    await db.insert(users).values({ personalId: ADMIN_PERSONAL_ID, name: ADMIN_NAME, role: "admin", classId: "" });
  } else if (existing[0].role !== "admin" || existing[0].name !== ADMIN_NAME) {
    await db.update(users).set({ role: "admin", name: ADMIN_NAME }).where(eq(users.personalId, ADMIN_PERSONAL_ID));
  }
  await db.delete(users).where(
    and(eq(users.role, "admin"), ne(users.personalId, ADMIN_PERSONAL_ID))
  );
}

export async function registerRoutes(app: Express): Promise<Server> {

  await ensureAdminAccount();

  app.post("/api/auth/register", async (req, res) => {
    try {
      const { personalId, name, role, classId } = req.body;
      if (!personalId || !name || !role) {
        return res.status(400).json({ error: "필수 정보가 누락되었습니다" });
      }
      if (role === "admin") {
        return res.status(403).json({ error: "관리자 계정은 직접 등록할 수 없습니다" });
      }
      const existing = await db.select().from(users).where(eq(users.personalId, personalId));
      if (existing.length > 0) {
        return res.status(409).json({ error: "이미 사용 중인 ID입니다" });
      }
      const [user] = await db.insert(users).values({ personalId, name, role, classId: classId || "" }).returning();
      res.json({ user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { personalId, name } = req.body;
      if (!personalId || !name) {
        return res.status(400).json({ error: "ID와 이름을 입력해주세요" });
      }
      const [user] = await db.select().from(users).where(
        and(eq(users.personalId, personalId), eq(users.name, name))
      );
      if (!user) {
        return res.status(401).json({ error: "일치하는 계정이 없습니다" });
      }
      res.json({ user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/users", async (_req, res) => {
    try {
      const all = await db.select().from(users);
      res.json(all);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
      if (!updated) return res.status(404).json({ error: "사용자를 찾을 수 없습니다" });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/classes", async (_req, res) => {
    try {
      const all = await db.select().from(classes);
      res.json(all);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/classes", async (req, res) => {
    try {
      const { name } = req.body;
      if (!name) return res.status(400).json({ error: "반 이름을 입력해주세요" });
      const [newClass] = await db.insert(classes).values({ name }).returning();
      res.json(newClass);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/classes/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await db.delete(classes).where(eq(classes.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/plans", async (_req, res) => {
    try {
      const all = await db.select().from(readingPlans);
      res.json(all);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/plans", async (req, res) => {
    try {
      const plan = req.body;
      if (!plan.date || !plan.difficulty || !plan.passage || !plan.yearMonth) {
        return res.status(400).json({ error: "필수 정보가 누락되었습니다" });
      }
      const [newPlan] = await db.insert(readingPlans).values(plan).returning();
      res.json(newPlan);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/plans/bulk", async (req, res) => {
    try {
      const { plans } = req.body as { plans: any[] };
      await db.delete(readingPlans);
      if (plans.length > 0) {
        const toInsert = plans.map((p) => ({
          date: p.date,
          difficulty: p.difficulty,
          passage: p.passage,
          yearMonth: p.yearMonth,
        }));
        await db.insert(readingPlans).values(toInsert);
      }
      const all = await db.select().from(readingPlans);
      res.json(all);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/plans/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await db.delete(readingPlans).where(eq(readingPlans.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const [target] = await db.select().from(users).where(eq(users.id, id));
      if (!target) return res.status(404).json({ error: "사용자를 찾을 수 없습니다" });
      if (target.role === "admin") return res.status(403).json({ error: "관리자 계정은 삭제할 수 없습니다" });
      await db.delete(progressLogs).where(eq(progressLogs.userId, id));
      await db.delete(users).where(eq(users.id, id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/progress/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const logs = await db.select().from(progressLogs).where(eq(progressLogs.userId, userId));
      const result: Record<string, any> = {};
      for (const log of logs) {
        const key = `${log.date}_${log.difficulty}`;
        result[key] = { date: log.date, difficulty: log.difficulty, completed: log.completed };
      }
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/progress", async (req, res) => {
    try {
      const { userId, date, difficulty, completed } = req.body;
      if (!userId || !date || !difficulty) {
        return res.status(400).json({ error: "필수 정보가 누락되었습니다" });
      }
      const existing = await db.select().from(progressLogs).where(
        and(
          eq(progressLogs.userId, userId),
          eq(progressLogs.date, date),
          eq(progressLogs.difficulty, difficulty),
        )
      );
      if (existing.length > 0) {
        await db.update(progressLogs)
          .set({ completed })
          .where(eq(progressLogs.id, existing[0].id));
      } else {
        await db.insert(progressLogs).values({ userId, date, difficulty, completed });
      }
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/progress/all", async (_req, res) => {
    try {
      const logs = await db.select().from(progressLogs);
      res.json(logs);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
