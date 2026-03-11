import { View, Text, Button, Picker, Textarea, Input } from '@tarojs/components'
import { useState } from 'react'
import Taro, { useLoad } from '@tarojs/taro'
import { requestWithAuth } from '@/network-with-auth'
import { useUserStore } from '@/stores/user'
import { Wand } from 'lucide-react-taro'

const CATEGORIES = ['生活', '工作', '学习', '休闲', '社交']
const PRIORITIES = ['高', '中', '低']

export default function AddPage() {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('工作')
  const [priority, setPriority] = useState('中')
  const [deadline, setDeadline] = useState('')
  const [naturalLanguageInput, setNaturalLanguageInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [mode, setMode] = useState<'form' | 'natural'>('form')
  const user = useUserStore((state) => state.user)

  useLoad(() => {
    // 检查登录状态
    if (!user) {
      Taro.redirectTo({
        url: '/pages/login/index'
      })
      return
    }

    // 设置默认截止时间为明天
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const year = tomorrow.getFullYear()
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0')
    const day = String(tomorrow.getDate()).padStart(2, '0')
    setDeadline(`${year}-${month}-${day}`)
  })

  // 提交表单
  const handleSubmit = async () => {
    if (!title.trim()) {
      Taro.showToast({
        title: '请输入待办事项',
        icon: 'none'
      })
      return
    }

    if (!deadline) {
      Taro.showToast({
        title: '请选择截止时间',
        icon: 'none'
      })
      return
    }

    setIsLoading(true)

    try {
      const res = await requestWithAuth({
        url: '/api/todos',
        method: 'POST',
        data: {
          userId: user!.id,
          title: title.trim(),
          category,
          deadline: new Date(deadline).toISOString(),
          priority
        }
      })

      console.log('创建待办响应:', res.data)

      if (res.data.code === 200) {
        Taro.showToast({
          title: '添加成功',
          icon: 'success'
        })

        // 跳转回首页
        setTimeout(() => {
          Taro.navigateBack()
        }, 1500)
      } else {
        throw new Error(res.data.msg || '添加失败')
      }
    } catch (error) {
      console.error('创建待办失败:', error)
      Taro.showToast({
        title: error.message || '添加失败',
        icon: 'none'
      })
    } finally {
      setIsLoading(false)
    }
  }

  // 自然语言解析
  const handleNaturalLanguageSubmit = async () => {
    if (!naturalLanguageInput.trim()) {
      Taro.showToast({
        title: '请输入待办事项',
        icon: 'none'
      })
      return
    }

    setIsLoading(true)

    try {
      const res = await requestWithAuth({
        url: '/api/todos/parse',
        method: 'POST',
        data: {
          text: naturalLanguageInput.trim()
        }
      })

      console.log('自然语言解析响应:', res.data)

      if (res.data.code === 200) {
        const parsed = res.data.data
        // 自动填充表单
        setTitle(parsed.title)
        setCategory(parsed.category)
        setPriority(parsed.priority)
        if (parsed.deadline) {
          const date = new Date(parsed.deadline)
          const year = date.getFullYear()
          const month = String(date.getMonth() + 1).padStart(2, '0')
          const day = String(date.getDate()).padStart(2, '0')
          setDeadline(`${year}-${month}-${day}`)
        }

        // 切换到表单模式
        setMode('form')

        Taro.showToast({
          title: '解析成功',
          icon: 'success'
        })
      } else {
        throw new Error(res.data.msg || '解析失败')
      }
    } catch (error) {
      console.error('自然语言解析失败:', error)
      Taro.showToast({
        title: error.message || '解析失败',
        icon: 'none'
      })
    } finally {
      setIsLoading(false)
    }
  }

  // 日期选择
  const handleDateChange = (e) => {
    setDeadline(e.detail.value)
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部切换 */}
      <View className="bg-white px-4 py-4 shadow-sm">
        <View className="flex bg-gray-100 rounded-lg p-1">
          <View
            className={`flex-1 py-2 text-center rounded-md transition-all ${
              mode === 'form' ? 'bg-white shadow-sm' : ''
            }`}
            onClick={() => setMode('form')}
          >
            <Text className={`text-sm font-medium ${mode === 'form' ? 'text-gray-900' : 'text-gray-500'}`}>
              表单输入
            </Text>
          </View>
          <View
            className={`flex-1 py-2 text-center rounded-md transition-all ${
              mode === 'natural' ? 'bg-white shadow-sm' : ''
            }`}
            onClick={() => setMode('natural')}
          >
            <View className="flex items-center justify-center gap-1">
              <Wand size={14} color={mode === 'natural' ? '#111827' : '#6b7280'} />
              <Text className={`text-sm font-medium ${mode === 'natural' ? 'text-gray-900' : 'text-gray-500'}`}>
                自然语言
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* 表单模式 */}
      {mode === 'form' && (
        <View className="flex-1 px-4 py-4 overflow-auto">
          {/* 待办事项 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">待办事项</Text>
            <View className="bg-gray-50 rounded-xl px-4 py-3">
              <Input
                className="w-full bg-transparent text-base text-gray-900"
                placeholder="请输入待办事项"
                placeholderClass="text-gray-400"
                value={title}
                onInput={(e) => setTitle(e.detail.value)}
              />
            </View>
          </View>

          {/* 分类 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">分类</Text>
            <Picker mode="selector" range={CATEGORIES} value={CATEGORIES.indexOf(category)} onChange={(e) => setCategory(CATEGORIES[e.detail.value])}>
              <View className="bg-gray-50 rounded-xl px-4 py-3 flex justify-between items-center">
                <Text className="text-base text-gray-900">{category}</Text>
                <Text className="text-gray-400">›</Text>
              </View>
            </Picker>
          </View>

          {/* 优先级 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">优先级</Text>
            <Picker mode="selector" range={PRIORITIES} value={PRIORITIES.indexOf(priority)} onChange={(e) => setPriority(PRIORITIES[e.detail.value])}>
              <View className="bg-gray-50 rounded-xl px-4 py-3 flex justify-between items-center">
                <Text className="text-base text-gray-900">{priority}</Text>
                <Text className="text-gray-400">›</Text>
              </View>
            </Picker>
          </View>

          {/* 截止时间 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">截止时间</Text>
            <Picker mode="date" value={deadline} onChange={handleDateChange}>
              <View className="bg-gray-50 rounded-xl px-4 py-3 flex justify-between items-center">
                <Text className="text-base text-gray-900">{deadline || '请选择'}</Text>
                <Text className="text-gray-400">›</Text>
              </View>
            </Picker>
          </View>

          {/* 提交按钮 */}
          <Button
            className="w-full bg-blue-500 text-white rounded-lg py-3 mt-4"
            onClick={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? '提交中...' : '添加待办'}
          </Button>
        </View>
      )}

      {/* 自然语言模式 */}
      {mode === 'natural' && (
        <View className="flex-1 px-4 py-4 overflow-auto">
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">
              自然语言输入
            </Text>
            <Text className="block text-xs text-gray-400 mb-2">
              例如：明天下午3点前完成工作报告，优先级高
            </Text>
            <View className="bg-gray-50 rounded-2xl p-4 mb-4">
              <Textarea
                style={{ width: '100%', minHeight: '120px', backgroundColor: 'transparent' }}
                placeholder="请输入待办事项..."
                value={naturalLanguageInput}
                onInput={(e) => setNaturalLanguageInput(e.detail.value)}
                maxlength={500}
              />
            </View>

            <Button
              className="w-full bg-blue-500 text-white rounded-lg py-3"
              onClick={handleNaturalLanguageSubmit}
              disabled={isLoading}
            >
              {isLoading ? '解析中...' : '智能解析'}
            </Button>
          </View>

          {/* 提示 */}
          <View className="bg-blue-50 rounded-xl p-4">
            <Text className="block text-xs text-blue-600 mb-2">💡 支持的表达方式：</Text>
            <Text className="block text-xs text-blue-600 mb-1">• 明天中午前完成任务</Text>
            <Text className="block text-xs text-blue-600 mb-1">• 下周五之前提交报告</Text>
            <Text className="block text-xs text-blue-600 mb-1">• 完成学习计划，优先级高</Text>
          </View>
        </View>
      )}
    </View>
  )
}
