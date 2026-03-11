import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { TodosModule } from '@/todos/todos.module';
import { WechatModule } from '@/wechat/wechat.module';
import { SchedulerModule } from '@/scheduler/scheduler.module';
import { UsersModule } from '@/users/users.module';

@Module({
  imports: [TodosModule, WechatModule, SchedulerModule, UsersModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
