import { Module } from '@nestjs/common';
import { TodosController } from './todos.controller';
import { TodosService } from './todos.service';
import { NLPService } from './nlp.service';

@Module({
  controllers: [TodosController],
  providers: [TodosService, NLPService],
})
export class TodosModule {}
