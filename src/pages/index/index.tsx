import { View, Text } from '@tarojs/components'
import Taro, { useLoad, usePullDownRefresh } from '@tarojs/taro'
import { useState } from 'react'
import { CircleCheck, Circle, Calendar, Plus } from 'lucide-react-taro'
import { requestWithAuth } from '@/network-with-auth'
import { useUserStore } from '@/stores/user'

interface TodoItem {
  id: string
  title: string
  category: string
  deadline: string
  priority: '高' | '中' | '低'
  completed: boolean
}

export default function TodoListPage() {
  const [todos, setTodos] = useState<TodoItem[]>([])
  const [loading, setLoading] = useState(false)
  const user = useUserStore((state) => state.user)

  // 获取今日日期
  const today = new Date()
  const todayStr = `${today.getMonth() + 1}月${today.getDate()}日`
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  const weekStr = `星期${weekDays[today.getDay()]}`

  // 加载待办列表
  const loadTodos = async () => {
    if (!user) {
      Taro.redirectTo({
        url: '/pages/login/index'
      })
      return
    }

    setLoading(true)
    try {
      const res = await requestWithAuth({
        url: '/api/todos',
        method: 'GET'
      })
      console.log('待办列表响应:', res.data)
      setTodos(res.data.data || [])
    } catch (error) {
      console.error('加载待办列表失败:', error)
      Taro.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      setLoading(false)
    }
  }

  useLoad(() => {
    loadTodos()
  })

  // 下拉刷新
  usePullDownRefresh(async () => {
    await loadTodos()
    Taro.stopPullDownRefresh()
  })

  // 检查登录状态
  const checkLogin = () => {
    if (!user) {
      Taro.redirectTo({
        url: '/pages/login/index'
      })
      return false
    }
    return true
  }

  // 切换完成状态
  const toggleComplete = async (todo: TodoItem) => {
    if (!checkLogin()) return

    try {
      await requestWithAuth({
        url: `/api/todos/${todo.id}`,
        method: 'PUT',
        data: { completed: !todo.completed }
      })

      Taro.showToast({
        title: todo.completed ? '已恢复' : '已完成',
        icon: 'success'
      })

      await loadTodos()
    } catch (error) {
      console.error('更新状态失败:', error)
      Taro.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  }

  // 跳转到添加页面
  const navigateToAdd = () => {
    if (!checkLogin()) return
    Taro.navigateTo({
      url: '/pages/add/index'
    })
  }

  // 获取优先级颜色
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case '高':
        return 'bg-red-50 text-red-500'
      case '中':
        return 'bg-orange-50 text-orange-500'
      case '低':
        return 'bg-green-50 text-green-500'
      default:
        return 'bg-gray-50 text-gray-500'
    }
  }

  // 格式化截止时间
  const formatDeadline = (deadline: string) => {
    const date = new Date(deadline)
    const month = date.getMonth() + 1
    const day = date.getDate()
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    return `${month}月${day}日 ${hours}:${minutes}`
  }

  // 判断是否即将到期（2小时内）
  const isUrgent = (deadline: string) => {
    const now = new Date()
    const deadlineDate = new Date(deadline)
    const diffHours = (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60)
    return diffHours > 0 && diffHours <= 2
  }

  // 判断是否已逾期
  const isOverdue = (deadline: string) => {
    const now = new Date()
    const deadlineDate = new Date(deadline)
    return deadlineDate.getTime() < now.getTime()
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部标题栏 */}
      <View className="bg-white px-4 py-6 shadow-sm relative">
        <Text className="block text-2xl font-bold text-gray-900 mb-1">待办清单</Text>
        <View className="flex items-center gap-2">
          <Calendar size={16} color="#6b7280" />
          <Text className="text-sm text-gray-500">{todayStr} {weekStr}</Text>
        </View>

        {/* 右上角添加按钮 */}
        <View
          className="absolute top-6 right-4 w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center active:scale-95 transition-transform"
          onClick={navigateToAdd}
        >
          <Plus size={24} color="#ffffff" />
        </View>
      </View>

      {/* 待办列表 */}
      <View className="flex-1 px-4 py-4 overflow-auto">
        {loading ? (
          <View className="flex items-center justify-center py-12">
            <Text className="text-sm text-gray-400">加载中...</Text>
          </View>
        ) : todos.length === 0 ? (
          <View className="flex flex-col items-center justify-center py-12">
            <View className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <CircleCheck size={32} color="#9ca3af" />
            </View>
            <Text className="block text-gray-500 text-sm mb-2">暂无待办事项</Text>
            <Text className="block text-gray-400 text-xs">点击右上角 + 按钮添加</Text>
          </View>
        ) : (
          <View className="flex flex-col gap-3">
            {todos.map((todo) => (
              <View
                key={todo.id}
                className={`bg-white rounded-xl p-4 shadow-sm ${
                  todo.completed ? 'opacity-60' : ''
                }`}
              >
                <View className="flex items-start gap-3">
                  {/* 完成状态按钮 */}
                  <View
                    className="mt-0.5"
                    onClick={() => toggleComplete(todo)}
                  >
                    {todo.completed ? (
                      <CircleCheck size={24} color="#3b82f6" />
                    ) : (
                      <Circle size={24} color="#d1d5db" />
                    )}
                  </View>

                  {/* 内容 */}
                  <View className="flex-1">
                    <Text
                      className={`block text-base font-medium mb-2 ${
                        todo.completed
                          ? 'text-gray-400 line-through'
                          : 'text-gray-900'
                      }`}
                    >
                      {todo.title}
                    </Text>

                    {/* 标签和信息 */}
                    <View className="flex flex-wrap items-center gap-2">
                      {/* 优先级标签 */}
                      <View className={`px-2 py-1 rounded text-xs ${getPriorityColor(todo.priority)}`}>
                        <Text className="text-xs">{todo.priority}</Text>
                      </View>

                      {/* 分类标签 */}
                      <View className="bg-gray-100 px-2 py-1 rounded">
                        <Text className="text-xs text-gray-600">{todo.category}</Text>
                      </View>

                      {/* 截止时间 */}
                      <View className="flex items-center gap-1">
                        {isOverdue(todo.deadline) && !todo.completed ? (
                          <Text className="text-xs text-red-500">已逾期</Text>
                        ) : isUrgent(todo.deadline) && !todo.completed ? (
                          <Text className="text-xs text-orange-500">即将到期</Text>
                        ) : null}
                        <Text className="text-xs text-gray-500">{formatDeadline(todo.deadline)}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  )
}
