import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import type { Todo, InsertTodo, UpdateTodo } from '@/storage/database/shared/schema';

@Injectable()
export class TodosService {
  async findAll(userId: string): Promise<Todo[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('todos')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch todos: ${error.message}`);
    }

    return data || [];
  }

  async findOne(id: string, userId: string): Promise<Todo | null> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('todos')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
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
      .insert(todo)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create todo: ${error.message}`);
    }

    return data;
  }

  async update(id: string, todo: UpdateTodo, userId: string): Promise<Todo> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('todos')
      .update({
        ...todo,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update todo: ${error.message}`);
    }

    return data;
  }

  async remove(id: string, userId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('todos')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to delete todo: ${error.message}`);
    }
  }
}
