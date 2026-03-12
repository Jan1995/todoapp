import { View, Text, Button, Image } from '@tarojs/components'
import Taro, { useLoad, usePullDownRefresh, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { User as UserIcon, CircleCheck, Clock, TriangleAlert, Settings, LogOut, LogIn } from 'lucide-react-taro'
import { login, type UserSettings } from '@/utils/loginUtils'

interface TodoItem {
  id: string
  title: string
  category: string
  deadline: string
  priority: '高' | '中' | '低'
  completed: boolean
  created_at: string
}

interface TodoStats {
  completed: number
  overdue: number
  pending: number
}

export default function ProfilePage() {
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string>('')
  const [stats, setStats] = useState<TodoStats>({ completed: 0, overdue: 0, pending: 0 })
  const [loading, setLoading] = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)

  // 检查是否已登录
  const isLoggedIn = () => {
    const openid = Taro.getStorageSync('openid')
    const userId = Taro.getStorageSync('userId')
    return !!(openid && userId)
  }

  // 登录
  const handleLogin = async () => {
    setLoggingIn(true)
    try {
      const user = await login()
      setUserSettings(user)
      Taro.showToast({
        title: '登录成功',
        icon: 'success'
      })
      // 登录成功后重新加载数据
      await loadUserInfo()
      await loadStats()
    } catch (error) {
      console.error('登录失败:', error)
      Taro.showToast({
        title: '登录失败',
        icon: 'none'
      })
    } finally {
      setLoggingIn(false)
    }
  }

  // 加载用户信息
  const loadUserInfo = async () => {
    try {
      const openid = Taro.getStorageSync('openid')
      if (!openid) {
        console.log('没有 openid，跳过加载用户信息')
        return
      }

      const res = await Network.request({
        url: '/api/users/settings',
        method: 'GET',
        header: {
          'x-user-openid': openid,
        },
      })

      if (res.data.code === 200) {
        console.log('用户设置数据:', res.data.data)
        setUserSettings(res.data.data)

        // 如果有 avatar_key，获取头像 URL
        if (res.data.data.avatar_key) {
          console.log('检测到 avatar_key，正在获取头像URL:', res.data.data.avatar_key)
          try {
            const avatarRes = await Network.request({
              url: '/api/users/avatar-url',
              method: 'GET',
              header: {
                'x-user-openid': openid,
              },
            })

            console.log('头像URL响应:', avatarRes.data)
            if (avatarRes.data.code === 200) {
              setAvatarUrl(avatarRes.data.data.avatarUrl)
              console.log('头像URL已设置:', avatarRes.data.data.avatarUrl)
            }
          } catch (error) {
            console.error('获取头像URL失败:', error)
          }
        } else {
          console.log('用户未设置头像')
        }
      }
    } catch (error) {
      console.error('加载用户信息失败:', error)
    }
  }

  // 加载待办统计
  const loadStats = async () => {
    setLoading(true)
    try {
      const userId = Taro.getStorageSync('userId')
      if (!userId) {
        console.log('没有 userId，跳过加载统计')
        return
      }

      const res = await Network.request({
        url: '/api/todos',
        method: 'GET',
        header: {
          'x-user-id': userId,
        },
      })

      if (res.data.code === 200) {
        const todos: TodoItem[] = res.data.data || []
        const now = new Date()

        const completedCount = todos.filter(t => t.completed).length
        const overdueCount = todos.filter(t => !t.completed && new Date(t.deadline) < now).length
        const pendingCount = todos.filter(t => !t.completed && new Date(t.deadline) >= now).length

        setStats({
          completed: completedCount,
          overdue: overdueCount,
          pending: pendingCount,
        })
      }
    } catch (error) {
      console.error('加载统计失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 选择并上传头像
  const handleUploadAvatar = async () => {
    try {
      const res = await Taro.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed'],
      })

      if (res.tempFiles && res.tempFiles.length > 0) {
        const tempFile = res.tempFiles[0]
        Taro.showLoading({ title: '上传中...' })

        try {
          // 1. 上传头像到后端
          const uploadRes = await Network.uploadFile({
            url: '/api/users/upload-avatar',
            filePath: tempFile.tempFilePath,
            name: 'file',
          })

          console.log('头像上传响应:', uploadRes.data)

          const uploadData = JSON.parse(uploadRes.data)
          if (uploadData.code === 200) {
            const avatarKey = uploadData.data.avatarKey

            // 2. 更新用户设置
            const openid = Taro.getStorageSync('openid')
            const updateRes = await Network.request({
              url: '/api/users/settings',
              method: 'PUT',
              header: {
                'x-user-openid': openid,
              },
              data: {
                avatarKey,
              },
            })

            console.log('更新用户设置响应:', updateRes.data)

            if (updateRes.data.code === 200) {
              // 3. 重新加载用户信息
              await loadUserInfo()
              Taro.showToast({
                title: '头像设置成功',
                icon: 'success',
              })
            } else {
              throw new Error(updateRes.data.msg || '更新失败')
            }
          } else {
            throw new Error(uploadData.msg || '上传失败')
          }
        } catch (error) {
          console.error('头像上传失败:', error)
          Taro.showToast({
            title: '上传失败',
            icon: 'none',
          })
        } finally {
          Taro.hideLoading()
        }
      }
    } catch (error) {
      console.error('选择图片失败:', error)
      if (error.errMsg && !error.errMsg.includes('cancel')) {
        Taro.showToast({
          title: '选择图片失败',
          icon: 'none',
        })
      }
    }
  }

  // 退出登录
  const handleLogout = () => {
    Taro.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？清除数据后将无法恢复。',
      success: (res) => {
        if (res.confirm) {
          // 清除本地存储
          Taro.removeStorageSync('userId')
          Taro.removeStorageSync('openid')
          Taro.removeStorageSync('userSettings')

          Taro.showToast({
            title: '已退出',
            icon: 'success'
          })

          // 重新加载页面
          setTimeout(() => {
            Taro.reLaunch({
              url: '/pages/index/index'
            })
          }, 1500)
        }
      }
    })
  }

  // 获取注册时间
  const getJoinDate = () => {
    if (!userSettings?.created_at) return '-'
    const date = new Date(userSettings.created_at)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // 打开订阅设置
  const openSubscriptionSettings = () => {
    Taro.showModal({
      title: '订阅设置',
      content: `每日提醒：${userSettings?.subscribe_daily_reminder ? '已开启' : '已关闭'}\n截止提醒：${userSettings?.subscribe_deadline_reminder ? '已开启' : '已关闭'}`,
      showCancel: false,
    })
  }

  useLoad(() => {
    loadUserInfo()
    loadStats()
  })

  usePullDownRefresh(async () => {
    await loadUserInfo()
    await loadStats()
    Taro.stopPullDownRefresh()
  })

  // 页面显示时重新加载数据（用于解决 switchTab 不会触发 useLoad 的问题）
  useDidShow(() => {
    console.log('Profile 页面显示，刷新数据')

    if (isLoggedIn()) {
      loadUserInfo()
      loadStats()
    }
  })

  // 未登录状态显示
  if (!isLoggedIn()) {
    return (
      <View className="flex flex-col min-h-full bg-gray-50">
        {/* 头部 */}
        <View className="bg-gradient-to-br from-blue-500 to-blue-600 px-6 pt-12 pb-8">
          <View className="flex items-center">
            <View className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <UserIcon size={32} color="#ffffff" />
            </View>
            <View className="ml-4 flex-1">
              <Text className="block text-xl font-bold text-white mb-1">
                未登录
              </Text>
              <Text className="block text-sm text-white/80">
                请登录后查看个人信息
              </Text>
            </View>
          </View>
        </View>

        {/* 登录提示 */}
        <View className="px-4 mt-8">
          <View className="bg-white rounded-2xl shadow-sm p-6 text-center">
            <LogIn size={48} color="#3b82f6" className="mx-auto mb-4" />
            <Text className="block text-base font-medium text-gray-900 mb-2">
              登录以查看您的待办统计
            </Text>
            <Text className="block text-sm text-gray-500 mb-6">
              登录后可以查看您的个人信息、待办统计和订阅设置
            </Text>
            <Button
              className="w-full bg-blue-500 text-white rounded-xl py-3"
              onClick={() => !loggingIn && handleLogin()}
            >
              {loggingIn ? '登录中...' : '立即登录'}
            </Button>
          </View>
        </View>

        {/* 提示信息 */}
        <View className="px-4 mt-4 mb-8">
          <View className="bg-blue-50 rounded-xl p-4">
            <Text className="block text-sm text-blue-500 mb-2">💡 提示</Text>
            <Text className="block text-xs text-blue-600 leading-relaxed">
              • 登录后可以查看待办统计{'\n'}
              • 登录后可以管理订阅设置{'\n'}
              • 登录后可以退出登录清除数据
            </Text>
          </View>
        </View>

        {/* 加载中遮罩 */}
        {loggingIn && (
          <View className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Text className="text-white text-sm">登录中...</Text>
          </View>
        )}
      </View>
    )
  }

  return (
    <View className="flex flex-col min-h-full bg-gray-50">
      {/* 头部用户信息卡片 */}
      <View className="bg-gradient-to-br from-blue-500 to-blue-600 px-6 pt-12 pb-8">
        <View className="flex items-center">
          <View
            className="w-16 h-16 rounded-full border-2 border-white/30 overflow-hidden"
            onClick={handleUploadAvatar}
          >
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                className="w-full h-full"
                mode="aspectFill"
              />
            ) : (
              <View className="w-full h-full bg-white/20 flex items-center justify-center">
                <UserIcon size={32} color="#ffffff" />
              </View>
            )}
          </View>
          <View className="ml-4 flex-1">
            <Text className="block text-xl font-bold text-white mb-1">
              {userSettings?.nickname || '用户'}
            </Text>
            <Text className="block text-sm text-white/80">
              注册时间：{getJoinDate()}
            </Text>
          </View>
        </View>
        <Text className="block text-xs text-white/60 mt-3">
          点击头像可更换图片
        </Text>
      </View>

      {/* 统计信息 */}
      <View className="px-4 -mt-4">
        <View className="bg-white rounded-2xl shadow-sm p-4">
          <Text className="block text-sm font-medium text-gray-900 mb-4">待办统计</Text>
          <View className="grid grid-cols-3 gap-4">
            {/* 已完成 */}
            <View className="flex flex-col items-center">
              <View className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mb-2">
                <CircleCheck size={24} color="#22c55e" />
              </View>
              <Text className="block text-2xl font-bold text-green-600">
                {stats.completed}
              </Text>
              <Text className="block text-xs text-gray-500 mt-1">已完成</Text>
            </View>

            {/* 已逾期 */}
            <View className="flex flex-col items-center">
              <View className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-2">
                <TriangleAlert size={24} color="#ef4444" />
              </View>
              <Text className="block text-2xl font-bold text-red-600">
                {stats.overdue}
              </Text>
              <Text className="block text-xs text-gray-500 mt-1">已逾期</Text>
            </View>

            {/* 待处理 */}
            <View className="flex flex-col items-center">
              <View className="w-12 h-12 bg-orange-50 rounded-full flex items-center justify-center mb-2">
                <Clock size={24} color="#f97316" />
              </View>
              <Text className="block text-2xl font-bold text-orange-600">
                {stats.pending}
              </Text>
              <Text className="block text-xs text-gray-500 mt-1">待处理</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 功能列表 */}
      <View className="px-4 mt-4">
        <View className="bg-white rounded-2xl shadow-sm overflow-hidden">
          {/* 订阅设置 */}
          <View
            className="flex items-center justify-between px-4 py-4 border-b border-gray-100 active:bg-gray-50"
            onClick={openSubscriptionSettings}
          >
            <View className="flex items-center">
              <Settings size={20} color="#6b7280" />
              <Text className="block ml-3 text-sm text-gray-900">订阅设置</Text>
            </View>
            <Text className="text-xs text-gray-400">查看</Text>
          </View>

          {/* 退出登录 */}
          <View
            className="flex items-center justify-between px-4 py-4 active:bg-gray-50"
            onClick={handleLogout}
          >
            <View className="flex items-center">
              <LogOut size={20} color="#6b7280" />
              <Text className="block ml-3 text-sm text-gray-900">退出登录</Text>
            </View>
            <Text className="text-xs text-gray-400">清除数据</Text>
          </View>
        </View>
      </View>

      {/* 提示信息 */}
      <View className="px-4 mt-4 mb-8">
        <View className="bg-blue-50 rounded-xl p-4">
          <Text className="block text-sm text-blue-500 mb-2">💡 提示</Text>
          <Text className="block text-xs text-blue-600 leading-relaxed">
            • 已完成：所有标记为完成的待办事项{'\n'}
            • 已逾期：截止时间已过但未完成的待办{'\n'}
            • 待处理：未完成且未逾期的待办事项{'\n'}
            • 退出登录会清除本地存储数据
          </Text>
        </View>
      </View>

      {/* 加载中遮罩 */}
      {loading && (
        <View className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Text className="text-white text-sm">加载中...</Text>
        </View>
      )}
    </View>
  )
}
