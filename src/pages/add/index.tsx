import { View, Text, Button, Input, Picker } from '@tarojs/components'
import { useState } from 'react'
import Taro, { useLoad } from '@tarojs/taro'
import { getUserId } from '@/utils/loginUtils'

const CATEGORIES = ['生活', '工作', '学习', '休闲', '社交']
const PRIORITIES = ['高', '中', '低']

export default function AddPage() {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('工作')
  const [priority, setPriority] = useState('中')
  const [deadlineDate, setDeadlineDate] = useState('')
  const [deadlineTime, setDeadlineTime] = useState('18:00')
  const [isLoading, setIsLoading] = useState(false)

  useLoad(() => {
    // 设置默认截止时间为明天下午6点
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const year = tomorrow.getFullYear()
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0')
    const day = String(tomorrow.getDate()).padStart(2, '0')
    setDeadlineDate(`${year}-${month}-${day}`)
  })

  // 提交表单
  const handleSubmit = () => {
    if (!title.trim()) {
      Taro.showToast({
        title: '请输入待办事项',
        icon: 'none'
      })
      return
    }

    if (!deadlineDate) {
      Taro.showToast({
        title: '请选择截止时间',
        icon: 'none'
      })
      return
    }

    setIsLoading(true)

    try {
      const userId = getUserId()
      const STORAGE_KEY = 'todos'

      // 构建待办事项
      const newTodo = {
        id: `todo_${Date.now()}`,
        userId,
        title: title.trim(),
        category,
        deadline: `${deadlineDate}T${deadlineTime}:00`,
        priority,
        completed: false,
        createdAt: new Date().toISOString()
      }

      // 保存到本地存储
      const existingTodos = Taro.getStorageSync(STORAGE_KEY) || []
      existingTodos.push(newTodo)
      Taro.setStorageSync(STORAGE_KEY, existingTodos)

      console.log('待办事项已保存:', newTodo)

      Taro.showToast({
        title: '添加成功',
        icon: 'success'
      })

      // 清空表单
      setTitle('')
      setCategory('工作')
      setPriority('中')
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const year = tomorrow.getFullYear()
      const month = String(tomorrow.getMonth() + 1).padStart(2, '0')
      const day = String(tomorrow.getDate()).padStart(2, '0')
      setDeadlineDate(`${year}-${month}-${day}`)
      setDeadlineTime('18:00')

      // 返回待办列表页
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } catch (error) {
      console.error('添加待办失败:', error)
      Taro.showToast({
        title: '添加失败',
        icon: 'none'
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <View className="min-h-full bg-gray-50">
      {/* 头部 */}
      <View className="bg-gradient-to-r from-blue-500 to-blue-600 pt-12 pb-6 px-4">
        <Text className="block text-xl font-bold text-white">添加待办</Text>
      </View>

      {/* 表单 */}
      <View className="px-4 py-4">
        <View className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <Text className="block text-sm font-medium text-gray-700 mb-2">待办事项</Text>
          <Input
            className="w-full bg-gray-50 rounded-lg px-4 py-3 text-sm"
            placeholder="输入待办事项内容"
            value={title}
            onInput={(e) => setTitle(e.detail.value)}
            maxlength={100}
          />
        </View>

        <View className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <Text className="block text-sm font-medium text-gray-700 mb-2">分类</Text>
          <Picker
            mode="selector"
            range={CATEGORIES}
            onChange={(e) => setCategory(CATEGORIES[e.detail.value])}
          >
            <View className="bg-gray-50 rounded-lg px-4 py-3 flex justify-between items-center">
              <Text className="text-sm">{category}</Text>
              <Text className="text-xs text-gray-400">{">"}</Text>
            </View>
          </Picker>
        </View>

        <View className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <Text className="block text-sm font-medium text-gray-700 mb-2">优先级</Text>
          <Picker
            mode="selector"
            range={PRIORITIES}
            onChange={(e) => setPriority(PRIORITIES[e.detail.value])}
          >
            <View className="bg-gray-50 rounded-lg px-4 py-3 flex justify-between items-center">
              <Text className="text-sm">{priority}</Text>
              <Text className="text-xs text-gray-400">{">"}</Text>
            </View>
          </Picker>
        </View>

        <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
          <Text className="block text-sm font-medium text-gray-700 mb-2">截止时间</Text>
          <View className="flex gap-2">
            <Picker
              mode="date"
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.detail.value)}
            >
              <View className="flex-1 bg-gray-50 rounded-lg px-4 py-3 flex justify-between items-center">
                <Text className="text-sm">{deadlineDate}</Text>
                <Text className="text-xs text-gray-400">日期</Text>
              </View>
            </Picker>
            <Picker
              mode="time"
              value={deadlineTime}
              onChange={(e) => setDeadlineTime(e.detail.value)}
            >
              <View className="flex-1 bg-gray-50 rounded-lg px-4 py-3 flex justify-between items-center">
                <Text className="text-sm">{deadlineTime}</Text>
                <Text className="text-xs text-gray-400">时间</Text>
              </View>
            </Picker>
          </View>
        </View>

        <Button
          className="bg-blue-500 text-white rounded-2xl py-4 shadow-lg"
          onClick={handleSubmit}
          disabled={isLoading}
        >
          <Text className="text-base font-medium">
            {isLoading ? '添加中...' : '确认添加'}
          </Text>
        </Button>
      </View>
    </View>
  )
}
