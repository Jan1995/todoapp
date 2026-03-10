# 知识闯关游戏题库扩展部署指南

## 📋 更新内容

### 1. TabBar 恢复为四个页签

- ✅ **待办**（List 图标）
- ✅ **添加**（Plus 图标）
- ✅ **休闲**（Sparkles 图标）
- ✅ **我的**（User 图标）

### 2. 题库扩展至 400 道

每个分类包含 100 道题目：

| 分类 | 题目数量 | 难度分布 |
|------|---------|---------|
| 数学王子 | 100 道 | 简单 70%、中等 25%、困难 5% |
| 历史大神 | 100 道 | 简单 60%、中等 30%、困难 10% |
| 文艺青年 | 100 道 | 简单 65%、中等 30%、困难 5% |
| 趣味百科 | 100 道 | 简单 75%、中等 20%、困难 5% |
| **总计** | **400 道** | - |

## 🗄️ 数据库部署步骤

### 步骤 1：创建表结构（如果还没创建）

在 Supabase 的 SQL Editor 中执行：

```bash
# 执行 server/migrations/add_quiz_tables.sql
```

**包含内容**：
- 创建 `quiz_questions` 表（题库）
- 创建 `quiz_scores` 表（成绩记录）
- 创建索引

### 步骤 2：插入 400 道题目

在 Supabase 的 SQL Editor 中执行：

```bash
# 执行 server/migrations/insert_quiz_questions.sql
```

**包含内容**：
- 数学王子：100 道题目
- 历史大神：100 道题目
- 文艺青年：100 道题目
- 趣味百科：100 道题目

**注意**：
- 如果之前已插入过题目，可以先删除旧数据：
  ```sql
  DELETE FROM quiz_questions;
  ```
- 然后重新执行插入脚本

## ✅ 验证题库

在 Supabase 的 Table Editor 中查看：

```sql
-- 查看每个分类的题目数量
SELECT category, COUNT(*) as count
FROM quiz_questions
GROUP BY category;
```

**预期结果**：
```
category    | count
------------+-------
math        | 100
history     | 100
literature  | 100
trivia      | 100
```

## 🎮 测试游戏

### 1. 测试分类选择

1. 刷新预览页面
2. 点击【休闲】Tab
3. 查看是否有 4 个分类卡片

### 2. 测试游戏流程

1. 点击任意分类（如"数学王子"）
2. 进入答题页面
3. 左右点击选择答案
4. 完成后查看结果

### 3. 验证题目随机性

多次开始游戏，确认题目顺序不重复。

## 📝 题目示例

### 数学王子（数学类）

- 简单：`1 + 1 = ?` A.2 B.3
- 中等：`11 × 11 = ?` A.121 B.131
- 困难：`2/3 + 1/6 = ?` A.5/6 B.3/6

### 历史大神（历史类）

- 简单：`中国历史上第一个皇帝是谁？` A.秦始皇 B.汉武帝
- 中等：`三国归晋是在哪一年？` A.公元265年 B.公元280年
- 困难：`商鞅变法发生在哪个国家？` A.秦国 B.楚国

### 文艺青年（文学类）

- 简单：`《红楼梦》的作者是谁？` A.曹雪芹 B.吴承恩
- 中等：`《诗经》分为哪三个部分？` A.风、雅、颂 B.赋、比、兴
- 困难：`《离骚》是中国最长的？` A.抒情诗 B.叙事诗

### 趣味百科（常识类）

- 简单：`地球上最大的海洋是？` A.太平洋 B.大西洋
- 中等：`DNA的形状是？` A.双螺旋 B.单螺旋
- 困难：`生态平衡是指？` A.生物数量和种类相对稳定 B.所有生物数量相等

## 🔧 题库管理

### 添加新题目

```sql
INSERT INTO quiz_questions (category, question, option_a, option_b, answer, difficulty)
VALUES ('math', '你的问题', '选项A', '选项B', 'A', 1);
```

### 修改题目

```sql
UPDATE quiz_questions
SET question = '修改后的问题'
WHERE id = '题目ID';
```

### 删除题目

```sql
DELETE FROM quiz_questions
WHERE id = '题目ID';
```

### 查询特定分类的题目

```sql
SELECT * FROM quiz_questions
WHERE category = 'math'
ORDER BY difficulty, RANDOM()
LIMIT 10;
```

## 📊 难度级别说明

| 难度 | 说明 | 示例 |
|------|------|------|
| 1 | 简单 | 基础知识，大多数人都能答对 |
| 2 | 中等 | 需要一定知识储备 |
| 3 | 困难 | 需要专业知识或深度思考 |

## 🎯 后续优化建议

### 1. 题库扩展

- 每个分类扩展到 200-500 道
- 添加多选题（三选一、四选一）
- 添加判断题

### 2. 智能出题

- 根据用户水平调整难度
- 避免重复出现相同题目
- 记录用户错题本

### 3. 答题统计

- 分析各题目的正确率
- 优化难度分类
- 调整出题策略

### 4. 社交功能

- 好友对战
- 排行榜
- 成就系统

## ⚠️ 注意事项

### 数据库操作

- 执行 SQL 脚本前建议备份数据
- 删除题目前确认没有用户正在答题
- 定期检查题库完整性

### 性能优化

- 题库数据量大时建议添加缓存
- 定期清理过期游戏会话
- 优化查询索引

### 用户体验

- 避免题目内容过长
- 选项长度尽量一致
- 确保答案唯一正确

## 📚 相关文件

- **配置文件**：`src/app.config.ts`
- **SQL 脚本**：
  - `server/migrations/add_quiz_tables.sql`（表结构）
  - `server/migrations/insert_quiz_questions.sql`（400道题目）
- **前端页面**：
  - `src/pages/leisure/index.tsx`（分类选择）
  - `src/pages/quiz/index.tsx`（答题页面）
  - `src/pages/quiz/result.tsx`（结果页面）
- **后端接口**：
  - `server/src/quiz/quiz.service.ts`
  - `server/src/quiz/quiz.controller.ts`

## 🎉 部署完成

完成以上步骤后：

✅ TabBar 恢复为 4 个页签
✅ 题库包含 400 道题目
✅ 游戏功能完整可用
✅ 可以开始答题挑战！

**刷新预览页面即可看到更新！** 🎮
