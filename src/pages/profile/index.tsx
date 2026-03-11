import { View, Text, Button } from '@tarojs/components'
import Taro, { useLoad } from '@tarojs/taro'
import { LogOut, User as UserIcon } from 'lucide-react-taro'
import { useUserStore } from '@/stores/user'

export default function ProfilePage() {
  const user = useUserStore((state) => state.user)
  const logout = useUserStore((state) => state.logout)

  useLoad(() => {
    // 检查登录状态
    if (!user) {
      Taro.redirectTo({
        url: '/pages/login/index'
      })
    }
  })

  // 退出登录
  const handleLogout = async () => {
    Taro.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          logout()
          Taro.showToast({
            title: '已退出登录',
            icon: 'success'
          })
          setTimeout(() => {
            Taro.redirectTo({
              url: '/pages/login/index'
            })
          }, 1500)
        }
      }
    })
  }

  if (!user) {
    return null
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 用户信息卡片 */}
      <View className="bg-white px-4 py-8 shadow-sm">
        <View className="flex flex-col items-center">
          <View className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <UserIcon size={40} color="#3b82f6" />
          </View>
          <Text className="block text-xl font-bold text-gray-900 mb-1">
            {user.nickname || '微信用户'}
          </Text>
          <Text className="block text-sm text-gray-500">
            用户ID: {user.id.slice(0, 8)}...
          </Text>
        </View>
      </View>

      {/* 功能列表 */}
      <View className="flex-1 px-4 py-4">
        <View className="bg-white rounded-xl overflow-hidden">
          <View className="px-4 py-4 border-b border-gray-100">
            <Text className="text-sm text-gray-500">我的待办</Text>
          </View>
          <View className="px-4 py-4 border-b border-gray-100">
            <Text className="text-sm text-gray-500">数据统计</Text>
          </View>
          <View className="px-4 py-4">
            <Text className="text-sm text-gray-500">设置</Text>
          </View>
        </View>
      </View>

      {/* 退出登录按钮 */}
      <View className="px-4 py-4">
        <Button
          className="w-full bg-white text-red-500 border border-red-500 rounded-lg py-3"
          onClick={handleLogout}
        >
          <View className="flex items-center justify-center gap-2">
            <LogOut size={20} color="#ef4444" />
            <Text className="text-base">退出登录</Text>
          </View>
        </Button>
      </View>
    </View>
  )
}
