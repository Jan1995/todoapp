import { View, Text, Button } from '@tarojs/components'
import Taro, { useLoad, usePullDownRefresh } from '@tarojs/taro'
import { useState } from 'react'
import { CircleCheck, Circle, Calendar, Bell, Clock } from 'lucide-react-taro'
import { Network } from '@/network'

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
  const [showReminder, setShowReminder] = useState(false)
  const [currentReminderTodo, setCurrentReminderTodo] = useState<TodoItem | null>(null)

  // 获取今日日期
  const today = new Date()
  const todayStr = `${today.getMonth() + 1}月${today.getDate()}日`
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  const weekStr = `星期${weekDays[today.getDay()]}`

  // 加载待办列表
  const loadTodos = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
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

  // 切换完成状态
  const toggleComplete = async (todo: TodoItem) => {
    try {
      await Network.request({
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

  // 显示提醒
  const showReminderModal = (todo: TodoItem) => {
    setCurrentReminderTodo(todo)
    setShowReminder(true)
  }

  // 提醒弹窗操作
  const handleReminderAction = async (action: 'complete' | 'later') => {
    if (!currentReminderTodo) return

    if (action === 'complete') {
      await toggleComplete(currentReminderTodo)
    }

    setShowReminder(false)
    setCurrentReminderTodo(null)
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
      <View className="bg-white px-4 py-6 shadow-sm">
        <Text className="block text-2xl font-bold text-gray-900 mb-1">待办清单</Text>
        <View className="flex items-center gap-2">
          <Calendar size={16} color="#6b7280" />
          <Text className="text-sm text-gray-500">{todayStr} {weekStr}</Text>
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
            <Text className="block text-gray-400 text-xs">点击底部&ldquo;添加&rdquo;按钮开始记录</Text>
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
                      {/* 分类标签 */}
                      <View className="bg-blue-50 text-blue-500 rounded px-2 py-0.5 text-xs">
                        <Text className="block">{todo.category}</Text>
                      </View>

                      {/* 优先级标签 */}
                      <View className={`${getPriorityColor(todo.priority)} rounded px-2 py-0.5 text-xs`}>
                        <Text className="block">{todo.priority}优先级</Text>
                      </View>

                      {/* 截止时间 */}
                      <View
                        className={`flex items-center gap-1 text-xs ${
                          isOverdue(todo.deadline) && !todo.completed
                            ? 'text-red-500'
                            : isUrgent(todo.deadline) && !todo.completed
                            ? 'text-orange-500'
                            : 'text-gray-400'
                        }`}
                      >
                        {(isOverdue(todo.deadline) || isUrgent(todo.deadline)) && !todo.completed && (
                          <Clock size={12} />
                        )}
                        <Text>{formatDeadline(todo.deadline)}</Text>
                      </View>
                    </View>
                  </View>

                  {/* 提醒按钮 */}
                  {!todo.completed && isUrgent(todo.deadline) && (
                    <View onClick={() => showReminderModal(todo)}>
                      <Bell size={20} color="#f97316" />
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* 提醒弹窗 */}
      {showReminder && currentReminderTodo && (
        <View className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <View className="bg-white rounded-2xl shadow-lg p-6 mx-4 w-full max-w-sm">
            <View className="flex items-center gap-2 mb-3">
              <Bell size={24} color="#f97316" />
              <Text className="text-lg font-semibold text-gray-900">提醒</Text>
            </View>
            <Text className="block text-sm text-gray-500 mb-2">
              待办事项即将到期
            </Text>
            <Text className="block text-base font-medium text-gray-900 mb-6">
              {currentReminderTodo.title}
            </Text>
            <View className="flex gap-3">
              <Button
                className="flex-1 bg-white text-gray-900 border border-gray-200 rounded-xl py-3"
                onClick={() => handleReminderAction('later')}
              >
                稍后提醒
              </Button>
              <Button
                className="flex-1 bg-blue-500 text-white rounded-xl py-3"
                onClick={() => handleReminderAction('complete')}
              >
                标记完成
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
