#!/bin/bash

# 微信登录快速诊断脚本

echo "=========================================="
echo "微信登录快速诊断"
echo "=========================================="
echo ""

# 1. 检查环境变量
echo "1. 检查环境变量配置..."
echo ""

if [ -f .env.local ]; then
    echo "✅ .env.local 文件存在"
    echo ""
    echo "AppID:"
    grep "WECHAT_APPID" .env.local || echo "❌ 未配置"
    echo ""
    echo "AppSecret:"
    if grep "WECHAT_APPSECRET" .env.local | grep -q "^[^#]"; then
        echo "✅ 已配置（已隐藏）"
    else
        echo "❌ 未配置"
    fi
else
    echo "❌ .env.local 文件不存在"
fi

echo ""
echo "----------------------------------------"
echo ""

# 2. 检查后端服务
echo "2. 检查后端服务..."
echo ""

if curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/users/login | grep -q "200\|404\|405"; then
    echo "✅ 后端服务运行中 (端口 3000)"
else
    echo "❌ 后端服务未运行或无法访问"
fi

echo ""
echo "----------------------------------------"
echo ""

# 3. 测试 H5 登录（降级登录）
echo "3. 测试 H5 降级登录..."
echo ""

echo "发送请求..."
RESPONSE=$(curl -s -X POST http://localhost:3000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"openid":"test-diagnosis-'$(date +%s)'","nickname":"诊断测试"}')

echo "响应:"
echo "$RESPONSE" | jq . 2>/dev/null || echo "$RESPONSE"

echo ""
echo "----------------------------------------"
echo ""

# 4. 检查后端日志
echo "4. 查看最近的后端日志（微信相关）..."
echo ""

if [ -f /tmp/coze-logs/dev.log ]; then
    tail -20 /tmp/coze-logs/dev.log | grep -i "微信\|wechat\|login" || echo "暂无相关日志"
else
    echo "日志文件不存在"
fi

echo ""
echo "----------------------------------------"
echo ""

# 5. 总结
echo "5. 诊断总结..."
echo ""

echo "请根据以上结果排查问题："
echo ""
echo "常见问题："
echo "1. 环境变量未配置或配置错误"
echo "2. 后端服务未运行"
echo "3. AppID 或 AppSecret 错误"
echo "4. 微信开发者工具设置不正确"
echo ""
echo "详细排查步骤请参考：微信登录调试指南.md"
echo ""
echo "=========================================="
