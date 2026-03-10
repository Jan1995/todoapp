# 跨设备登录和数据同步功能说明

## 📋 功能概述

实现了完整的跨设备登录和数据同步功能，支持以下登录方式：

1. **微信授权登录**（微信小程序）
2. **手机号验证码登录**（微信小程序 + H5）

## 🎯 核心特性

### 跨设备同步
- ✅ 同一微信账号在不同设备上登录，数据自动同步
- ✅ 同一手机号在不同设备上登录，数据自动同步
- ✅ 微信小程序和 H5 端数据互通

### 数据持久化
- ✅ 所有数据存储在云端数据库（Supabase PostgreSQL）
- ✅ 本地仅存储登录状态，不存储业务数据
- ✅ 退出登录后重新登录，数据仍然存在

## 🗄️ 数据库变更

### 1. user_settings 表新增字段

```sql
ALTER TABLE user_settings
ADD COLUMN phone VARCHAR(20) UNIQUE;
```

**说明**：
- `phone` 字段用于存储用户绑定的手机号
- 设置为 UNIQUE，确保一个手机号只能绑定一个账号

### 2. 新增 verification_codes 表

```sql
CREATE TABLE verification_codes (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) NOT NULL,
  code VARCHAR(10) NOT NULL,
  type VARCHAR(20) NOT NULL, -- login, bind, unbind
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);
```

**说明**：
- 用于存储手机验证码
- 验证码有效期为 5 分钟
- 支持多种验证码类型：登录、绑定、解绑

## 🔧 后端实现

### 1. 新增 AuthModule

**文件结构**：
```
server/src/auth/
  ├── auth.module.ts       # 模块定义
  ├── auth.controller.ts   # 控制器
  └── auth.service.ts      # 服务层
```

**API 接口**：

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 发送验证码 | POST | `/api/auth/send-code` | 发送手机验证码 |
| 手机号登录 | POST | `/api/auth/login-phone` | 使用手机号验证码登录 |
| 绑定手机号 | POST | `/api/auth/bind-phone` | 微信登录后绑定手机号 |
| 解绑手机号 | POST | `/api/auth/unbind-phone` | 解绑已绑定的手机号 |

**请求示例**：

```typescript
// 发送验证码
POST /api/auth/send-code
{
  "phone": "13800138000",
  "type": "login"
}

// 手机号登录
POST /api/auth/login-phone
{
  "phone": "13800138000",
  "code": "123456"
}
```

## 📱 前端实现

### 1. 新增 LoginPage 组件

**文件位置**：`src/components/LoginPage/index.tsx`

**功能**：
- 支持手机号验证码登录
- 支持微信授权登录（微信小程序）
- 验证码倒计时功能
- 登录状态管理

**使用方式**：

```tsx
import LoginPage from '@/components/LoginPage'

function App() {
  const [showLogin, setShowLogin] = useState(false)

  const handleLoginSuccess = (user) => {
    console.log('登录成功:', user)
    setShowLogin(false)
    // 加载用户数据...
  }

  return (
    <View>
      <Button onClick={() => setShowLogin(true)}>登录</Button>
      {showLogin && (
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onCancel={() => setShowLogin(false)}
        />
      )}
    </View>
  )
}
```

### 2. 更新 loginUtils

**新增函数**：

```typescript
import { hasPhone } from '@/utils/loginUtils'

// 检查是否有手机号
if (hasPhone()) {
  console.log('用户已绑定手机号')
}
```

## 🚀 部署步骤

### 1. 执行数据库迁移

在 Supabase 的 SQL Editor 中执行以下 SQL：

```sql
-- 添加 phone 字段
ALTER TABLE user_settings
ADD COLUMN IF NOT EXISTS phone VARCHAR(20) UNIQUE;

-- 创建验证码表
CREATE TABLE IF NOT EXISTS verification_codes (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) NOT NULL,
  code VARCHAR(10) NOT NULL,
  type VARCHAR(20) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_verification_codes_phone ON verification_codes(phone);
CREATE INDEX IF NOT EXISTS idx_verification_codes_expires_at ON verification_codes(expires_at);
```

### 2. 配置短信服务（可选）

**说明**：
- 当前实现仅输出验证码到控制台
- 生产环境需要对接真实的短信服务
- 推荐服务：阿里云短信、腾讯云短信

**对接示例**：

```typescript
// server/src/auth/auth.service.ts
import { AliyunSmsService } from '@/sms/aliyun.service'

@Injectable()
export class AuthService {
  constructor(private readonly smsService: AliyunSmsService) {}

  async sendVerificationCode(phone: string, type: string) {
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    
    // 调用短信服务
    await this.smsService.sendSms(phone, code)
    
    // ...
  }
}
```

### 3. 更新前端登录逻辑

在 `src/pages/index/index.tsx` 中集成登录页面：

```tsx
import LoginPage from '@/components/LoginPage'
import { hasPhone } from '@/utils/loginUtils'

export default function TodoListPage() {
  const [showLoginPage, setShowLoginPage] = useState(false)

  const handleLoginSuccess = async (user: UserSettings) => {
    setUserSettings(user)
    await loadTodos()
    await loadUserSettings()
  }

  // 在未登录时显示登录页面
  if (!isLoggedIn()) {
    return <LoginPage
      visible={true}
      onLoginSuccess={handleLoginSuccess}
      onCancel={() => Taro.reLaunch({ url: '/pages/index/index' })}
    />
  }

  // ...
}
```

## 📊 数据流程

### 微信登录流程

```
用户打开小程序
  ↓
调用 Taro.login() 获取 code
  ↓
后端调用微信接口获取 openid（同一用户，openid 相同）
  ↓
查询/创建用户记录（user_settings 表）
  ↓
返回 user 信息（包含 userId）
  ↓
前端保存 userId 和 openid
  ↓
使用 userId 查询待办（todos 表）
```

### 手机号登录流程

```
用户输入手机号
  ↓
发送验证码
  ↓
输入验证码
  ↓
后端验证验证码
  ↓
查询/创建用户记录（user_settings 表）
  ↓
返回 user 信息（包含 userId）
  ↓
前端保存 userId 和 openid
  ↓
使用 userId 查询待办（todos 表）
```

## ✅ 测试验证

### 测试场景 1：微信跨设备登录

1. 在设备 A 使用微信登录
2. 创建待办事项
3. 在设备 B 使用相同的微信账号登录
4. ✅ 预期结果：能看到设备 A 创建的待办

### 测试场景 2：手机号跨设备登录

1. 在设备 A 使用手机号登录
2. 创建待办事项
3. 在设备 B 使用相同的手机号登录
4. ✅ 预期结果：能看到设备 A 创建的待办

### 测试场景 3：退出登录后重新登录

1. 登录并创建待办
2. 退出登录
3. 重新登录（相同账号）
4. ✅ 预期结果：能看到之前创建的待办

## 🔒 安全考虑

1. **验证码有效期**：5 分钟
2. **验证码使用后删除**：防止重复使用
3. **手机号唯一性**：确保一个手机号只能绑定一个账号
4. **敏感信息不存储**：仅存储 openid 和 phone，不存储密码

## 📝 注意事项

1. **短信服务**：生产环境需要对接真实的短信服务
2. **微信 AppID**：需要配置正确的 WECHAT_APPID 和 WECHAT_APPSECRET
3. **数据库权限**：确保 Supabase 数据库有足够的权限执行 SQL
4. **HTTPS**：生产环境必须使用 HTTPS 传输数据

## 🎉 总结

通过实现手机号登录功能，现在用户可以：

- ✅ 在不同设备上使用同一账号登录
- ✅ 自动同步待办数据
- ✅ 退出登录后数据不丢失
- ✅ 支持微信授权和手机号两种登录方式

这完全解决了之前"退出登录后数据丢失"和"无法跨设备同步"的问题！
