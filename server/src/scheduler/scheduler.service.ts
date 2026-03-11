import { Injectable, OnModuleInit } from '@nestjs/common';
import * as cron from 'node-cron';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { WechatService } from '@/wechat/wechat.service';

@Injectable()
export class SchedulerService implements OnModuleInit {
  constructor(private readonly wechatService: WechatService) {}

  onModuleInit() {
    // 每天早上8点发送当日待办提醒
    cron.schedule('0 8 * * *', () => {
      this.sendDailyReminders();
    });

    // 每小时检查是否有截止前2小时的待办
    cron.schedule('0 * * * *', () => {
      this.sendDeadlineReminders();
    });

    console.log('定时任务已启动');
    console.log('- 每日提醒：每天早上8点');
    console.log('- 截止提醒：每小时检查');
  }

  // 发送每日提醒
  private async sendDailyReminders() {
    try {
      console.log('开始执行每日提醒任务...');

      const client = getSupabaseClient();

      // 获取所有开启每日提醒的用户
      const { data: users, error: userError } = await client
        .from('user_settings')
        .select('id, openid, subscribe_daily_reminder')
        .eq('subscribe_daily_reminder', true);

      if (userError || !users) {
        console.error('获取用户列表失败:', userError);
        return;
      }

      for (const user of users) {
        // 获取今日未完成的待办数量
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const { count, error: countError } = await client
          .from('todos')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('completed', false)
          .gte('deadline', today.toISOString())
          .lt('deadline', tomorrow.toISOString());

        if (countError) {
          console.error(`获取用户${user.openid}的待办数量失败:`, countError);
          continue;
        }

        // 如果有待办事项，发送提醒
        if (count && count > 0) {
          await this.wechatService.sendDailyReminder(user.openid, count);
        }
      }

      console.log('每日提醒任务执行完成');
    } catch (error) {
      console.error('执行每日提醒任务失败:', error);
    }
  }

  // 发送截止前2小时提醒
  private async sendDeadlineReminders() {
    try {
      console.log('开始执行截止提醒任务...');

      const client = getSupabaseClient();

      // 计算截止前2小时的时间范围
      const now = new Date();
      const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);

      // 获取所有开启截止提醒的用户的待办事项
      const { data: users, error: userError } = await client
        .from('user_settings')
        .select('id, openid, subscribe_deadline_reminder')
        .eq('subscribe_deadline_reminder', true);

      if (userError || !users) {
        console.error('获取用户列表失败:', userError);
        return;
      }

      for (const user of users) {
        // 获取2小时内截止且未完成、未发送提醒的待办事项
        const { data: todos, error: todosError } = await client
          .from('todos')
          .select('*')
          .eq('user_id', user.id)
          .eq('completed', false)
          .gte('deadline', now.toISOString())
          .lte('deadline', twoHoursLater.toISOString())
          .is('remind_sent_at', null);

        if (todosError || !todos) {
          console.error(`获取用户${user.openid}的待办列表失败:`, todosError);
          continue;
        }

        // 发送提醒
        for (const todo of todos) {
          await this.wechatService.sendDeadlineReminder(
            user.openid,
            todo.title,
            todo.deadline,
            todo.priority
          );

          // 更新提醒发送时间
          await client
            .from('todos')
            .update({ remind_sent_at: new Date().toISOString() })
            .eq('id', todo.id);
        }
      }

      console.log('截止提醒任务执行完成');
    } catch (error) {
      console.error('执行截止提醒任务失败:', error);
    }
  }
}
