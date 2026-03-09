import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { WechatModule } from '@/wechat/wechat.module';

@Module({
  imports: [WechatModule],
  providers: [SchedulerService],
})
export class SchedulerModule {}
