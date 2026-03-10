import { Controller, Post, Body, Headers } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // 发送验证码
  @Post('send-code')
  async sendCode(@Body() body: any) {
    try {
      const { phone, type } = body;
      const result = await this.authService.sendVerificationCode(phone, type);
      return {
        code: 200,
        msg: 'success',
        data: result,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || '发送验证码失败',
        data: null,
      };
    }
  }

  // 手机号登录
  @Post('login-phone')
  async loginByPhone(@Body() body: any) {
    try {
      const { phone, code } = body;

      if (!phone || !code) {
        throw new Error('缺少必要参数');
      }

      const user = await this.authService.loginByPhone(phone, code);
      return {
        code: 200,
        msg: 'success',
        data: user,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || '登录失败',
        data: null,
      };
    }
  }

  // 绑定手机号
  @Post('bind-phone')
  async bindPhone(@Headers('x-user-id') userId: string, @Body() body: any) {
    try {
      const { phone, code } = body;

      if (!userId) {
        throw new Error('未登录');
      }

      if (!phone || !code) {
        throw new Error('缺少必要参数');
      }

      const user = await this.authService.bindPhone(userId, phone, code);
      return {
        code: 200,
        msg: 'success',
        data: user,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || '绑定失败',
        data: null,
      };
    }
  }

  // 解绑手机号
  @Post('unbind-phone')
  async unbindPhone(@Headers('x-user-id') userId: string, @Body() body: any) {
    try {
      const { phone, code } = body;

      if (!userId) {
        throw new Error('未登录');
      }

      if (!phone || !code) {
        throw new Error('缺少必要参数');
      }

      const user = await this.authService.unbindPhone(userId, phone, code);
      return {
        code: 200,
        msg: 'success',
        data: user,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || '解绑失败',
        data: null,
      };
    }
  }
}
