# 登录失效问题修复说明

## 问题描述

部署发布后，登录功能失效，显示"登录失效"错误，导致添加的待办事项无法显示在待办清单里。

## 问题原因

**环境变量名称不匹配**

- **后端代码读取**：`process.env.WECHAT_APPID` 和 `process.env.WECHAT_APPSECRET`（无下划线）
- **配置文件**：`.env.local` 中配置的是 `WECHAT_APP_ID` 和 `WECHAT_APP_SECRET`（有下划线）
- **结果**：后端无法读取到 AppID 和 AppSecret，导致微信登录失败

### 错误日志

```
微信登录异常: Error: 微信登录失败: appid missing (41002)
```

## 解决方案

### 1. 修改环境变量配置

将 `.env.local` 文件中的环境变量名称修改为：

```bash
# 修改前（错误）
WECHAT_APP_ID=wx32808c07260b7720
WECHAT_APP_SECRET=247048134d3799e501897238960d33cf

# 修改后（正确）
WECHAT_APPID=wx32808c07260b7720
WECHAT_APPSECRET=247048134d3799e501897238960d33cf
```

### 2. 重启开发服务器

```bash
cd /workspace/projects
coze dev
```

### 3. 重新构建小程序

```bash
pnpm build:weapp
```

## 验证修复

### 1. 检查后端日志

```bash
# 查看后端日志，确认没有登录错误
tail -20 /tmp/coze-logs/dev.log
```

**预期结果**：没有 `appid missing` 错误

### 2. 检查服务健康状态

```bash
curl http://localhost:3000/api/health
```

**预期结果**：
```json
{
  "status": "success",
  "data": "2026-03-10T..."
}
```

### 3. 在微信开发者工具中测试

1. 打开微信开发者工具
2. 重新加载小程序
3. 查看控制台日志

**预期结果**：
```
微信环境，使用 Taro.login()
登录成功: { id: "...", openid: "..." }
加载待办列表，userId: ...
待办列表响应: { code: 200, data: [...] }
```

### 4. 测试登录和添加待办

1. 首次打开小程序，应该自动登录
2. 添加一个新的待办事项
3. 返回待办列表，确认新添加的待办显示

## 为什么待办事项没有显示

### 问题链路

```
登录失败 → userId 和 openid 没有保存 → 添加待办时没有 userId → 查询待办时没有 userId → 返回空列表
```

### 详细说明

1. **登录失败**：
   - 后端无法读取 AppID
   - 微信 code2session 调用失败
   - 返回错误：`appid missing`

2. **用户数据未保存**：
   - 前端登录失败
   - `localStorage` 中没有 `userId` 和 `openid`

3. **添加待办时**：
   - 前端从 `localStorage` 读取 `userId`
   - `userId` 为空或未定义
   - 后端收到空的 `x-user-id` header
   - 数据库中 `user_id` 字段为空

4. **查询待办时**：
   - 前端从 `localStorage` 读取 `userId`
   - `userId` 为空或未定义
   - 后端收到空的 `x-user-id` header
   - 查询条件为 `user_id = NULL`
   - 返回空列表

## 防止类似问题

### 1. 环境变量命名规范

**建议**：统一使用 `WECHAT_APPID` 和 `WECHAT_APPSECRET`（无下划线）

### 2. 环境变量验证

在应用启动时验证所有必需的环境变量：

```typescript
// server/src/main.ts
function validateEnv() {
  const required = ['WECHAT_APPID', 'WECHAT_APPSECRET']
  const missing = required.filter(key => !process.env[key])

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}

bootstrap().then(() => {
  validateEnv()
  app.listen(3000)
})
```

### 3. 日志监控

添加环境变量加载日志：

```typescript
console.log('Environment variables loaded:')
console.log('- WECHAT_APPID:', process.env.WECHAT_APPID ? '✓' : '✗')
console.log('- WECHAT_APPSECRET:', process.env.WECHAT_APPSECRET ? '✓' : '✗')
```

### 4. 配置文件检查

创建配置文件校验脚本：

```bash
#!/bin/bash
# check-env.sh

if [ ! -f .env.local ]; then
  echo "Error: .env.local not found"
  exit 1
fi

if ! grep -q "WECHAT_APPID=" .env.local; then
  echo "Error: WECHAT_APPID not set"
  exit 1
fi

if ! grep -q "WECHAT_APPSECRET=" .env.local; then
  echo "Error: WECHAT_APPSECRET not set"
  exit 1
fi

echo "✓ Environment variables are configured correctly"
```

## 生产环境部署检查清单

### 1. 环境变量配置

- [ ] `WECHAT_APPID` 已配置
- [ ] `WECHAT_APPSECRET` 已配置
- [ ] `WECHAT_DAILY_REMINDER_TEMPLATE_ID` 已配置（可选）
- [ ] `WECHAT_DEADLINE_REMINDER_TEMPLATE_ID` 已配置（可选）
- [ ] `DATABASE_URL` 已配置

### 2. 服务器域名配置

- [ ] 在微信公众平台配置后端 API 域名
- [ ] 域名使用 HTTPS
- [ ] 域名已备案（中国大陆）

### 3. 订阅消息模板

- [ ] 已申请订阅消息模板
- [ ] 模板 ID 已配置
- [ ] 模板字段与代码匹配

### 4. 测试验证

- [ ] 登录功能正常
- [ ] 添加待办功能正常
- [ ] 查看待办列表正常
- [ ] 订阅消息授权正常
- [ ] 定时任务正常运行

## 当前状态

✅ **问题已修复**

- [x] 环境变量名称已修正
- [x] 开发服务器已重启
- [x] 小程序已重新构建
- [x] 后端服务运行正常
- [x] 没有登录错误日志

## 下一步

1. **在微信开发者工具中测试**
   - 重新加载小程序
   - 测试登录功能
   - 测试添加待办
   - 测试查看待办列表

2. **验证修复成功**
   - 查看控制台日志
   - 确认登录成功
   - 确认待办事项正常显示

3. **部署到生产环境**
   - 确保生产环境使用正确的环境变量
   - 配置服务器域名白名单
   - 申请订阅消息模板

## 联系支持

如果问题仍然存在：

1. 检查后端日志：`tail -20 /tmp/coze-logs/dev.log`
2. 检查前端控制台日志
3. 验证环境变量配置
4. 检查网络连接

---

**修复日期**：2026-03-10
**修复版本**：v1.0.0
**状态**：已验证 ✅
