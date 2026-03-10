# 知识闯关游戏设计文档

## 📋 功能概述

在【休闲】页签实现知识闯关游戏，支持以下功能：
- 4 个分类：数学王子、历史大神、文艺青年、趣味百科
- 左右移动选择题答案的游戏玩法
- 随机出题，不固定顺序
- 实时排名统计
- 复活卡功能（看广告获得）

## 🗄️ 数据库设计

### 1. 题库表（quiz_questions）

```sql
CREATE TABLE quiz_questions (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  category VARCHAR(50) NOT NULL, -- 分类：math, history, literature, trivia
  question TEXT NOT NULL, -- 问题
  option_a TEXT NOT NULL, -- 选项A
  option_b TEXT NOT NULL, -- 选项B
  answer VARCHAR(10) NOT NULL, -- 答案：A 或 B
  difficulty INTEGER DEFAULT 1, -- 难度：1-简单，2-中等，3-困难
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 创建索引
CREATE INDEX idx_quiz_questions_category ON quiz_questions(category);
```

### 2. 成绩记录表（quiz_scores）

```sql
CREATE TABLE quiz_scores (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(36) NOT NULL,
  category VARCHAR(50) NOT NULL, -- 分类
  score INTEGER NOT NULL, -- 成绩（答对题数）
  max_questions INTEGER NOT NULL, -- 总题数
  used_revive BOOLEAN DEFAULT false, -- 是否使用复活卡
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user_settings(id) ON DELETE CASCADE
);

-- 创建索引
CREATE INDEX idx_quiz_scores_user_id ON quiz_scores(user_id);
CREATE INDEX idx_quiz_scores_category ON quiz_scores(category);
CREATE INDEX idx_quiz_scores_score ON quiz_scores(score DESC);
```

## 🎮 分类映射

| 中文名称 | 英文标识 | 说明 |
|---------|---------|------|
| 数学王子 | math | 数学类题目 |
| 历史大神 | history | 历史类题目 |
| 文艺青年 | literature | 文学艺术类题目 |
| 趣味百科 | trivia | 趣味知识类题目 |

## 🔌 API 接口设计

### 1. 获取分类列表

**接口**: `GET /api/quiz/categories`

**响应**:
```json
{
  "code": 200,
  "msg": "获取成功",
  "data": [
    {
      "key": "math",
      "name": "数学王子",
      "icon": "Calculator"
    },
    {
      "key": "history",
      "name": "历史大神",
      "icon": "Scroll"
    },
    {
      "key": "literature",
      "name": "文艺青年",
      "icon": "BookOpen"
    },
    {
      "key": "trivia",
      "name": "趣味百科",
      "icon": "Lightbulb"
    }
  ]
}
```

### 2. 开始游戏

**接口**: `POST /api/quiz/start`

**请求体**:
```json
{
  "category": "math",
  "questionCount": 10 // 题目数量（默认10）
}
```

**响应**:
```json
{
  "code": 200,
  "msg": "游戏开始",
  "data": {
    "sessionId": "xxx",
    "questions": [
      {
        "id": "xxx",
        "question": "1 + 1 = ?",
        "optionA": "2",
        "optionB": "3"
      }
      // ... 更多题目
    ]
  }
}
```

### 3. 提交答案

**接口**: `POST /api/quiz/answer`

**请求体**:
```json
{
  "sessionId": "xxx",
  "questionId": "xxx",
  "answer": "A",
  "questionIndex": 0 // 当前是第几题（从0开始）
}
```

**响应**:
```json
{
  "code": 200,
  "msg": "提交成功",
  "data": {
    "correct": true, // 答案是否正确
    "isFinished": false, // 是否完成所有题目
    "currentScore": 5, // 当前得分
    "totalQuestions": 10, // 总题数
    "usedRevive": false, // 是否已使用复活卡
    "canRevive": true // 是否可以使用复活卡
  }
}
```

**游戏失败响应**:
```json
{
  "code": 200,
  "msg": "游戏结束",
  "data": {
    "correct": false,
    "isFinished": true,
    "score": 5,
    "totalQuestions": 10,
    "correctAnswer": "A", // 正确答案
    "ranking": {
      "currentScore": 5,
      "bestScore": 8,
      "totalUsers": 1000,
      "usersWithLowerScore": 700, // 分数更低的人数
      "beatPercentage": 70 // 打败了70%的用户
    }
  }
}
```

### 4. 使用复活卡

**接口**: `POST /api/quiz/revive`

**请求体**:
```json
{
  "sessionId": "xxx"
}
```

**响应**:
```json
{
  "code": 200,
  "msg": "复活成功",
  "data": {
    "sessionId": "xxx",
    "questions": [
      {
        "id": "xxx",
        "question": "2 + 2 = ?",
        "optionA": "4",
        "optionB": "5"
      }
    ]
  }
}
```

### 5. 获取排名

**接口**: `GET /api/quiz/ranking?category=math`

**响应**:
```json
{
  "code": 200,
  "msg": "获取成功",
  "data": {
    "bestScore": 8,
    "totalUsers": 1000,
    "usersWithLowerScore": 700,
    "beatPercentage": 70
  }
}
```

## 📱 页面设计

### 1. 休闲页面（`pages/leisure/index.tsx`）

**功能**:
- 显示 4 个分类卡片
- 点击分类进入游戏
- 显示每个分类的最好成绩

**UI 结构**:
```
顶部标题 "知识闯关"
分类卡片网格（2列）
  - 图标
  - 分类名称
  - 最好成绩显示
```

### 2. 游戏页面（`pages/quiz/index.tsx`）

**功能**:
- 显示当前题目
- 左右两个选项
- 通过左右移动或点击选择答案
- 显示当前得分和进度
- 答错时显示复活弹窗

**UI 结构**:
```
顶部进度条（第x题/共10题）
当前题目
  - 题目内容
左右选项卡片
  - 左选项
  - 右选项
得分显示（答对x题）
复活弹窗（答错时显示）
  - 观看广告复活
  - 放弃查看结果
```

### 3. 结果页面（`pages/quiz/result.tsx`）

**功能**:
- 显示本次成绩
- 显示最好成绩
- 显示排名占比
- 再来一局按钮
- 返回分类列表按钮

**UI 结构**:
```
成绩展示
  - 本次得分
  - 最好成绩
排名展示
  - 打败了x%的用户
  - 共x位用户参与
操作按钮
  - 再来一局
  - 返回分类
```

## 🎮 游戏流程

```
1. 用户打开休闲页面
2. 选择分类
3. 开始游戏（随机出题）
4. 逐题答题（左右选择）
   - 答对：继续下一题
   - 答错：显示复活弹窗
     - 观看广告：复活继续
     - 放弃：显示结果页面
5. 完成所有题目或放弃
6. 显示结果页面（成绩、排名、最好成绩）
7. 选择再来一局或返回分类
```

## 🎨 UI 风格

遵循设计指南：
- 主色：蓝色系
- 卡片：圆角、阴影
- 间距：统一的 padding 和 gap
- 动画：左右移动、答题反馈动画

## 📊 排名计算逻辑

```typescript
// 计算排名占比
function calculateRanking(userScore: number, allScores: number[]) {
  const totalUsers = allScores.length
  const usersWithLowerScore = allScores.filter(score => score < userScore).length
  const beatPercentage = Math.floor((usersWithLowerScore / totalUsers) * 100)

  return {
    totalUsers,
    usersWithLowerScore,
    beatPercentage
  }
}
```

## 🔄 复活卡机制

- 每局游戏只能使用一次复活卡
- 复活后从答错的题目继续（不换题，给提示）
- 复活后需要看广告（模拟：点击按钮等待3秒）

## 📝 题库管理

**初始题库**:
- 每个分类至少 20 道题目
- 题目格式：二选一选择题
- 难度分布：简单 60%，中等 30%，困难 10%

**题库导入脚本**:
```typescript
// server/scripts/import-quiz-questions.ts
```

## 🚀 开发计划

1. ✅ 设计方案
2. ⏳ 数据库表创建
3. ⏳ 后端接口实现
4. ⏳ TabBar 配置和图标生成
5. ⏳ 前端页面实现
6. ⏳ 测试和优化
