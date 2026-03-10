import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class AuthService {
  // 发送验证码
  async sendVerificationCode(phone: string, type: 'login' | 'bind' | 'unbind' = 'login') {
    const client = getSupabaseClient();

    // 验证手机号格式
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      throw new Error('手机号格式不正确');
    }

    // 生成6位随机验证码
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // 设置过期时间（5分钟）
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    // 保存验证码到数据库
    const { error } = await client
      .from('verification_codes')
      .insert({
        phone,
        code,
        type,
        expires_at: expiresAt,
      });

    if (error) {
      throw new Error(`发送验证码失败: ${error.message}`);
    }

    // TODO: 实际调用短信服务发送验证码
    // 这里只是模拟，实际需要对接阿里云短信、腾讯云短信等服务
    console.log(`验证码发送成功: ${phone} -> ${code}`);

    // 模拟发送成功
    // 在实际生产环境中，这里需要调用短信服务 API
    // 例如：await this.smsService.sendSms(phone, code);

    return {
      success: true,
      message: '验证码已发送',
    };
  }

  // 验证验证码
  async verifyCode(phone: string, code: string, type: 'login' | 'bind' | 'unbind' = 'login') {
    const client = getSupabaseClient();

    // 清理过期的验证码
    await client
      .from('verification_codes')
      .delete()
      .lt('expires_at', new Date().toISOString());

    // 查询验证码
    const { data, error } = await client
      .from('verification_codes')
      .select('*')
      .eq('phone', phone)
      .eq('code', code)
      .eq('type', type)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) {
      throw new Error('验证码无效或已过期');
    }

    // 删除已使用的验证码
    await client
      .from('verification_codes')
      .delete()
      .eq('id', data.id);

    return { valid: true };
  }

  // 手机号登录
  async loginByPhone(phone: string, code: string) {
    // 验证验证码
    await this.verifyCode(phone, code, 'login');

    const client = getSupabaseClient();

    // 查询用户是否已存在
    const { data: existingUser, error: fetchError } = await client
      .from('user_settings')
      .select('*')
      .eq('phone', phone)
      .single();

    if (existingUser && !fetchError) {
      // 用户已存在，直接返回
      return existingUser;
    }

    // 创建新用户
    const { data: newUser, error: createError } = await client
      .from('user_settings')
      .insert({
        phone,
        openid: `phone_${phone}_${Date.now()}`, // 为手机号用户生成临时 openid
        nickname: `用户${phone.slice(-4)}`,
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

  // 绑定手机号（微信登录后绑定）
  async bindPhone(userId: string, phone: string, code: string) {
    // 验证验证码
    await this.verifyCode(phone, code, 'bind');

    const client = getSupabaseClient();

    // 检查手机号是否已被其他用户绑定
    const { data: existingUser, error: fetchError } = await client
      .from('user_settings')
      .select('*')
      .eq('phone', phone)
      .single();

    if (existingUser && !fetchError && existingUser.id !== userId) {
      throw new Error('该手机号已被其他用户绑定');
    }

    // 绑定手机号
    const { data, error } = await client
      .from('user_settings')
      .update({
        phone,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`绑定手机号失败: ${error.message}`);
    }

    return data;
  }

  // 解绑手机号
  async unbindPhone(userId: string, phone: string, code: string) {
    // 验证验证码
    await this.verifyCode(phone, code, 'unbind');

    const client = getSupabaseClient();

    // 解绑手机号
    const { data, error } = await client
      .from('user_settings')
      .update({
        phone: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .eq('phone', phone)
      .select()
      .single();

    if (error) {
      throw new Error(`解绑手机号失败: ${error.message}`);
    }

    return data;
  }
}
