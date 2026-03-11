import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { users, type User, type InsertUser } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';

interface WechatLoginResponse {
  openid: string;
  session_key: string;
  errcode?: number;
  errmsg?: string;
}

@Injectable()
export class AuthService {
  constructor(private readonly configService: ConfigService) {}

  async login(code: string): Promise<User> {
    const appId = this.configService.get<string>('WECHAT_MINI_APP_ID');
    const appSecret = this.configService.get<string>('WECHAT_MINI_APP_SECRET');

    if (!appId || !appSecret) {
      throw new UnauthorizedException('微信小程序配置未完成');
    }

    // 调用微信登录接口获取 openid
    const wxResponse = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${appSecret}&js_code=${code}&grant_type=authorization_code`
    );

    const wxData = (await wxResponse.json()) as WechatLoginResponse;

    if (wxData.errcode) {
      throw new UnauthorizedException(`微信登录失败: ${wxData.errmsg}`);
    }

    const { openid } = wxData;

    // 查询或创建用户
    const client = getSupabaseClient();
    const { data: existingUsers } = await client
      .from('users')
      .select('*')
      .eq('openid', openid)
      .limit(1);

    if (existingUsers && existingUsers.length > 0) {
      return existingUsers[0] as User;
    }

    // 创建新用户
    const { data: newUser } = await client
      .from('users')
      .insert({
        openid,
        nickname: '微信用户',
        avatar: '',
      } as InsertUser)
      .select()
      .single();

    return newUser as User;
  }
}
