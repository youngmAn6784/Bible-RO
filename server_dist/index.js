var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/index.ts
import express from "express";

// server/routes.ts
import { createServer } from "node:http";

// server/db.ts
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  classes: () => classes,
  insertUserSchema: () => insertUserSchema,
  progressLogs: () => progressLogs,
  readingPlans: () => readingPlans,
  users: () => users
});
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  personalId: varchar("personal_id", { length: 6 }).notNull().unique(),
  name: text("name").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("student"),
  classId: varchar("class_id", { length: 255 }).notNull().default("")
});
var classes = pgTable("classes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull()
});
var readingPlans = pgTable("reading_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: varchar("date", { length: 10 }).notNull(),
  difficulty: varchar("difficulty", { length: 10 }).notNull(),
  passage: text("passage").notNull(),
  yearMonth: varchar("year_month", { length: 7 }).notNull()
});
var progressLogs = pgTable("progress_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  date: varchar("date", { length: 10 }).notNull(),
  difficulty: varchar("difficulty", { length: 10 }).notNull(),
  completed: boolean("completed").notNull().default(false)
}, (table) => [
  uniqueIndex("progress_user_date_diff").on(table.userId, table.date, table.difficulty)
]);
var insertUserSchema = createInsertSchema(users).pick({
  personalId: true,
  name: true,
  role: true,
  classId: true
});

// server/db.ts
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}
var db = drizzle({
  connection: process.env.DATABASE_URL,
  schema: schema_exports,
  ws
});

// server/routes.ts
import { eq, and } from "drizzle-orm";
async function registerRoutes(app2) {
  app2.post("/api/auth/register", async (req, res) => {
    try {
      const { personalId, name, role, classId } = req.body;
      if (!personalId || !name || !role) {
        return res.status(400).json({ error: "\uD544\uC218 \uC815\uBCF4\uAC00 \uB204\uB77D\uB418\uC5C8\uC2B5\uB2C8\uB2E4" });
      }
      const existing = await db.select().from(users).where(eq(users.personalId, personalId));
      if (existing.length > 0) {
        return res.status(409).json({ error: "\uC774\uBBF8 \uC0AC\uC6A9 \uC911\uC778 ID\uC785\uB2C8\uB2E4" });
      }
      const [user] = await db.insert(users).values({ personalId, name, role, classId: classId || "" }).returning();
      res.json({ user });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.post("/api/auth/login", async (req, res) => {
    try {
      const { personalId, name } = req.body;
      if (!personalId || !name) {
        return res.status(400).json({ error: "ID\uC640 \uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694" });
      }
      const [user] = await db.select().from(users).where(
        and(eq(users.personalId, personalId), eq(users.name, name))
      );
      if (!user) {
        return res.status(401).json({ error: "\uC77C\uCE58\uD558\uB294 \uACC4\uC815\uC774 \uC5C6\uC2B5\uB2C8\uB2E4" });
      }
      res.json({ user });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.get("/api/users", async (_req, res) => {
    try {
      const all = await db.select().from(users);
      res.json(all);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.put("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
      if (!updated) return res.status(404).json({ error: "\uC0AC\uC6A9\uC790\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" });
      res.json(updated);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.get("/api/classes", async (_req, res) => {
    try {
      const all = await db.select().from(classes);
      res.json(all);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.post("/api/classes", async (req, res) => {
    try {
      const { name } = req.body;
      if (!name) return res.status(400).json({ error: "\uBC18 \uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694" });
      const [newClass] = await db.insert(classes).values({ name }).returning();
      res.json(newClass);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.delete("/api/classes/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await db.delete(classes).where(eq(classes.id, id));
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.get("/api/plans", async (_req, res) => {
    try {
      const all = await db.select().from(readingPlans);
      res.json(all);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.post("/api/plans", async (req, res) => {
    try {
      const plan = req.body;
      if (!plan.date || !plan.difficulty || !plan.passage || !plan.yearMonth) {
        return res.status(400).json({ error: "\uD544\uC218 \uC815\uBCF4\uAC00 \uB204\uB77D\uB418\uC5C8\uC2B5\uB2C8\uB2E4" });
      }
      const [newPlan] = await db.insert(readingPlans).values(plan).returning();
      res.json(newPlan);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.put("/api/plans/bulk", async (req, res) => {
    try {
      const { plans } = req.body;
      await db.delete(readingPlans);
      if (plans.length > 0) {
        const toInsert = plans.map((p) => ({
          date: p.date,
          difficulty: p.difficulty,
          passage: p.passage,
          yearMonth: p.yearMonth
        }));
        await db.insert(readingPlans).values(toInsert);
      }
      const all = await db.select().from(readingPlans);
      res.json(all);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.delete("/api/plans/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await db.delete(readingPlans).where(eq(readingPlans.id, id));
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.get("/api/progress/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const logs = await db.select().from(progressLogs).where(eq(progressLogs.userId, userId));
      const result = {};
      for (const log2 of logs) {
        const key = `${log2.date}_${log2.difficulty}`;
        result[key] = { date: log2.date, difficulty: log2.difficulty, completed: log2.completed };
      }
      res.json(result);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.post("/api/progress", async (req, res) => {
    try {
      const { userId, date, difficulty, completed } = req.body;
      if (!userId || !date || !difficulty) {
        return res.status(400).json({ error: "\uD544\uC218 \uC815\uBCF4\uAC00 \uB204\uB77D\uB418\uC5C8\uC2B5\uB2C8\uB2E4" });
      }
      const existing = await db.select().from(progressLogs).where(
        and(
          eq(progressLogs.userId, userId),
          eq(progressLogs.date, date),
          eq(progressLogs.difficulty, difficulty)
        )
      );
      if (existing.length > 0) {
        await db.update(progressLogs).set({ completed }).where(eq(progressLogs.id, existing[0].id));
      } else {
        await db.insert(progressLogs).values({ userId, date, difficulty, completed });
      }
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  app2.get("/api/progress/all", async (_req, res) => {
    try {
      const logs = await db.select().from(progressLogs);
      res.json(logs);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/index.ts
import * as fs from "fs";
import * as path from "path";
var app = express();
var log = console.log;
function setupCors(app2) {
  app2.use((req, res, next) => {
    const origins = /* @__PURE__ */ new Set();
    if (process.env.REPLIT_DEV_DOMAIN) {
      origins.add(`https://${process.env.REPLIT_DEV_DOMAIN}`);
    }
    if (process.env.REPLIT_DOMAINS) {
      process.env.REPLIT_DOMAINS.split(",").forEach((d) => {
        origins.add(`https://${d.trim()}`);
      });
    }
    const origin = req.header("origin");
    const isLocalhost = origin?.startsWith("http://localhost:") || origin?.startsWith("http://127.0.0.1:");
    const isReplitDomain = origin?.includes(".replit.dev");
    if (origin && (origins.has(origin) || isLocalhost || isReplitDomain)) {
      res.header("Access-Control-Allow-Origin", origin);
      res.header(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
      );
      res.header("Access-Control-Allow-Headers", "Content-Type");
      res.header("Access-Control-Allow-Credentials", "true");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });
}
function setupBodyParsing(app2) {
  app2.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );
  app2.use(express.urlencoded({ extended: false }));
}
function setupRequestLogging(app2) {
  app2.use((req, res, next) => {
    const start = Date.now();
    const path2 = req.path;
    let capturedJsonResponse = void 0;
    const originalResJson = res.json;
    res.json = function(bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };
    res.on("finish", () => {
      if (!path2.startsWith("/api")) return;
      const duration = Date.now() - start;
      let logLine = `${req.method} ${path2} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    });
    next();
  });
}
async function setupVite(app2) {
  const isDev = process.env.NODE_ENV === "development";
  if (isDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      configFile: path.resolve(process.cwd(), "client", "vite.config.ts"),
      server: { middlewareMode: true },
      appType: "spa"
    });
    app2.use(vite.middlewares);
    log("Vite dev middleware enabled");
  } else {
    const distPath = path.resolve(process.cwd(), "dist", "public");
    if (fs.existsSync(distPath)) {
      log("Serving Vite build from dist/public");
      app2.use(express.static(distPath));
      app2.get("*", (req, res, next) => {
        if (req.path.startsWith("/api")) {
          return next();
        }
        const indexPath = path.join(distPath, "index.html");
        if (fs.existsSync(indexPath)) {
          res.sendFile(indexPath);
        } else {
          next();
        }
      });
    } else {
      log("No Vite build found at dist/public \u2014 API-only mode");
    }
  }
}
function setupErrorHandler(app2) {
  app2.use((err, _req, res, next) => {
    const error = err;
    const status = error.status || error.statusCode || 500;
    const message = error.message || "Internal Server Error";
    console.error("Internal Server Error:", err);
    if (res.headersSent) {
      return next(err);
    }
    return res.status(status).json({ message });
  });
}
(async () => {
  setupCors(app);
  setupBodyParsing(app);
  setupRequestLogging(app);
  const server = await registerRoutes(app);
  await setupVite(app);
  setupErrorHandler(app);
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true
    },
    () => {
      log(`express server serving on port ${port}`);
    }
  );
})();
