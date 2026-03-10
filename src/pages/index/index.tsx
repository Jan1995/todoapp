import { View, Text, Button } from '@tarojs/components'
import Taro, { useLoad, usePullDownRefresh, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { CircleCheck, Circle, Calendar, Bell, Clock, Settings, Trash, RefreshCw, LogOut } from 'lucide-react-taro'
import { Network } from '@/network'
import { login, logout, type UserSettings } from '@/utils/loginUtils'
import AuthModal from '@/components/AuthModal'
import LoginPage from '@/components/LoginPage'

interface TodoItem {
  id: string
  user_id: string
  title: string
  category: string
  deadline: string
  priority: '高' | '中' | '低'
  completed: boolean
  created_at: string
  remind_sent_at: string | null
}

export default function TodoListPage() {
  const [todos, setTodos] = useState<TodoItem[]>([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [showReminder, setShowReminder] = useState(false)
  const [currentReminderTodo, setCurrentReminderTodo] = useState<TodoItem | null>(null)
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [showLoginPage, setShowLoginPage] = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)

  // 获取今日日期
  // 获取今日日期
  const today = new Date()
  const todayStr = `${today.getMonth() + 1}月${today.getDate()}日`
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  const weekStr = `星期${weekDays[today.getDay()]}`

  // 刷新数据 / 重新登录
  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      const openid = Taro.getStorageSync('openid')
      const userId = Taro.getStorageSync('userId')

      if (openid && userId) {
        // 已登录，只刷新数据
        console.log('刷新数据')
        await loadTodos()
        await loadUserSettings()
        Taro.showToast({
          title: '刷新成功',
          icon: 'success',
          duration: 1000
        })
      } else {
        // 未登录，显示授权弹窗
        console.log('未登录，显示授权弹窗')
        setShowAuthModal(true)
      }
    } catch (error) {
      console.error('刷新失败:', error)
      Taro.showToast({
        title: '刷新失败',
        icon: 'none'
      })
    } finally {
      setRefreshing(false)
    }
  }

  // 授权确认
  const handleAuthConfirm = async (avatarUrl: string, nickname: string) => {
    console.log('========== 用户授权确认 ==========')
    setLoggingIn(true)
    try {
      console.log('用户授权信息:', { avatarUrl, nickname })

      // 调用登录函数（会自动使用 Taro.login 获取 code）
      const user = await login()
      console.log('登录返回的用户信息:', user)

      // 更新昵称
      if (nickname) {
        const openid = Taro.getStorageSync('openid')
        console.log('更新昵称，openid:', openid, 'nickname:', nickname)
        await Network.request({
          url: '/api/users/settings',
          method: 'PUT',
          header: {
            'x-user-openid': openid,
          },
          data: {
            nickname,
          },
        })
        user.nickname = nickname
      }

      // 保存授权状态
      Taro.setStorageSync('hasAuthorized', true)
      console.log('授权状态已保存')

      setUserSettings(user)
      setShowAuthModal(false)

      Taro.showToast({
        title: '授权成功',
        icon: 'success'
      })

      // 加载待办列表
      await loadTodos()
      await loadUserSettings()
    } catch (error) {
      console.error('授权失败:', error)
      Taro.showToast({
        title: '授权失败，请重试',
        icon: 'none'
      })
    } finally {
      setLoggingIn(false)
    }
  }

  // 授权取消
  const handleAuthCancel = () => {
    setShowAuthModal(false)
    Taro.showToast({
      title: '需要授权才能使用',
      icon: 'none'
    })
  }

  // LoginPage 登录成功
  const handleLoginPageSuccess = async (user: UserSettings) => {
    setUserSettings(user)
    setShowLoginPage(false)

    Taro.showToast({
      title: '登录成功',
      icon: 'success'
    })

    // 加载待办列表
    await loadTodos()
    await loadUserSettings()
  }

  // 退出登录
  const handleLogout = async () => {
    Taro.showModal({
      title: '提示',
      content: '确定要退出登录吗？退出后数据将保存在云端，重新登录即可查看',
      confirmText: '退出',
      cancelText: '取消',
      success: async (res) => {
        if (res.confirm) {
          logout()
          setShowSettings(false)
          setShowLoginPage(true)
        }
      }
    })
  }

  // 加载用户设置
  const loadUserSettings = async () => {
    try {
      const openid = Taro.getStorageSync('openid')
      if (!openid) {
        console.log('没有 openid，跳过加载用户设置')
        return
      }

      console.log('加载用户设置，openid:', openid)
      const res = await Network.request({
        url: '/api/users/settings',
        method: 'GET',
        header: {
          'x-user-openid': openid,
        },
      })

      console.log('用户设置响应:', res.data)
      if (res.data.code === 200) {
        setUserSettings(res.data.data)
      }
    } catch (error) {
      console.error('加载用户设置失败:', error)
      // 用户设置加载失败不影响主要功能
    }
  }

  // 更新订阅设置
  const updateSubscription = async (type: 'daily' | 'deadline', value: boolean) => {
    try {
      const openid = Taro.getStorageSync('openid')

      // 先调用订阅消息授权（仅在小程序环境且开启订阅时）
      if (value && Taro.getEnv() === Taro.ENV_TYPE.WEAPP) {
        try {
          // 注意：模板 ID 需要在微信公众平台申请，并替换为实际的模板 ID
          const tmplIds = ['1Rj8orQJcv7B_bqsn6Jk1yyjnk3j6EhXzccwvkXypQo'] // 替换为你的模板 ID
            .filter(Boolean)

          if (tmplIds.length > 0) {
            await Taro.requestSubscribeMessage({
              tmplIds,
            } as any)
          }
        } catch (error) {
          console.error('订阅授权失败:', error)
          // 授权失败不阻止更新设置，可能用户选择了"保持不再询问"
          Taro.showToast({
            title: '授权失败，但设置已更新',
            icon: 'none',
            duration: 2000
          })
        }
      }

      // 更新设置
      const res = await Network.request({
        url: '/api/users/settings',
        method: 'PUT',
        header: {
          'x-user-openid': openid,
        },
        data: {
          subscribe_daily_reminder: type === 'daily' ? value : userSettings?.subscribe_daily_reminder,
          subscribe_deadline_reminder: type === 'deadline' ? value : userSettings?.subscribe_deadline_reminder,
        },
      })

      console.log('更新订阅设置响应:', res.data)

      if (res.data.code === 200) {
        setUserSettings(res.data.data)
        Taro.showToast({
          title: '设置成功',
          icon: 'success',
        })
      } else {
        throw new Error(res.data.msg || '更新失败')
      }
    } catch (error) {
      console.error('更新订阅设置失败:', error)
      Taro.showToast({
        title: '设置失败',
        icon: 'none',
      })
    }
  }

  // 加载待办列表
  const loadTodos = async () => {
    setLoading(true)
    try {
      const storageUserId = Taro.getStorageSync('userId')
      console.log('========== 开始加载待办列表 ==========')
      console.log('userId:', storageUserId)

      // 先尝试从后端获取
      try {
        console.log('尝试从后端获取待办列表...')
        const res = await Network.request({
          url: '/api/todos',
          method: 'GET',
          header: {
            'x-user-id': storageUserId,
          },
        })
        console.log('后端待办列表响应:', res.data)

        if (res.data.code === 200) {
          console.log('后端返回成功，待办数量:', res.data.data?.length || 0)
          setTodos(res.data.data || [])
          return
        } else {
          console.log('后端返回失败，code:', res.data.code, 'msg:', res.data.msg)
        }
      } catch (backendError) {
        console.error('后端获取失败，尝试本地存储:', backendError)
      }

      // 降级处理：从本地存储读取
      console.log('尝试从本地存储读取待办列表...')
      const localTodos = Taro.getStorageSync('localTodos') || []
      console.log('本地存储中的所有待办数量:', localTodos.length)

      const userLocalTodos = localTodos.filter((t: TodoItem) => t.user_id === storageUserId)
      console.log('筛选后的用户待办数量:', userLocalTodos.length)
      console.log('筛选后的用户待办:', userLocalTodos)

      setTodos(userLocalTodos)
    } catch (error) {
      console.error('加载待办列表失败:', error)

      // 最后降级：从本地存储读取
      const storageUserId = Taro.getStorageSync('userId')
      const localTodos = Taro.getStorageSync('localTodos') || []
      const userLocalTodos = localTodos.filter((t: TodoItem) => t.user_id === storageUserId)
      setTodos(userLocalTodos)
    } finally {
      setLoading(false)
    }
  }

  useLoad(() => {
    console.log('========== 页面加载 ==========')
    console.log('检查登录状态...')

    // 先检查本地是否有用户信息
    const storedUserId = Taro.getStorageSync('userId')
    const storedOpenid = Taro.getStorageSync('openid')
    const hasAuthorized = Taro.getStorageSync('hasAuthorized')

    console.log('本地存储状态:', { storedUserId, storedOpenid, hasAuthorized })

    if (storedUserId && storedOpenid) {
      // 本地已有用户信息，直接加载待办列表
      console.log('已登录，开始加载数据')
      loadTodos()
      loadUserSettings()
    } else {
      // 没有用户信息，显示授权弹窗
      console.log('未登录，显示授权弹窗')
      setShowAuthModal(true)
    }
  })

  // 下拉刷新
  usePullDownRefresh(async () => {
    await loadTodos()
    Taro.stopPullDownRefresh()
  })

  // 每次页面显示时刷新数据（用于添加待办事项后自动刷新）
  useDidShow(() => {
    console.log('========== 页面显示 ==========')
    const storedUserId = Taro.getStorageSync('userId')
    const storedOpenid = Taro.getStorageSync('openid')

    console.log('用户ID:', storedUserId, 'OpenID:', storedOpenid)

    if (storedUserId && storedOpenid) {
      console.log('页面显示，开始刷新待办列表')
      loadTodos()
      loadUserSettings()
    } else {
      console.log('页面显示，但用户未登录，跳过刷新')
    }
  })

  // 切换完成状态
  const toggleComplete = async (todo: TodoItem) => {
    const newCompleted = !todo.completed

    try {
      // 先尝试更新后端
      await Network.request({
        url: `/api/todos/${todo.id}`,
        method: 'PUT',
        data: { completed: newCompleted }
      })

      Taro.showToast({
        title: todo.completed ? '已恢复' : '已完成',
        icon: 'success'
      })

      await loadTodos()
    } catch (error) {
      console.error('更新状态失败:', error)

      // 降级处理：更新本地存储
      try {
        const localTodos = Taro.getStorageSync('localTodos') || []
        const updatedTodos = localTodos.map((t: TodoItem) => {
          if (t.id === todo.id) {
            return { ...t, completed: newCompleted }
          }
          return t
        })
        Taro.setStorageSync('localTodos', updatedTodos)

        Taro.showToast({
          title: todo.completed ? '已恢复' : '已完成',
          icon: 'success'
        })

        await loadTodos()
      } catch (localError) {
        console.error('本地更新失败:', localError)
        Taro.showToast({
          title: '操作失败',
          icon: 'none'
        })
      }
    }
  }

  // 删除待办
  const deleteTodo = async (todo: TodoItem) => {
    Taro.showModal({
      title: '确认删除',
      content: `确定要删除"${todo.title}"吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: `/api/todos/${todo.id}`,
              method: 'DELETE'
            })

            Taro.showToast({
              title: '已删除',
              icon: 'success'
            })

            await loadTodos()
          } catch (error) {
            console.error('删除失败:', error)
            Taro.showToast({
              title: '删除失败',
              icon: 'none'
            })
          }
        }
      }
    })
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
      <View className="bg-white px-4 py-6 shadow-sm flex items-center justify-between">
        <View>
          <Text className="block text-2xl font-bold text-gray-900 mb-1">待办清单</Text>
          <View className="flex items-center gap-2">
            <Calendar size={16} color="#6b7280" />
            <Text className="text-sm text-gray-500">{todayStr} {weekStr}</Text>
          </View>
        </View>
        <View className="flex items-center gap-3">
          {/* 刷新/重新登录按钮 */}
          <View
            className={refreshing ? 'opacity-50' : ''}
            onClick={() => !refreshing && handleRefresh()}
          >
            <RefreshCw
              size={24}
              color="#6b7280"
              className={refreshing ? 'animate-spin' : ''}
            />
          </View>
          {/* 设置按钮 */}
          <View onClick={() => setShowSettings(true)}>
            <Settings size={24} color="#6b7280" />
          </View>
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

                  {/* 提醒按钮和删除按钮 */}
                  <View className="flex items-center gap-2">
                    {!todo.completed && isUrgent(todo.deadline) && (
                      <View onClick={() => showReminderModal(todo)}>
                        <Bell size={20} color="#f97316" />
                      </View>
                    )}
                    {/* 只在未显示提醒图标时显示删除图标，避免重叠；已完成或无紧急不显示提醒，此时可显示删除 */}
                    {(todo.completed || !isUrgent(todo.deadline)) && (
                      <View onClick={() => deleteTodo(todo)}>
                        <Trash size={20} color="#9ca3af" />
                      </View>
                    )}
                  </View>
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

      {/* 订阅设置弹窗 */}
      {showSettings && userSettings && (
        <View className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <View className="bg-white rounded-2xl shadow-lg p-6 mx-4 w-full max-w-sm">
            <View className="flex items-center justify-between mb-4">
              <Text className="text-lg font-semibold text-gray-900">消息订阅</Text>
              <View onClick={() => setShowSettings(false)}>
                <Text className="text-gray-400 text-2xl">×</Text>
              </View>
            </View>

            {/* 每日提醒 */}
            <View className="flex items-center justify-between py-4 border-b border-gray-100">
              <View>
                <Text className="text-base font-medium text-gray-900">每日提醒</Text>
                <Text className="text-xs text-gray-500">每天早上8点推送当日待办</Text>
              </View>
              <View
                className={`w-12 h-7 rounded-full p-1 transition-colors ${
                  userSettings.subscribe_daily_reminder ? 'bg-blue-500' : 'bg-gray-200'
                }`}
                onClick={() => updateSubscription('daily', !userSettings.subscribe_daily_reminder)}
              >
                <View
                  className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    userSettings.subscribe_daily_reminder ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </View>
            </View>

            {/* 截止提醒 */}
            <View className="flex items-center justify-between py-4">
              <View>
                <Text className="text-base font-medium text-gray-900">截止提醒</Text>
                <Text className="text-xs text-gray-500">截止前2小时推送提醒</Text>
              </View>
              <View
                className={`w-12 h-7 rounded-full p-1 transition-colors ${
                  userSettings.subscribe_deadline_reminder ? 'bg-blue-500' : 'bg-gray-200'
                }`}
                onClick={() => updateSubscription('deadline', !userSettings.subscribe_deadline_reminder)}
              >
                <View
                  className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    userSettings.subscribe_deadline_reminder ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </View>
            </View>

            <View className="mt-4 p-3 bg-blue-50 rounded-lg">
              <Text className="text-xs text-blue-600">提示：关闭订阅后将不再收到提醒通知</Text>
            </View>

            {/* 退出登录按钮 */}
            <View className="mt-6">
              <Button
                className="w-full bg-red-50 text-red-500 rounded-xl py-3 flex items-center justify-center gap-2"
                onClick={handleLogout}
              >
                <LogOut size={18} color="#ef4444" />
                <Text className="text-sm font-medium">退出登录</Text>
              </Button>
            </View>
          </View>
        </View>
      )}

      {/* 授权弹窗 */}
      <AuthModal
        visible={showAuthModal}
        onConfirm={handleAuthConfirm}
        onCancel={handleAuthCancel}
      />

      {/* 登录页面（支持跨设备登录） */}
      {showLoginPage && (
        <LoginPage
          onLoginSuccess={handleLoginPageSuccess}
          onCancel={() => Taro.reLaunch({ url: '/pages/index/index' })}
        />
      )}

      {/* 登录中遮罩 */}
      {loggingIn && (
        <View className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <View className="bg-white rounded-2xl p-6 mx-4 w-full max-w-sm text-center">
            <Text className="text-base font-medium text-gray-900 mb-2">登录中...</Text>
            <Text className="text-sm text-gray-500">正在获取授权信息</Text>
          </View>
        </View>
      )}
    </View>
  )
}
