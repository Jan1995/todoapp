import { Controller, Get, Post, Body, Query, BadRequestException } from '@nestjs/common';
import { QuizService, CategoryInfo, StartGameResponse, AnswerResponse, RankingInfo } from './quiz.service';

@Controller('quiz')
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  // 获取分类列表
  @Get('categories')
  getCategories(): { code: number; msg: string; data: CategoryInfo[] } {
    const categories = this.quizService.getCategories();
    return {
      code: 200,
      msg: '获取成功',
      data: categories
    };
  }

  // 开始游戏
  @Post('start')
  async startGame(
    @Body() body: { userId: string; category: string; questionCount?: number }
  ): Promise<{ code: number; msg: string; data: StartGameResponse }> {
    try {
      const { userId, category, questionCount = 10 } = body;

      if (!userId || !category) {
        throw new BadRequestException('缺少必要参数');
      }

      const result = await this.quizService.startGame(userId, category, questionCount);

      return {
        code: 200,
        msg: '游戏开始',
        data: result
      };
    } catch (error: any) {
      throw new BadRequestException(error.message || '游戏启动失败');
    }
  }

  // 提交答案
  @Post('answer')
  async submitAnswer(
    @Body() body: { sessionId: string; questionId: string; answer: string }
  ): Promise<{ code: number; msg: string; data: AnswerResponse }> {
    try {
      const { sessionId, questionId, answer } = body;

      if (!sessionId || !questionId || !answer) {
        throw new BadRequestException('缺少必要参数');
      }

      const result = await this.quizService.submitAnswer(sessionId, questionId, answer);

      return {
        code: 200,
        msg: result.isFinished ? '游戏结束' : '提交成功',
        data: result
      };
    } catch (error: any) {
      throw new BadRequestException(error.message || '提交失败');
    }
  }

  // 复活
  @Post('revive')
  async revive(
    @Body() body: { sessionId: string }
  ): Promise<{ code: number; msg: string; data: StartGameResponse }> {
    try {
      const { sessionId } = body;

      if (!sessionId) {
        throw new BadRequestException('缺少sessionId');
      }

      const result = await this.quizService.revive(sessionId);

      return {
        code: 200,
        msg: '复活成功',
        data: result
      };
    } catch (error: any) {
      throw new BadRequestException(error.message || '复活失败');
    }
  }

  // 获取排名
  @Get('ranking')
  async getRanking(
    @Query('userId') userId: string,
    @Query('category') category: string,
    @Query('currentScore') currentScore: string
  ): Promise<{ code: number; msg: string; data: RankingInfo }> {
    try {
      if (!userId || !category || !currentScore) {
        throw new BadRequestException('缺少必要参数');
      }

      const result = await this.quizService.getRanking(userId, category, parseInt(currentScore));

      return {
        code: 200,
        msg: '获取成功',
        data: result
      };
    } catch (error: any) {
      throw new BadRequestException(error.message || '获取失败');
    }
  }

  // 获取分类最好成绩
  @Get('best-score')
  async getBestScore(
    @Query('userId') userId: string,
    @Query('category') category: string
  ): Promise<{ code: number; msg: string; data: { score: number } }> {
    try {
      if (!userId || !category) {
        throw new BadRequestException('缺少必要参数');
      }

      const score = await this.quizService.getCategoryBestScore(userId, category);

      return {
        code: 200,
        msg: '获取成功',
        data: { score }
      };
    } catch (error: any) {
      throw new BadRequestException(error.message || '获取失败');
    }
  }
}
