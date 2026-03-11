import { Controller, Get, Post, Put, Delete, Body, Param, Headers } from '@nestjs/common';
import { TodosService } from './todos.service';
import { NLPService } from './nlp.service';

@Controller('todos')
export class TodosController {
  constructor(
    private readonly todosService: TodosService,
    private readonly nlpService: NLPService
  ) {}

  @Get()
  async findAll(@Headers('x-user-id') userId: string) {
    try {
      const data = await this.todosService.findAll(userId);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || 'Failed to fetch todos',
        data: null,
      };
    }
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    try {
      const data = await this.todosService.findOne(id);
      if (!data) {
        return {
          code: 404,
          msg: 'Todo not found',
          data: null,
        };
      }
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || 'Failed to fetch todo',
        data: null,
      };
    }
  }

  @Post()
  async create(@Headers('x-user-id') userId: string, @Body() body: any) {
    try {
      const data = await this.todosService.create({
        ...body,
        userId,
      });
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || 'Failed to create todo',
        data: null,
      };
    }
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    try {
      const data = await this.todosService.update(id, body);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || 'Failed to update todo',
        data: null,
      };
    }
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    try {
      await this.todosService.remove(id);
      return {
        code: 200,
        msg: 'success',
        data: null,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || 'Failed to delete todo',
        data: null,
      };
    }
  }

  @Post('parse')
  async parse(@Body() body: any) {
    try {
      const parsed = await this.nlpService.parseTodo(body.text);
      return {
        code: 200,
        msg: 'success',
        data: parsed,
      };
    } catch (error) {
      return {
        code: 500,
        msg: error.message || 'Failed to parse todo',
        data: null,
      };
    }
  }
}
