import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import type { UserSettings } from '@/storage/database/shared/schema';

@Injectable()
export class UsersService {
  // 获取或创建用户设置
  async getOrCreateUser(openid: string): Promise<UserSettings> {
    const client = getSupabaseClient();

    // 先尝试获取
    const { data: existingUser, error: fetchError } = await client
      .from('user_settings')
      .select('*')
      .eq('openid', openid)
      .single();

    if (existingUser && !fetchError) {
      return existingUser;
    }

    // 创建新用户
    const { data: newUser, error: createError } = await client
      .from('user_settings')
      .insert({ openid })
      .select()
      .single();

    if (createError) {
      throw new Error(`创建用户失败: ${createError.message}`);
    }

    return newUser;
  }

  // 更新用户设置
  async updateSettings(
    openid: string,
    settings: Partial<{
      nickname: string;
      subscribeDailyReminder: boolean;
      subscribeDeadlineReminder: boolean;
    }>
  ): Promise<UserSettings> {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('user_settings')
      .update({
        ...settings,
        updated_at: new Date().toISOString(),
      })
      .eq('openid', openid)
      .select()
      .single();

    if (error) {
      throw new Error(`更新用户设置失败: ${error.message}`);
    }

    return data;
  }

  // 获取用户设置
  async getSettings(openid: string): Promise<UserSettings> {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('user_settings')
      .select('*')
      .eq('openid', openid)
      .single();

    if (error) {
      throw new Error(`获取用户设置失败: ${error.message}`);
    }

    return data;
  }
}
