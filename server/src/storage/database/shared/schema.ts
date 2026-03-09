import { pgTable, serial, timestamp, varchar, boolean } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { createSchemaFactory } from "drizzle-zod"
import { z } from "zod"


export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 待办事项表
export const todos = pgTable(
  "todos",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    title: varchar("title", { length: 500 }).notNull(),
    category: varchar("category", { length: 50 }).notNull(),
    deadline: timestamp("deadline", { withTimezone: true, mode: 'string' }).notNull(),
    priority: varchar("priority", { length: 10 }).notNull(),
    completed: boolean("completed").default(false).notNull(),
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
  })
  .partial();

// TypeScript types
export type Todo = typeof todos.$inferSelect;
export type InsertTodo = z.infer<typeof insertTodoSchema>;
export type UpdateTodo = z.infer<typeof updateTodoSchema>;
