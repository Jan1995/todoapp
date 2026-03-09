# 待办小程序设计指南

## 1. 品牌定位

**应用名称**：待办清单

**应用定位**：
- 一款简约清新的个人待办事项管理工具
- 支持自然语言和表单选择两种记录方式
- 智能提醒，帮助用户高效完成任务

**设计风格**：
- 简约清新：白色背景 + 浅色卡片 + 柔和阴影
- 留白充足：舒适的视觉呼吸感
- 轻量交互：流畅的动画和即时反馈

**目标用户**：
- 追求效率的个人用户
- 习惯使用自然语言输入的年轻用户
- 需要智能提醒的忙碌人群

---

## 2. 配色方案

### 主色板
- **主色**：`bg-blue-500` / `text-blue-500` (#3b82f6) - 品牌蓝，用于主按钮、高亮
- **主色浅变**：`bg-blue-50` (#eff6ff) - 用于高亮背景、标签
- **主色深变**：`bg-blue-600` (#2563eb) - 用于按下态

### 中性色
- **背景色**：`bg-gray-50` (#f9fafb) - 页面背景
- **卡片背景**：`bg-white` (#ffffff) - 卡片、浮层
- **主文字**：`text-gray-900` (#111827) - 标题、正文
- **次文字**：`text-gray-500` (#6b7280) - 辅助说明
- **边框色**：`border-gray-200` (#e5e7eb) - 分隔线

### 语义色
- **成功**：`bg-green-50` / `text-green-500` (#22c55e) - 完成状态
- **警告**：`bg-orange-50` / `text-orange-500` (#f97316) - 即将到期
- **错误**：`bg-red-50` / `text-red-500` (#ef4444) - 已逾期
- **信息**：`bg-blue-50` / `text-blue-500` (#3b82f6) - 提醒信息

### 优先级色
- **高优先级**：`bg-red-50` / `text-red-500` - 紧急
- **中优先级**：`bg-orange-50` / `text-orange-500` - 一般
- **低优先级**：`bg-green-50` / `text-green-500` - 不急

---

## 3. 字体规范

### H1 - 页面标题
- 大小：`text-2xl` (24px)
- 粗细：`font-bold`
- 颜色：`text-gray-900`
- 间距：`mb-6`

### H2 - 卡片标题
- 大小：`text-lg` (18px)
- 粗细：`font-semibold`
- 颜色：`text-gray-900`
- 间距：`mb-2`

### H3 - 小节标题
- 大小：`text-base` (16px)
- 粗细：`font-medium`
- 颜色：`text-gray-900`
- 间距：`mb-3`

### Body - 正文
- 大小：`text-sm` (14px)
- 粗细：`font-normal`
- 颜色：`text-gray-900`

### Caption - 辅助文字
- 大小：`text-xs` (12px)
- 粗细：`font-normal`
- 颜色：`text-gray-500`

---

## 4. 间距系统

### 页面边距
- 标准页面：`px-4 py-6`
- 卡片外边距：`mb-4`

### 卡片内边距
- 标准卡片：`p-4`
- 紧凑卡片：`p-3`
- 舒适卡片：`p-5`

### 组件间距
- 列表项间距：`gap-3`
- 表单字段间距：`mb-4`
- 按钮组间距：`gap-3`

---

## 5. 组件规范

### 按钮
```tsx
// 主按钮
<Button className="w-full bg-blue-500 text-white rounded-xl py-3 font-medium">
  确认
</Button>

// 次按钮
<Button className="w-full bg-white text-gray-900 border border-gray-200 rounded-xl py-3 font-medium">
  取消
</Button>

// 禁用态
<Button disabled className="w-full bg-gray-200 text-gray-400 rounded-xl py-3 font-medium">
  禁用
</Button>
```

### 卡片
```tsx
// 标准卡片
<View className="bg-white rounded-2xl shadow-sm p-4 mb-4">
  <Text className="block text-lg font-semibold text-gray-900 mb-2">卡片标题</Text>
  <Text className="block text-sm text-gray-500">卡片内容</Text>
</View>

// 带标签的卡片
<View className="bg-white rounded-2xl shadow-sm p-4 mb-4 border-l-4 border-blue-500">
  <Text className="block text-lg font-semibold text-gray-900 mb-2">卡片标题</Text>
  <Text className="block text-sm text-gray-500">卡片内容</Text>
</View>
```

### 输入框（跨端兼容）
```tsx
// 文本输入
<View className="bg-gray-50 rounded-xl px-4 py-3 mb-4">
  <Input
    className="w-full bg-transparent text-base text-gray-900"
    placeholder="请输入内容"
    placeholderClass="text-gray-400"
  />
</View>

// 文本域
<View className="bg-gray-50 rounded-2xl p-4 mb-4">
  <Textarea
    style={{ width: '100%', minHeight: '100px', backgroundColor: 'transparent' }}
    placeholder="请输入详细描述..."
    placeholderClass="text-gray-400"
    maxlength={500}
  />
</View>
```

### 标签
```tsx
// 分类标签
<View className="inline-block bg-blue-50 text-blue-500 rounded-lg px-3 py-1 text-xs font-medium">
  工作
</View>

// 优先级标签
<View className="inline-block bg-red-50 text-red-500 rounded-lg px-3 py-1 text-xs font-medium">
  高优先级
</View>
```

### 空状态
```tsx
<View className="flex flex-col items-center justify-center py-12">
  <View className="mb-4">
    {/* 空状态图标 */}
  </View>
  <Text className="block text-gray-500 text-sm mb-2">暂无待办事项</Text>
  <Text className="block text-gray-400 text-xs">点击右下角按钮添加</Text>
</View>
```

### 列表项
```tsx
<View className="bg-white rounded-xl p-4 mb-3 shadow-sm">
  <View className="flex items-start justify-between mb-2">
    <Text className="block text-base font-medium text-gray-900 flex-1">
      待办事项内容
    </Text>
    {/* 复选框或状态标签 */}
  </View>
  <View className="flex items-center gap-2">
    <View className="bg-blue-50 text-blue-500 rounded px-2 py-0.5 text-xs">
      工作
    </View>
    <Text className="text-xs text-gray-400">今天 18:00</Text>
  </View>
</View>
```

### 提醒弹窗
```tsx
<View className="bg-white rounded-2xl shadow-lg p-6 mx-4">
  <Text className="block text-lg font-semibold text-gray-900 mb-3">
    提醒
  </Text>
  <Text className="block text-sm text-gray-500 mb-6">
    待办事项即将到期
  </Text>
  <View className="flex gap-3">
    <Button className="flex-1 bg-white text-gray-900 border border-gray-200 rounded-xl py-3">
      稍后提醒
    </Button>
    <Button className="flex-1 bg-blue-500 text-white rounded-xl py-3">
      标记完成
    </Button>
  </View>
</View>
```

---

## 6. 导航结构

### TabBar 配置
```typescript
tabBar: {
  color: '#999999',
  selectedColor: '#3b82f6',  // 主色 blue-500
  backgroundColor: '#ffffff',
  borderStyle: 'black',
  list: [
    {
      pagePath: 'pages/index/index',
      text: '待办',
      iconPath: './assets/tabbar/list.png',
      selectedIconPath: './assets/tabbar/list-active.png',
    },
    {
      pagePath: 'pages/add/index',
      text: '添加',
      iconPath: './assets/tabbar/plus.png',
      selectedIconPath: './assets/tabbar/plus-active.png',
    },
    {
      pagePath: 'pages/profile/index',
      text: '我的',
      iconPath: './assets/tabbar/user.png',
      selectedIconPath: './assets/tabbar/user-active.png',
    }
  ]
}
```

### 页面跳转规范
- TabBar 页面使用 `Taro.switchTab()`
- 普通页面使用 `Taro.navigateTo()`
- 返回使用 `Taro.navigateBack()`

---

## 7. 小程序约束

### 包体积限制
- 主包大小限制：2MB
- 整个小程序所有分包大小限制：20MB

### 图片策略
- 使用 WebP 格式压缩图片
- 图标使用矢量（SVG）或 @3x PNG
- TabBar 图标尺寸：81px x 81px

### 性能优化
- 避免频繁 setData
- 长列表使用虚拟滚动
- 图片懒加载
- 按需加载组件

---

## 8. 特殊组件规范

### 待办完成状态
- 未完成：灰色圆圈 `border-gray-300`
- 已完成：蓝色实心圆圈 `bg-blue-500` + 删除线 `line-through text-gray-400`

### 日期时间选择器
```tsx
// 跨端兼容写法
<View className="bg-gray-50 rounded-xl px-4 py-3 mb-4">
  <Picker
    mode="date"
    value={date}
    onChange={(e) => setDate(e.detail.value)}
  >
    <View className="flex items-center justify-between">
      <Text className="text-sm text-gray-500">截止日期</Text>
      <Text className="text-sm text-gray-900">{date || '请选择'}</Text>
    </View>
  </Picker>
</View>
```

### 优先级选择器
```tsx
<View className="flex gap-2 mb-4">
  {['高', '中', '低'].map((item) => (
    <View
      key={item}
      className={`flex-1 py-2 rounded-lg text-center text-sm ${
        priority === item
          ? item === '高'
            ? 'bg-red-50 text-red-500'
            : item === '中'
            ? 'bg-orange-50 text-orange-500'
            : 'bg-green-50 text-green-500'
          : 'bg-gray-50 text-gray-500'
      }`}
      onClick={() => setPriority(item)}
    >
      <Text className="block">{item}</Text>
    </View>
  ))}
</View>
```

### 分类选择器
```tsx
<View className="grid grid-cols-5 gap-2 mb-4">
  {['生活', '工作', '学习', '休闲', '社交'].map((item) => (
    <View
      key={item}
      className={`py-2 rounded-lg text-center text-xs ${
        category === item
          ? 'bg-blue-500 text-white'
          : 'bg-gray-50 text-gray-500'
      }`}
      onClick={() => setCategory(item)}
    >
      <Text className="block">{item}</Text>
    </View>
  ))}
</View>
```

---

## 9. 交互反馈规范

### 加载态
```tsx
<View className="flex items-center justify-center py-12">
  <Text className="block text-gray-400 text-sm">加载中...</Text>
</View>
```

### 成功提示
```tsx
Taro.showToast({
  title: '操作成功',
  icon: 'success',
  duration: 2000
})
```

### 错误提示
```tsx
Taro.showToast({
  title: '操作失败',
  icon: 'error',
  duration: 2000
})
```

### 加载中提示
```tsx
Taro.showLoading({ title: '加载中...' })
// 操作完成后
Taro.hideLoading()
```
