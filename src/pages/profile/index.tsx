import { View, Text } from '@tarojs/components'
import Taro, { useLoad } from '@tarojs/taro'
import { useState } from 'react'
import { User as UserIcon } from 'lucide-react-taro'
import { getUserId, getNickname } from '@/utils/loginUtils'

interface TodoStats {
  completed: number
  overdue: number
  pending: number
}

export default function ProfilePage() {
  const [stats, setStats] = useState<TodoStats>({ completed: 0, overdue: 0, pending: 0 })
  const [nickname, setNickname] = useState('')

  // 加载用户信息和统计
  const loadData = () => {
    try {
      const userId = getUserId()
      const STORAGE_KEY = 'todos'
      const allTodos = Taro.getStorageSync(STORAGE_KEY) || []
      const userTodos = allTodos.filter((todo: any) => todo.userId === userId)

      const now = new Date()
      const completedCount = userTodos.filter((t: any) => t.completed).length
      const overdueCount = userTodos.filter((t: any) => !t.completed && new Date(t.deadline) < now).length
      const pendingCount = userTodos.filter((t: any) => !t.completed && new Date(t.deadline) >= now).length

      setStats({
        completed: completedCount,
        overdue: overdueCount,
        pending: pendingCount
      })

      setNickname(getNickname())
    } catch (error) {
      console.error('加载数据失败:', error)
    }
  }

  useLoad(() => {
    loadData()
  })

  // 清空所有待办
  const clearAllTodos = () => {
    Taro.showModal({
      title: '确认清空',
      content: '确定要清空所有待办事项吗？',
      success: (res) => {
        if (res.confirm) {
          try {
            const userId = getUserId()
            const STORAGE_KEY = 'todos'
            const allTodos = Taro.getStorageSync(STORAGE_KEY) || []
            const filteredTodos = allTodos.filter((todo: any) => todo.userId !== userId)
            Taro.setStorageSync(STORAGE_KEY, filteredTodos)
            loadData()
            Taro.showToast({
              title: '清空成功',
              icon: 'success'
            })
          } catch (error) {
            console.error('清空失败:', error)
            Taro.showToast({
              title: '清空失败',
              icon: 'none'
            })
          }
        }
      }
    })
  }

  // 修改昵称
  const changeNickname = () => {
    const currentNickname = getNickname()
    Taro.showModal({
      title: '修改昵称',
      content: `当前昵称：${currentNickname}\n\n请在控制台手动修改（暂未实现输入框）`,
      showCancel: false,
      success: () => {
        console.log('修改昵称功能开发中')
      }
    })
  }

  return (
    <View className="min-h-full bg-gray-50">
      {/* 头部 */}
      <View className="bg-gradient-to-br from-blue-500 to-blue-600 px-6 pt-12 pb-8">
        <View className="flex items-center">
          <View className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
            <UserIcon size={32} color="#ffffff" />
          </View>
          <View className="ml-4">
            <Text className="block text-xl font-bold text-white mb-1">
              {nickname}
            </Text>
            <Text className="block text-sm text-white/80">
              {getUserId()}
            </Text>
          </View>
        </View>
      </View>

      {/* 统计数据 */}
      <View className="px-4 -mt-4">
        <View className="bg-white rounded-2xl p-4 shadow-sm">
          <View className="flex justify-around">
            <View className="flex-1 text-center">
              <Text className="block text-2xl font-bold text-blue-500 mb-1">
                {stats.pending}
              </Text>
              <Text className="block text-xs text-gray-500">待完成</Text>
            </View>
            <View className="flex-1 text-center border-l border-r border-gray-200">
              <Text className="block text-2xl font-bold text-green-500 mb-1">
                {stats.completed}
              </Text>
              <Text className="block text-xs text-gray-500">已完成</Text>
            </View>
            <View className="flex-1 text-center">
              <Text className="block text-2xl font-bold text-red-500 mb-1">
                {stats.overdue}
              </Text>
              <Text className="block text-xs text-gray-500">已逾期</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 功能列表 */}
      <View className="px-4 mt-4">
        <View className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <View
            className="flex items-center justify-between px-4 py-4 border-b border-gray-100 active:bg-gray-50"
            onClick={changeNickname}
          >
            <Text className="text-sm font-medium text-gray-700">修改昵称</Text>
            <Text className="text-xs text-gray-400">{">"}</Text>
          </View>
          <View
            className="flex items-center justify-between px-4 py-4 active:bg-gray-50"
            onClick={clearAllTodos}
          >
            <Text className="text-sm font-medium text-red-500">清空所有待办</Text>
            <Text className="text-xs text-gray-400">{">"}</Text>
          </View>
        </View>
      </View>

      {/* 版本信息 */}
      <View className="px-4 mt-8 text-center">
        <Text className="block text-xs text-gray-400">
          待办清单 v1.0.0
        </Text>
      </View>
    </View>
  )
}
