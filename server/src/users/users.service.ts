import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import axios from 'axios';
import type { UserSettings } from '@/storage/database/shared/schema';

@Injectable()
export class UsersService {
  private readonly appId = process.env.WECHAT_APPID || '';
  private readonly appSecret = process.env.WECHAT_APPSECRET || '';

  // 微信登录 code2session
  private async code2Session(code: string): Promise<{
    openid: string;
    session_key: string;
    unionid?: string;
  }> {
    try {
      const response = await axios.get(
        `https://api.weixin.qq.com/sns/jscode2session?appid=${this.appId}&secret=${this.appSecret}&js_code=${code}&grant_type=authorization_code`
      );

      const { openid, session_key, unionid, errcode, errmsg } = response.data;

      if (errcode && errcode !== 0) {
        throw new Error(`微信登录失败: ${errmsg} (${errcode})`);
      }

      if (!openid) {
        throw new Error('获取openid失败');
      }

      return { openid, session_key, unionid };
    } catch (error) {
      console.error('微信登录异常:', error);
      throw new Error('微信登录失败');
    }
  }

  // 直接使用 openid 登录或注册（用于 H5 降级处理）
  async loginOrRegisterByOpenid(openid: string, nickname?: string): Promise<UserSettings> {
    // 2. 查询用户是否已存在
    const client = getSupabaseClient();
    const { data: existingUser, error: fetchError } = await client
      .from('user_settings')
      .select('*')
      .eq('openid', openid)
      .single();

    if (existingUser && !fetchError) {
      // 用户已存在，更新昵称（如果提供了）
      if (nickname && !existingUser.nickname) {
        const { data: updatedUser } = await client
          .from('user_settings')
          .update({
            nickname,
            updated_at: new Date().toISOString(),
          })
          .eq('openid', openid)
          .select()
          .single();
        return updatedUser;
      }
      return existingUser;
    }

    // 3. 创建新用户
    const { data: newUser, error: createError } = await client
      .from('user_settings')
      .insert({
        openid,
        nickname: nickname || '用户',
        subscribe_daily_reminder: true,
        subscribe_deadline_reminder: true,
      })
      .select()
      .single();

    if (createError) {
      throw new Error(`创建用户失败: ${createError.message}`);
    }

    return newUser;
  }

  // 登录或注册用户
  async loginOrRegister(code: string, nickname?: string): Promise<UserSettings> {
    // 1. 调用微信接口获取openid
    const { openid } = await this.code2Session(code);

    // 2. 查询用户是否已存在
    const client = getSupabaseClient();
    const { data: existingUser, error: fetchError } = await client
      .from('user_settings')
      .select('*')
      .eq('openid', openid)
      .single();

    if (existingUser && !fetchError) {
      // 用户已存在，更新昵称（如果提供了）
      if (nickname && !existingUser.nickname) {
        const { data: updatedUser } = await client
          .from('user_settings')
          .update({
            nickname,
            updated_at: new Date().toISOString(),
          })
          .eq('openid', openid)
          .select()
          .single();
        return updatedUser;
      }
      return existingUser;
    }

    // 3. 创建新用户
    const { data: newUser, error: createError } = await client
      .from('user_settings')
      .insert({
        openid,
        nickname: nickname || '用户',
        subscribe_daily_reminder: true,
        subscribe_deadline_reminder: true,
      })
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
      subscribe_daily_reminder: boolean;
      subscribe_deadline_reminder: boolean;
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
