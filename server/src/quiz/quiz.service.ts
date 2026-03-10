import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export interface CategoryInfo {
  key: string;
  name: string;
  icon: string;
}

export interface StartGameResponse {
  sessionId: string;
  questions: Array<{
    id: string;
    question: string;
    optionA: string;
    optionB: string;
  }>;
}

export interface AnswerResponse {
  correct: boolean;
  isFinished: boolean;
  currentScore: number;
  totalQuestions: number;
  usedRevive: boolean;
  canRevive: boolean;
  correctAnswer?: string;
  ranking?: {
    currentScore: number;
    bestScore: number;
    totalUsers: number;
    usersWithLowerScore: number;
    beatPercentage: number;
  };
}

export interface RankingInfo {
  currentScore: number;
  bestScore: number;
  totalUsers: number;
  usersWithLowerScore: number;
  beatPercentage: number;
}

// 游戏会话存储（生产环境应使用Redis）
const gameSessions = new Map<string, {
  userId: string;
  category: string;
  questions: Array<{
    id: string;
    question: string;
    optionA: string;
    optionB: string;
    answer: string;
  }>;
  currentIndex: number;
  score: number;
  usedRevive: boolean;
}>();

@Injectable()
export class QuizService {
  // 获取分类列表
  getCategories(): CategoryInfo[] {
    return [
      {
        key: 'math',
        name: '数学王子',
        icon: 'Calculator'
      },
      {
        key: 'history',
        name: '历史大神',
        icon: 'Scroll'
      },
      {
        key: 'literature',
        name: '文艺青年',
        icon: 'BookOpen'
      },
      {
        key: 'trivia',
        name: '趣味百科',
        icon: 'Lightbulb'
      }
    ];
  }

  // 开始游戏
  async startGame(userId: string, category: string, questionCount: number = 10): Promise<StartGameResponse> {
    try {
      const client = getSupabaseClient();

      console.log('[QuizService] 开始获取题目，category:', category);
      console.log('[QuizService] Supabase URL:', process.env.COZE_SUPABASE_URL || process.env.DATABASE_URL);
      console.log('[QuizService] 测试连接，查询所有表...');
      
      // 测试查询，看看是否能找到表
      const { data: testData, error: testError } = await client
        .from('quiz_questions')
        .select('id')
        .limit(1);
      
      console.log('[QuizService] 测试查询结果:', { testData, testError });

      // 获取该分类下的所有题目
      const { data: allQuestions, error } = await client
        .from('quiz_questions')
        .select('*')
        .eq('category', category);

      console.log('[QuizService] 查询结果，error:', error, 'data count:', allQuestions?.length);

      if (error) {
        console.error('[QuizService] 查询失败，错误详情:', error);
        throw new Error(`获取题目失败: ${error.message}`);
      }

      if (!allQuestions || allQuestions.length === 0) {
        console.warn('[QuizService] 该分类下暂无题目');
        throw new Error('该分类下暂无题目');
      }

      // 随机打乱并取指定数量
      const shuffled = allQuestions.sort(() => Math.random() - 0.5);
      const selectedQuestions = shuffled.slice(0, Math.min(questionCount, allQuestions.length));

      console.log('[QuizService] 选择了', selectedQuestions.length, '道题目');

      // 生成会话ID
      const sessionId = `${Date.now()}-${Math.random().toString(36).substring(2)}`;

      // 存储游戏会话
      gameSessions.set(sessionId, {
        userId,
        category,
        questions: selectedQuestions,
        currentIndex: 0,
        score: 0,
        usedRevive: false,
      });

      // 返回题目（不包含答案）
      return {
        sessionId,
        questions: selectedQuestions.map((q: any) => ({
          id: q.id,
          question: q.question,
          optionA: q.option_a,
          optionB: q.option_b,
        }))
      };
    } catch (error) {
      console.error('[QuizService] 启动游戏失败:', error);
      throw new Error('获取题目失败');
    }
  }

  // 提交答案
  async submitAnswer(sessionId: string, questionId: string, answer: string): Promise<AnswerResponse> {
    const session = gameSessions.get(sessionId);

    if (!session) {
      throw new Error('游戏会话不存在');
    }

    const currentQuestion = session.questions[session.currentIndex];

    if (!currentQuestion || currentQuestion.id !== questionId) {
      throw new Error('题目不匹配');
    }

    const isCorrect = answer === currentQuestion.answer;

    if (isCorrect) {
      // 答对
      session.score++;
      session.currentIndex++;

      // 检查是否完成所有题目
      const isFinished = session.currentIndex >= session.questions.length;

      if (isFinished) {
        // 保存成绩
        await this.saveScore(
          session.userId,
          session.category,
          session.score,
          session.questions.length,
          session.usedRevive
        );

        // 获取排名
        const ranking = await this.getRanking(session.userId, session.category, session.score);

        // 删除会话
        gameSessions.delete(sessionId);

        return {
          correct: true,
          isFinished: true,
          currentScore: session.score,
          totalQuestions: session.questions.length,
          usedRevive: session.usedRevive,
          canRevive: false,
          ranking
        };
      }

      return {
        correct: true,
        isFinished: false,
        currentScore: session.score,
        totalQuestions: session.questions.length,
        usedRevive: session.usedRevive,
        canRevive: !session.usedRevive
      };
    } else {
      // 答错
      const canRevive = !session.usedRevive;

      if (!canRevive) {
        // 不能复活，游戏结束
        await this.saveScore(
          session.userId,
          session.category,
          session.score,
          session.questions.length,
          session.usedRevive
        );

        // 获取排名
        const ranking = await this.getRanking(session.userId, session.category, session.score);

        // 删除会话
        gameSessions.delete(sessionId);

        return {
          correct: false,
          isFinished: true,
          currentScore: session.score,
          totalQuestions: session.questions.length,
          usedRevive: session.usedRevive,
          canRevive: false,
          correctAnswer: currentQuestion.answer,
          ranking
        };
      }

      return {
        correct: false,
        isFinished: false,
        currentScore: session.score,
        totalQuestions: session.questions.length,
        usedRevive: session.usedRevive,
        canRevive: true,
        correctAnswer: currentQuestion.answer
      };
    }
  }

  // 复活
  async revive(sessionId: string): Promise<StartGameResponse> {
    const session = gameSessions.get(sessionId);

    if (!session) {
      throw new Error('游戏会话不存在');
    }

    if (session.usedRevive) {
      throw new Error('已使用过复活卡');
    }

    // 标记已使用复活卡
    session.usedRevive = true;

    // 返回当前题目
    const currentQuestion = session.questions[session.currentIndex];

    return {
      sessionId,
      questions: [{
        id: currentQuestion.id,
        question: currentQuestion.question,
        optionA: currentQuestion.optionA,
        optionB: currentQuestion.optionB,
      }]
    };
  }

  // 获取排名
  async getRanking(userId: string, category: string, currentScore: number): Promise<RankingInfo> {
    const client = getSupabaseClient();

    // 获取用户最好成绩
    const { data: bestScoreData } = await client
      .from('quiz_scores')
      .select('score')
      .eq('user_id', userId)
      .eq('category', category)
      .order('score', { ascending: false })
      .limit(1);

    const bestScore = bestScoreData && bestScoreData.length > 0 ? bestScoreData[0].score : currentScore;

    // 获取该分类下所有用户的最高分
    const { data: allUserScores } = await client
      .from('quiz_scores')
      .select('user_id, score')
      .eq('category', category);

    if (!allUserScores || allUserScores.length === 0) {
      return {
        currentScore,
        bestScore: currentScore,
        totalUsers: 0,
        usersWithLowerScore: 0,
        beatPercentage: 0
      };
    }

    // 计算每个用户的最高分
    const userMaxScores = new Map<string, number>();
    allUserScores.forEach((record: any) => {
      const currentMax = userMaxScores.get(record.user_id) || 0;
      if (record.score > currentMax) {
        userMaxScores.set(record.user_id, record.score);
      }
    });

    const totalUsers = userMaxScores.size;

    // 计算有多少用户分数低于当前用户最好成绩
    let usersWithLowerScore = 0;
    userMaxScores.forEach(score => {
      if (score < bestScore) {
        usersWithLowerScore++;
      }
    });

    const beatPercentage = totalUsers > 0 ? Math.floor((usersWithLowerScore / totalUsers) * 100) : 0;

    return {
      currentScore,
      bestScore,
      totalUsers,
      usersWithLowerScore,
      beatPercentage
    };
  }

  // 保存成绩
  private async saveScore(userId: string, category: string, score: number, maxQuestions: number, usedRevive: boolean): Promise<void> {
    const client = getSupabaseClient();

    const { error } = await client
      .from('quiz_scores')
      .insert({
        user_id: userId,
        category,
        score,
        max_questions: maxQuestions,
        used_revive: usedRevive
      });

    if (error) {
      console.error('保存成绩失败:', error);
    }
  }

  // 获取分类下最好成绩
  async getCategoryBestScore(userId: string, category: string): Promise<number> {
    const client = getSupabaseClient();

    const { data } = await client
      .from('quiz_scores')
      .select('score')
      .eq('user_id', userId)
      .eq('category', category)
      .order('score', { ascending: false })
      .limit(1);

    return data && data.length > 0 ? data[0].score : 0;
  }
}
