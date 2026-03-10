import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import type { Todo, InsertTodo, UpdateTodo } from '@/storage/database/shared/schema';

@Injectable()
export class TodosService {
  async findAll(userId?: string): Promise<Todo[]> {
    const client = getSupabaseClient();

    try {
      // 如果提供了userId，使用 RPC 函数获取该用户的待办
      if (userId) {
        const { data, error } = await client
          .rpc('get_user_todos', { p_user_id: userId });

        if (error) {
          console.error('RPC 查询失败，尝试直接查询:', error);
          throw new Error(`Failed to fetch todos: ${error.message}`);
        }

        return data || [];
      }

      // 如果没有 userId，返回空数组（降级处理）
      console.log('没有 userId，返回空数组');
      return [];
    } catch (error) {
      console.error('获取待办列表失败:', error);
      // 降级处理：返回空数组
      return [];
    }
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

    try {
      // 使用 RPC 函数创建待办事项
      const { data, error } = await client
        .rpc('create_todo', {
          p_user_id: todo.userId,
          p_title: todo.title,
          p_category: todo.category,
          p_deadline: todo.deadline,
          p_priority: todo.priority
        });

      if (error) {
        console.error('RPC 创建失败:', error);
        throw new Error(`Failed to create todo: ${error.message}`);
      }

      if (data && data.length > 0) {
        return data[0] as Todo;
      }

      throw new Error('创建待办失败：未返回数据');
    } catch (error) {
      console.error('创建待办失败:', error);
      throw error;
    }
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
