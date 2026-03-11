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
        subscribeDailyReminder: body.subscribeDailyReminder,
        subscribeDeadlineReminder: body.subscribeDeadlineReminder,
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

  // 获取或创建用户（登录时调用）
  @Post('login')
  async login(@Body() body: any) {
    try {
      const { openid, nickname } = body;
      const user = await this.usersService.getOrCreateUser(openid);

      // 如果提供了昵称，更新用户昵称
      if (nickname && !user.nickname) {
        const updatedUser = await this.usersService.updateSettings(openid, {
          nickname,
        });
        return {
          code: 200,
          msg: 'success',
          data: updatedUser,
        };
      }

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
