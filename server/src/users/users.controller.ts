import { Controller, Get, Post, Put, Body, Headers } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // 获取用户设置
  @Get('settings')
  async getSettings(@Headers('x-user-openid') openid: string) {
    try {
      const settings = await this.usersService.getSettings(openid);
      return {
        code: 200,
        msg: 'success',
        data: settings,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || '获取用户设置失败',
        data: null,
      };
    }
  }

  // 更新用户设置
  @Put('settings')
  async updateSettings(
    @Headers('x-user-openid') openid: string,
    @Body() body: any
  ) {
    try {
      const settings = await this.usersService.updateSettings(openid, {
        nickname: body.nickname,
        subscribe_daily_reminder: body.subscribe_daily_reminder,
        subscribe_deadline_reminder: body.subscribe_deadline_reminder,
      });
      return {
        code: 200,
        msg: 'success',
        data: settings,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || '更新用户设置失败',
        data: null,
      };
    }
  }

  // 微信登录
  @Post('login')
  async login(@Body() body: any) {
    try {
      const { code, nickname, openid } = body;

      // 如果直接提供了 openid，使用降级登录（用于 H5 环境）
      if (openid) {
        const user = await this.usersService.loginOrRegisterByOpenid(openid, nickname);

        return {
          code: 200,
          msg: 'success',
          data: user,
        };
      }

      // 否则使用 code 登录（微信小程序环境）
      if (!code) {
        return {
          code: 400,
          msg: '缺少登录凭证',
          data: null,
        };
      }

      const user = await this.usersService.loginOrRegister(code, nickname);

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
}
