-- 创建题库表
CREATE TABLE IF NOT EXISTS quiz_questions (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  category VARCHAR(50) NOT NULL,
  question TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  answer VARCHAR(10) NOT NULL,
  difficulty INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_quiz_questions_category ON quiz_questions(category);

-- 创建成绩记录表
CREATE TABLE IF NOT EXISTS quiz_scores (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(36) NOT NULL,
  category VARCHAR(50) NOT NULL,
  score INTEGER NOT NULL,
  max_questions INTEGER NOT NULL,
  used_revive BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user_settings(id) ON DELETE CASCADE
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_quiz_scores_user_id ON quiz_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_scores_category ON quiz_scores(category);
CREATE INDEX IF NOT EXISTS idx_quiz_scores_score ON quiz_scores(score DESC);

-- 插入示例题目（数学王子）
INSERT INTO quiz_questions (category, question, option_a, option_b, answer, difficulty) VALUES
('math', '1 + 1 = ?', '2', '3', 'A', 1),
('math', '2 + 2 = ?', '4', '5', 'A', 1),
('math', '3 × 3 = ?', '6', '9', 'B', 1),
('math', '100 - 10 = ?', '90', '110', 'A', 1),
('math', '12 ÷ 4 = ?', '3', '4', 'A', 1),
('math', '15 + 25 = ?', '40', '50', 'A', 1),
('math', '7 × 8 = ?', '54', '56', 'B', 1),
('math', '1000 ÷ 10 = ?', '100', '10', 'A', 1),
('math', '25 × 4 = ?', '100', '200', 'A', 1),
('math', '99 + 1 = ?', '100', '110', 'A', 1);

-- 插入示例题目（历史大神）
INSERT INTO quiz_questions (category, question, option_a, option_b, answer, difficulty) VALUES
('history', '中国历史上第一个皇帝是谁？', '秦始皇', '汉武帝', 'A', 1),
('history', '三国时期，谁建立了蜀汉？', '曹操', '刘备', 'B', 1),
('history', '唐朝的开国皇帝是谁？', '李渊', '李世民', 'A', 1),
('history', '明朝最后一位皇帝是？', '崇祯', '万历', 'A', 1),
('history', '丝绸之路的开辟者是？', '张骞', '班超', 'A', 1),
('history', '赤壁之战中，谁火攻曹操？', '诸葛亮', '周瑜', 'B', 1),
('history', '贞观之治的皇帝是？', '唐太宗', '唐高宗', 'A', 1),
('history', '清朝第一位皇帝是？', '顺治', '康熙', 'A', 1),
('history', '秦始皇统一六国是在哪一年？', '公元前221年', '公元前220年', 'A', 2),
('history', '三国归晋是在哪一年？', '公元265年', '公元280年', 'B', 2);

-- 插入示例题目（文艺青年）
INSERT INTO quiz_questions (category, question, option_a, option_b, answer, difficulty) VALUES
('literature', '《红楼梦》的作者是谁？', '曹雪芹', '吴承恩', 'A', 1),
('literature', '李白是哪个朝代的诗人？', '唐朝', '宋朝', 'A', 1),
('literature', '《西游记》中的主要人物是？', '孙悟空', '猪八戒', 'A', 1),
('literature', '杜甫被称为？', '诗圣', '诗仙', 'A', 1),
('literature', '《三国演义》的作者是谁？', '罗贯中', '施耐庵', 'A', 1),
('literature', '《水浒传》讲述的是？', '梁山好汉', '三国争霸', 'A', 1),
('literature', '鲁迅的原名是？', '周树人', '周作人', 'A', 1),
('literature', '《红楼梦》中的贾宝玉是谁？', '荣国府少爷', '宁国府少爷', 'A', 1),
('literature', '《诗经》是中国最早的？', '诗歌总集', '小说集', 'A', 1),
('literature', '《聊斋志异》的作者是谁？', '蒲松龄', '纪晓岚', 'A', 1);

-- 插入示例题目（趣味百科）
INSERT INTO quiz_questions (category, question, option_a, option_b, answer, difficulty) VALUES
('trivia', '地球上最大的海洋是？', '太平洋', '大西洋', 'A', 1),
('trivia', '太阳系最大的行星是？', '木星', '土星', 'A', 1),
('trivia', '一年有多少天？', '365天', '366天', 'A', 1),
('trivia', '人体最大的器官是？', '皮肤', '心脏', 'A', 1),
('trivia', '世界上最长的河流是？', '尼罗河', '长江', 'A', 1),
('trivia', '企鹅生活在？', '南极', '北极', 'A', 1),
('trivia', '彩虹有几种颜色？', '7种', '6种', 'A', 1),
('trivia', '世界上最高的山是？', '珠穆朗玛峰', '乞力马扎罗山', 'A', 1),
('trivia', '水的化学式是？', 'H2O', 'CO2', 'A', 1),
('trivia', '猫有几条腿？', '4条', '2条', 'A', 1);
