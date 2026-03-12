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
      console.log('开始调用微信 code2session 接口');
      console.log('AppID:', this.appId);
      console.log('AppSecret:', this.appSecret ? '***' : '未配置');
      console.log('Code:', code ? '***' : '未提供');

      if (!this.appId || !this.appSecret) {
        throw new Error('WECHAT_APPID 或 WECHAT_APPSECRET 未配置');
      }

      if (!code) {
        throw new Error('未提供登录凭证 code');
      }

      const response = await axios.get(
        `https://api.weixin.qq.com/sns/jscode2session?appid=${this.appId}&secret=${this.appSecret}&js_code=${code}&grant_type=authorization_code`
      );

      console.log('微信接口响应:', response.data);

      const { openid, session_key, unionid, errcode, errmsg } = response.data;

      if (errcode && errcode !== 0) {
        console.error('微信接口返回错误:', errcode, errmsg);
        throw new Error(`微信登录失败: ${errmsg} (${errcode})`);
      }

      if (!openid) {
        console.error('微信接口未返回 openid');
        throw new Error('获取openid失败');
      }

      console.log('获取 openid 成功:', openid);
      return { openid, session_key, unionid };
    } catch (error: any) {
      console.error('微信登录异常:', error.message);
      console.error('完整错误:', error);

      // 如果是 axios 错误，打印更详细的信息
      if (error.response) {
        console.error('HTTP 状态:', error.response.status);
        console.error('响应数据:', error.response.data);
      }

      throw new Error(`微信登录失败: ${error.message}`);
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
  async loginOrRegister(code: string, nickname?: string, avatarKey?: string): Promise<UserSettings> {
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
      // 用户已存在，更新昵称和头像（如果提供了）
      const updateData: any = {
        updated_at: new Date().toISOString(),
      };
      
      if (nickname && !existingUser.nickname) {
        updateData.nickname = nickname;
      }
      
      if (avatarKey && !existingUser.avatar_key) {
        updateData.avatar_key = avatarKey;
      }

      if (Object.keys(updateData).length > 1) {
        const { data: updatedUser } = await client
          .from('user_settings')
          .update(updateData)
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
        avatar_key: avatarKey || null,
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
      avatarKey: string;
      subscribe_daily_reminder: boolean;
      subscribe_deadline_reminder: boolean;
    }>
  ): Promise<UserSettings> {
    const client = getSupabaseClient();

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (settings.nickname !== undefined) {
      updateData.nickname = settings.nickname
    }
    if (settings.avatarKey !== undefined) {
      updateData.avatar_key = settings.avatarKey  // 数据库字段名是 snake_case
    }
    if (settings.subscribe_daily_reminder !== undefined) {
      updateData.subscribe_daily_reminder = settings.subscribe_daily_reminder
    }
    if (settings.subscribe_deadline_reminder !== undefined) {
      updateData.subscribe_deadline_reminder = settings.subscribe_deadline_reminder
    }

    const { data, error } = await client
      .from('user_settings')
      .update(updateData)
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
