import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import type { Todo, InsertTodo, UpdateTodo } from '@/storage/database/shared/schema';

@Injectable()
export class TodosService {
  async findAll(userId?: string): Promise<Todo[]> {
    const client = getSupabaseClient();
    let query = client
      .from('todos')
      .select('*')
      .order('created_at', { ascending: false });

    // 如果提供了userId，只返回该用户的待办
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch todos: ${error.message}`);
    }

    return data || [];
  }

  async findOne(id: string): Promise<Todo | null> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('todos')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      throw new Error(`Failed to fetch todo: ${error.message}`);
    }

    return data;
  }

  async create(todo: InsertTodo): Promise<Todo> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('todos')
      .insert({
        user_id: todo.userId,
        title: todo.title,
        category: todo.category,
        deadline: todo.deadline,
        priority: todo.priority,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create todo: ${error.message}`);
    }

    return data;
  }

  async update(id: string, todo: UpdateTodo): Promise<Todo> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('todos')
      .update({
        ...todo,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update todo: ${error.message}`);
    }

    return data;
  }

  async remove(id: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('todos')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete todo: ${error.message}`);
    }
  }
}
