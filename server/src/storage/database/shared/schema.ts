import { pgTable, serial, timestamp, varchar, boolean, text, integer } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { createSchemaFactory } from "drizzle-zod"
import { z } from "zod"


export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 用户设置表
export const userSettings = pgTable(
  "user_settings",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    openid: varchar("openid", { length: 100 }).notNull().unique(),
    phone: varchar("phone", { length: 20 }).unique(),
    nickname: varchar("nickname", { length: 100 }),
    subscribeDailyReminder: boolean("subscribe_daily_reminder").default(true).notNull(),
    subscribeDeadlineReminder: boolean("subscribe_deadline_reminder").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
  }
);

// 验证码表
export const verificationCodes = pgTable(
  "verification_codes",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    phone: varchar("phone", { length: 20 }).notNull(),
    code: varchar("code", { length: 10 }).notNull(),
    type: varchar("type", { length: 20 }).notNull(), // login, bind, unbind
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  }
);

// 待办事项表
export const todos = pgTable(
  "todos",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 }),
    title: varchar("title", { length: 500 }).notNull(),
    category: varchar("category", { length: 50 }).notNull(),
    deadline: timestamp("deadline", { withTimezone: true, mode: 'string' }).notNull(),
    priority: varchar("priority", { length: 10 }).notNull(),
    completed: boolean("completed").default(false).notNull(),
    remindSentAt: timestamp("remind_sent_at", { withTimezone: true, mode: 'string' }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
  }
);

// 使用 createSchemaFactory 配置 date coercion（处理前端 string → Date 转换）
const { createInsertSchema: createCoercedInsertSchema } = createSchemaFactory({
  coerce: { date: true },
});

// Zod schemas for validation
export const insertTodoSchema = createCoercedInsertSchema(todos).pick({
  userId: true,
  title: true,
  category: true,
  deadline: true,
  priority: true,
});

export const updateTodoSchema = createCoercedInsertSchema(todos)
  .pick({
    title: true,
    category: true,
    deadline: true,
    priority: true,
    completed: true,
    remindSentAt: true,
  })
  .partial();

// TypeScript types
export type Todo = typeof todos.$inferSelect;
export type InsertTodo = z.infer<typeof insertTodoSchema>;
export type UpdateTodo = z.infer<typeof updateTodoSchema>;
export type UserSettings = typeof userSettings.$inferSelect;
export type InsertUserSettings = typeof userSettings.$inferInsert;

// 题库表
export const quizQuestions = pgTable(
  "quiz_questions",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    category: varchar("category", { length: 50 }).notNull(),
    question: text("question").notNull(),
    optionA: varchar("option_a", { length: 500 }).notNull(),
    optionB: varchar("option_b", { length: 500 }).notNull(),
    answer: varchar("answer", { length: 10 }).notNull(), // A or B
    difficulty: integer("difficulty").default(1).notNull(), // 1-简单, 2-中等, 3-困难
    createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  }
);

// 成绩记录表
export const quizScores = pgTable(
  "quiz_scores",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 }).notNull(),
    category: varchar("category", { length: 50 }).notNull(),
    score: integer("score").notNull(), // 答对题数
    maxQuestions: integer("max_questions").notNull(), // 总题数
    usedRevive: boolean("used_revive").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  }
);

export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type QuizScore = typeof quizScores.$inferSelect;
