import { View, Text, Button } from '@tarojs/components'
import Taro, { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Plus, CircleCheck, Circle } from 'lucide-react-taro'
import { ensureUserLoggedIn } from '@/utils/loginUtils'

interface TodoItem {
  id: string
  userId: string
  title: string
  category: string
  deadline: string
  priority: '高' | '中' | '低'
  completed: boolean
  createdAt: string
}

const STORAGE_KEY = 'todos'

export default function TodoListPage() {
  const [todos, setTodos] = useState<TodoItem[]>([])

  // 加载待办列表
  const loadTodos = () => {
    try {
      const userId = getUserId()
      const allTodos = Taro.getStorageSync(STORAGE_KEY) || []
      const userTodos = allTodos.filter((todo: TodoItem) => todo.userId === userId)
      setTodos(userTodos)
      console.log('加载待办列表:', userTodos)
    } catch (error) {
      console.error('加载待办列表失败:', error)
      setTodos([])
    }
  }

  // 切换完成状态
  const toggleComplete = (id: string) => {
    try {
      const userId = getUserId()
      const allTodos = Taro.getStorageSync(STORAGE_KEY) || []
      const updatedTodos = allTodos.map((todo: TodoItem) => {
        if (todo.id === id && todo.userId === userId) {
          return { ...todo, completed: !todo.completed }
        }
        return todo
      })
      Taro.setStorageSync(STORAGE_KEY, updatedTodos)
      loadTodos()
    } catch (error) {
      console.error('切换完成状态失败:', error)
      Taro.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  }

  // 删除待办事项
  const deleteTodo = (id: string) => {
    Taro.showModal({
      title: '确认删除',
      content: '确定要删除这个待办事项吗？',
      success: (res) => {
        if (res.confirm) {
          try {
            const userId = getUserId()
            const allTodos = Taro.getStorageSync(STORAGE_KEY) || []
            const filteredTodos = allTodos.filter((todo: TodoItem) => !(todo.id === id && todo.userId === userId))
            Taro.setStorageSync(STORAGE_KEY, filteredTodos)
            loadTodos()
            Taro.showToast({
              title: '删除成功',
              icon: 'success'
            })
          } catch (error) {
            console.error('删除待办事项失败:', error)
            Taro.showToast({
              title: '删除失败',
              icon: 'none'
            })
          }
        }
      }
    })
  }

  // 获取优先级颜色
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case '高':
        return 'text-red-500'
      case '中':
        return 'text-orange-500'
      case '低':
        return 'text-green-500'
      default:
        return 'text-gray-500'
    }
  }

  // 格式化日期
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr)
      const month = date.getMonth() + 1
      const day = date.getDate()
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${month}月${day}日 ${hours}:${minutes}`
    } catch (error) {
      return dateStr
    }
  }

  // 页面加载时
  useLoad(() => {
    ensureUserLoggedIn()
    loadTodos()
  })

  // 页面显示时刷新
  useDidShow(() => {
    loadTodos()
  })

  // 获取用户ID
  const getUserId = () => {
    return Taro.getStorageSync('userId') || ''
  }

  // 跳转到添加页面
  const navigateToAdd = () => {
    Taro.navigateTo({
      url: '/pages/add/index'
    })
  }

  return (
    <View className="min-h-full bg-gray-50">
      {/* 头部 */}
      <View className="bg-gradient-to-r from-blue-500 to-blue-600 pt-12 pb-6 px-4">
        <View className="flex justify-between items-center">
          <View>
            <Text className="block text-xl font-bold text-white mb-1">我的待办</Text>
            <Text className="block text-sm text-white/80">
              共 {todos.length} 项
            </Text>
          </View>
          <Button
            className="bg-white text-blue-500 rounded-full px-4 py-2 shadow-lg"
            onClick={navigateToAdd}
          >
            <View className="flex items-center">
              <Plus size={20} color="#3b82f6" />
              <Text className="ml-1 text-sm font-medium">添加</Text>
            </View>
          </Button>
        </View>
      </View>

      {/* 待办列表 */}
      <View className="px-4 py-4">
        {todos.length === 0 ? (
          <View className="bg-white rounded-2xl p-8 text-center shadow-sm">
            <Text className="block text-gray-400 mb-2">暂无待办事项</Text>
            <Text className="block text-sm text-gray-300">点击上方&quot;添加&quot;按钮创建</Text>
          </View>
        ) : (
          todos.map((todo) => (
            <View
              key={todo.id}
              className="bg-white rounded-2xl p-4 mb-3 shadow-sm"
            >
              <View className="flex items-start">
                <View
                  className="mr-3 mt-1"
                  onClick={() => toggleComplete(todo.id)}
                >
                  {todo.completed ? (
                    <CircleCheck size={24} color="#3b82f6" />
                  ) : (
                    <Circle size={24} color="#9ca3af" />
                  )}
                </View>
                <View className="flex-1">
                  <Text
                    className={`block text-base font-medium mb-1 ${
                      todo.completed ? 'text-gray-400 line-through' : 'text-gray-900'
                    }`}
                  >
                    {todo.title}
                  </Text>
                  <View className="flex items-center flex-wrap gap-2">
                    <Text className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                      {todo.category}
                    </Text>
                    <Text className={`text-xs font-medium ${getPriorityColor(todo.priority)}`}>
                      {todo.priority}优先级
                    </Text>
                    <Text className="text-xs text-gray-500">
                      {formatDate(todo.deadline)}
                    </Text>
                  </View>
                </View>
                <Button
                  className="bg-gray-100 text-red-500 rounded-lg px-3 py-1 ml-2"
                  size="mini"
                  onClick={() => deleteTodo(todo.id)}
                >
                  <Text className="text-xs">删除</Text>
                </Button>
              </View>
            </View>
          ))
        )}
      </View>
    </View>
  )
}
