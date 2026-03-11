import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() body: { code: string }) {
    try {
      const user = await this.authService.login(body.code);
      return {
        code: 200,
        msg: 'success',
        data: user,
      };
    } catch (error) {
      return {
        code: 401,
        msg: error.message || '登录失败',
        data: null,
      };
    }
  }
}
