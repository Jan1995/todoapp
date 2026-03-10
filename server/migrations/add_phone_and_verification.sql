-- ============================================
-- 数据库迁移脚本：添加手机号登录功能
-- ============================================
-- 执行方式：在 Supabase SQL Editor 中运行
-- ============================================

-- 1. 为 user_settings 表添加 phone 字段
ALTER TABLE user_settings
ADD COLUMN IF NOT EXISTS phone VARCHAR(20) UNIQUE;

-- 2. 创建验证码表
CREATE TABLE IF NOT EXISTS verification_codes (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) NOT NULL,
  code VARCHAR(10) NOT NULL,
  type VARCHAR(20) NOT NULL, -- login, bind, unbind
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 3. 为验证码表创建索引
CREATE INDEX IF NOT EXISTS idx_verification_codes_phone ON verification_codes(phone);
CREATE INDEX IF NOT EXISTS idx_verification_codes_expires_at ON verification_codes(expires_at);

-- 4. 创建自动清理过期验证码的函数
CREATE OR REPLACE FUNCTION cleanup_expired_verification_codes()
RETURNS void AS $$
BEGIN
  DELETE FROM verification_codes
  WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- 5. 添加自动清理任务（每小时执行一次）
-- 注意：这需要在 Supabase 的 Extensions 中启用 pg_cron 扩展
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- SELECT cron.schedule('cleanup-verification-codes', '0 * * * *', 'SELECT cleanup_expired_verification_codes()');

-- 6. 验证迁移结果
SELECT 'Migration completed successfully!' as message;
