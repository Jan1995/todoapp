import { Injectable } from '@nestjs/common';
import axios from 'axios';

interface SubscribeMessageParams {
  touser: string; // 用户openid
  template_id: string; // 模板ID
  page?: string; // 小程序页面路径
  data: Record<string, { value: string }>; // 模板数据
}

@Injectable()
export class WechatService {
  private accessToken: string | null = null;
  private tokenExpireTime: number = 0;
  private readonly appId = process.env.WECHAT_APPID || '';
  private readonly appSecret = process.env.WECHAT_APPSECRET || '';

  // 获取access_token
  private async getAccessToken(): Promise<string> {
    const now = Date.now();

    // 如果token未过期，直接返回
    if (this.accessToken && now < this.tokenExpireTime) {
      return this.accessToken;
    }

    // 获取新的access_token
    try {
      const response = await axios.get(
        `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${this.appId}&secret=${this.appSecret}`
      );

      const { access_token, expires_in } = response.data;

      if (!access_token) {
        throw new Error('Failed to get access token');
      }

      // 缓存token，提前5分钟过期
      this.accessToken = access_token;
      this.tokenExpireTime = now + (expires_in - 300) * 1000;

      return access_token;
    } catch (error) {
      console.error('获取access_token失败:', error);
      throw new Error('Failed to get access token');
    }
  }

  // 发送订阅消息
  async sendSubscribeMessage(params: SubscribeMessageParams): Promise<boolean> {
    try {
      const accessToken = await this.getAccessToken();

      const response = await axios.post(
        `https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=${accessToken}`,
        {
          touser: params.touser,
          template_id: params.template_id,
          page: params.page || 'pages/index/index',
          data: params.data,
        }
      );

      const { errcode, errmsg } = response.data;

      if (errcode === 0) {
        console.log('订阅消息发送成功:', params.touser);
        return true;
      } else {
        console.error('订阅消息发送失败:', errcode, errmsg);
        return false;
      }
    } catch (error) {
      console.error('发送订阅消息异常:', error);
      return false;
    }
  }

  // 发送每日提醒
  async sendDailyReminder(openid: string, todoCount: number): Promise<boolean> {
    const templateId = process.env.WECHAT_DAILY_REMINDER_TEMPLATE_ID || '';

    if (!templateId) {
      console.warn('未配置每日提醒模板ID');
      return false;
    }

    const today = new Date();
    const dateStr = `${today.getMonth() + 1}月${today.getDate()}日`;

    return this.sendSubscribeMessage({
      touser: openid,
      template_id: templateId,
      page: 'pages/index/index',
      data: {
        thing1: { value: `今日待办事项` },
        number2: { value: todoCount.toString() },
        time3: { value: dateStr },
      },
    });
  }

  // 发送截止前提醒
  async sendDeadlineReminder(
    openid: string,
    title: string,
    deadline: string,
    priority: string
  ): Promise<boolean> {
    const templateId = process.env.WECHAT_DEADLINE_REMINDER_TEMPLATE_ID || '';

    if (!templateId) {
      console.warn('未配置截止提醒模板ID');
      return false;
    }

    const deadlineDate = new Date(deadline);
    const month = deadlineDate.getMonth() + 1;
    const day = deadlineDate.getDate();
    const hours = deadlineDate.getHours().toString().padStart(2, '0');
    const minutes = deadlineDate.getMinutes().toString().padStart(2, '0');

    return this.sendSubscribeMessage({
      touser: openid,
      template_id: templateId,
      page: 'pages/index/index',
      data: {
        thing1: { value: title.substring(0, 20) },  // 待办内容
        time2: { value: `${month}月${day}日 ${hours}:${minutes}` },  // 截止日期
        thing3: { value: '-' },  // 地点（暂无数据，填"-"）
        thing14: { value: '待办提醒' },  // 发起人
      },
    });
  }
}
