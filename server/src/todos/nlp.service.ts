import { Injectable } from '@nestjs/common';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

@Injectable()
export class NLPService {
  private client: LLMClient;

  constructor() {
    const config = new Config();
    this.client = new LLMClient(config);
  }

  async parseTodo(text: string): Promise<{
    title: string;
    category: string;
    deadline: string;
    priority: string;
  }> {
    const systemPrompt = `你是一个待办事项解析助手。你的任务是从用户的自然语言输入中提取待办事项的关键信息。

分类范围：仅限以下5个分类
- 生活
- 工作
- 学习
- 休闲
- 社交

优先级范围：仅限以下3个优先级
- 高
- 中
- 低

截止时间格式：ISO 8601格式（例如：2025-01-20T18:00:00Z）

规则：
1. 如果用户没有明确说明分类，默认使用"工作"
2. 如果用户没有明确说明优先级，默认使用"中"
3. 如果用户没有明确说明时间，默认设置为明天的18:00
4. 如果用户说"明天"，计算明天的日期
5. 如果用户说"后天"，计算后天的日期
6. 时间需要转换为ISO 8601格式

请以JSON格式返回结果，不要包含任何其他文字。JSON格式如下：
{
  "title": "待办事项标题",
  "category": "分类",
  "deadline": "ISO 8601格式时间",
  "priority": "优先级"
}`;

    const userPrompt = `请解析以下待办事项：${text}`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt },
    ];

    try {
      const response = await this.client.invoke(messages, {
        temperature: 0.3,
      });

      // 尝试解析 JSON
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);

        // 验证分类
        const validCategories = ['生活', '工作', '学习', '休闲', '社交'];
        if (!validCategories.includes(parsed.category)) {
          parsed.category = '工作';
        }

        // 验证优先级
        const validPriorities = ['高', '中', '低'];
        if (!validPriorities.includes(parsed.priority)) {
          parsed.priority = '中';
        }

        // 验证截止时间
        if (!parsed.deadline) {
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          tomorrow.setHours(18, 0, 0, 0);
          parsed.deadline = tomorrow.toISOString();
        }

        return parsed;
      } else {
        // 如果无法解析JSON，返回默认值
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(18, 0, 0, 0);

        return {
          title: text,
          category: '工作',
          deadline: tomorrow.toISOString(),
          priority: '中',
        };
      }
    } catch (error) {
      console.error('LLM解析失败:', error);

      // 返回默认值
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(18, 0, 0, 0);

      return {
        title: text,
        category: '工作',
        deadline: tomorrow.toISOString(),
        priority: '中',
      };
    }
  }
}
