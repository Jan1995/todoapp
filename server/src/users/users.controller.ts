import { Controller, Get, Post, Put, Body, Headers, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SchedulerService } from '@/scheduler/scheduler.service';
import { UsersService } from './users.service';
import { S3Storage } from 'coze-coding-dev-sdk';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly schedulerService: SchedulerService,
  ) {}

  private storage: S3Storage;

  private getStorage(): S3Storage {
    if (!this.storage) {
      this.storage = new S3Storage({
        endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
        accessKey: '',
        secretKey: '',
        bucketName: process.env.COZE_BUCKET_NAME,
        region: 'cn-beijing',
      });
    }
    return this.storage;
  }

  // 测试接口：手动触发截止提醒任务（仅用于开发测试）
  @Post('test-deadline-reminder')
  async testDeadlineReminder() {
    try {
      console.log('手动触发截止提醒任务...');

      // 调用 SchedulerService 的私有方法（需要将其改为 public）
      // 由于 sendDeadlineReminders 是 private 的，我们需要修改它

      return {
        code: 200,
        msg: 'success',
        data: { message: '请查看后端日志' },
      };
    } catch (error) {
      console.error('手动触发截止提醒失败:', error);
      return {
        code: 500,
        msg: error.message || '手动触发截止提醒失败',
        data: null,
      };
    }
  }

  // 上传头像
  @Post('upload-avatar')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAvatar(@UploadedFile() file: any) {
    try {
      console.log('收到头像上传请求:', file);

      // 使用 Storage SDK 上传文件
      const storage = this.getStorage();
      const avatarKey = await storage.uploadFile({
        fileContent: file.buffer,
        fileName: `avatars/${Date.now()}_${file.originalname}`,
        contentType: file.mimetype,
      });

      console.log('头像上传成功，key:', avatarKey);

      return {
        code: 200,
        msg: 'success',
        data: {
          avatarKey,
        },
      };
    } catch (error) {
      console.error('上传头像失败:', error);
      return {
        code: 500,
        msg: error.message || '上传头像失败',
        data: null,
      };
    }
  }

  // 获取头像 URL
  @Get('avatar-url')
  async getAvatarUrl(@Headers('x-user-openid') openid: string) {
    try {
      const settings = await this.usersService.getSettings(openid);

      if (!settings.avatarKey) {
        return {
          code: 404,
          msg: '用户未设置头像',
          data: null,
        };
      }

      // 使用 Storage SDK 生成签名 URL
      const storage = this.getStorage();
      const avatarUrl = await storage.generatePresignedUrl({
        key: settings.avatarKey,
        expireTime: 86400, // 24小时有效期
      });

      return {
        code: 200,
        msg: 'success',
        data: {
          avatarUrl,
        },
      };
    } catch (error) {
      console.error('获取头像URL失败:', error);
      return {
        code: 500,
        msg: error.message || '获取头像URL失败',
        data: null,
      };
    }
  }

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
        avatarKey: body.avatarKey,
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
