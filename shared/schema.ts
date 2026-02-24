import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  personalId: varchar("personal_id", { length: 6 }).notNull().unique(),
  name: text("name").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("student"),
  classId: varchar("class_id", { length: 255 }).notNull().default(""),
});

export const classes = pgTable("classes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
});

export const readingPlans = pgTable("reading_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: varchar("date", { length: 10 }).notNull(),
  difficulty: varchar("difficulty", { length: 10 }).notNull(),
  passage: text("passage").notNull(),
  yearMonth: varchar("year_month", { length: 7 }).notNull(),
});

export const progressLogs = pgTable("progress_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  date: varchar("date", { length: 10 }).notNull(),
  difficulty: varchar("difficulty", { length: 10 }).notNull(),
  completed: boolean("completed").notNull().default(false),
}, (table) => [
  uniqueIndex("progress_user_date_diff").on(table.userId, table.date, table.difficulty),
]);

export const insertUserSchema = createInsertSchema(users).pick({
  personalId: true,
  name: true,
  role: true,
  classId: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type BibleClass = typeof classes.$inferSelect;
export type ReadingPlanRow = typeof readingPlans.$inferSelect;
export type ProgressLogRow = typeof progressLogs.$inferSelect;
