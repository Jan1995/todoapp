import { View, Text, Button } from '@tarojs/components'
import Taro, { useLoad } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { useUserStore } from '@/stores/user'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const setUser = useUserStore((state) => state.setUser)

  useLoad(() => {
    // 检查是否已登录
    const user = useUserStore.getState().user
    if (user) {
      Taro.switchTab({
        url: '/pages/index/index'
      })
    }
  })

  // 微信小程序登录
  const handleWechatLogin = async () => {
    if (loading) return

    setLoading(true)
    try {
      // 获取微信登录 code
      const loginRes = await Taro.login()

      if (!loginRes.code) {
        throw new Error('获取微信登录 code 失败')
      }

      // 调用后端登录接口
      const res = await Network.request({
        url: '/api/auth/login',
        method: 'POST',
        data: { code: loginRes.code }
      })

      if (res.data.code === 200) {
        const user = res.data.data

        // 保存用户信息
        setUser(user)

        // 跳转到首页
        Taro.showToast({
          title: '登录成功',
          icon: 'success'
        })

        setTimeout(() => {
          Taro.redirectTo({
            url: '/pages/index/index'
          })
        }, 1500)
      } else {
        throw new Error(res.data.msg || '登录失败')
      }
    } catch (error) {
      console.error('登录失败:', error)
      Taro.showToast({
        title: error.message || '登录失败，请重试',
        icon: 'none'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="flex flex-col items-center justify-center h-full bg-gray-50 px-4">
      <View className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-6">
        <Text className="text-4xl">📝</Text>
      </View>

      <Text className="block text-2xl font-bold text-gray-900 mb-2">
        待办清单
      </Text>

      <Text className="block text-sm text-gray-500 text-center mb-8">
        登录后即可在不同设备上同步您的待办事项
      </Text>

      <Button
        className="w-full max-w-sm bg-green-500 text-white rounded-lg py-3"
        onClick={handleWechatLogin}
        disabled={loading}
      >
        {loading ? '登录中...' : '微信一键登录'}
      </Button>

      <Text className="block text-xs text-gray-400 mt-6 text-center">
        登录即表示同意用户协议和隐私政策
      </Text>
    </View>
  )
}
