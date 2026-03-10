import { View, Text, Button, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Phone as PhoneIcon, Lock, User as UserIcon } from 'lucide-react-taro'
import { Network } from '@/network'
import type { UserSettings } from '@/utils/loginUtils'

interface LoginPageProps {
  onLoginSuccess: (user: UserSettings) => void
  onCancel: () => void
}

export default function LoginPage({ onLoginSuccess, onCancel }: LoginPageProps) {
  const [loginType, setLoginType] = useState<'phone' | 'wechat'>('phone') // 'phone' or 'wechat'
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [loading, setLoading] = useState(false)
  const [sendingCode, setSendingCode] = useState(false)

  const isWeapp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP

  // 发送验证码
  const handleSendCode = async () => {
    // 验证手机号
    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phoneRegex.test(phone)) {
      Taro.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      })
      return
    }

    setSendingCode(true)
    try {
      const res = await Network.request({
        url: '/api/auth/send-code',
        method: 'POST',
        data: {
          phone,
          type: 'login',
        },
      })

      if (res.data.code === 200) {
        Taro.showToast({
          title: '验证码已发送',
          icon: 'success'
        })

        // 开始倒计时
        setCountdown(60)
        const timer = setInterval(() => {
          setCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(timer)
              return 0
            }
            return prev - 1
          })
        }, 1000)
      } else {
        throw new Error(res.data.msg || '发送失败')
      }
    } catch (error: any) {
      console.error('发送验证码失败:', error)
      Taro.showToast({
        title: error.message || '发送失败',
        icon: 'none'
      })
    } finally {
      setSendingCode(false)
    }
  }

  // 手机号登录
  const handlePhoneLogin = async () => {
    // 验证输入
    if (!phone) {
      Taro.showToast({
        title: '请输入手机号',
        icon: 'none'
      })
      return
    }

    if (!code) {
      Taro.showToast({
        title: '请输入验证码',
        icon: 'none'
      })
      return
    }

    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/auth/login-phone',
        method: 'POST',
        data: {
          phone,
          code,
        },
      })

      if (res.data.code === 200) {
        const user = res.data.data

        // 保存用户信息到本地存储
        Taro.setStorageSync('userId', user.id)
        Taro.setStorageSync('openid', user.openid)
        Taro.setStorageSync('hasAuthorized', true)

        Taro.showToast({
          title: '登录成功',
          icon: 'success'
        })

        // 通知父组件登录成功
        onLoginSuccess(user)
      } else {
        throw new Error(res.data.msg || '登录失败')
      }
    } catch (error: any) {
      console.error('登录失败:', error)
      Taro.showToast({
        title: error.message || '登录失败',
        icon: 'none'
      })
    } finally {
      setLoading(false)
    }
  }

  // 微信授权登录
  const handleWechatLogin = async () => {
    if (!isWeapp) {
      Taro.showToast({
        title: '仅支持微信小程序',
        icon: 'none'
      })
      return
    }

    setLoading(true)
    try {
      // 获取微信授权
      const loginRes = await Taro.login()
      if (!loginRes.code) {
        throw new Error('获取登录凭证失败')
      }

      // 调用后端登录接口
      const res = await Network.request({
        url: '/api/users/login',
        method: 'POST',
        data: {
          code: loginRes.code,
          nickname: '用户',
        },
      })

      if (res.data.code === 200) {
        const user = res.data.data

        // 保存用户信息到本地存储
        Taro.setStorageSync('userId', user.id)
        Taro.setStorageSync('openid', user.openid)
        Taro.setStorageSync('hasAuthorized', true)

        Taro.showToast({
          title: '登录成功',
          icon: 'success'
        })

        // 通知父组件登录成功
        onLoginSuccess(user)
      } else {
        throw new Error(res.data.msg || '登录失败')
      }
    } catch (error: any) {
      console.error('微信登录失败:', error)
      Taro.showToast({
        title: error.message || '登录失败',
        icon: 'none'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <View className="bg-white rounded-3xl p-6 mx-4 w-full max-w-sm">
        {/* 头部 */}
        <View className="text-center mb-6">
          <Text className="block text-2xl font-bold text-gray-900 mb-2">
            欢迎登录
          </Text>
          <Text className="block text-sm text-gray-500">
            登录后可跨设备同步数据
          </Text>
        </View>

        {/* 登录方式切换 */}
        {isWeapp && (
          <View className="flex bg-gray-100 rounded-xl p-1 mb-6">
            <View
              className={`flex-1 py-2 rounded-lg text-center text-sm font-medium ${
                loginType === 'phone' ? 'bg-white text-blue-500' : 'text-gray-500'
              }`}
              onClick={() => setLoginType('phone')}
            >
              手机号登录
            </View>
            <View
              className={`flex-1 py-2 rounded-lg text-center text-sm font-medium ${
                loginType === 'wechat' ? 'bg-white text-blue-500' : 'text-gray-500'
              }`}
              onClick={() => setLoginType('wechat')}
            >
              微信授权
            </View>
          </View>
        )}

        {/* 手机号登录 */}
        {loginType === 'phone' && (
          <View>
            {/* 手机号输入 */}
            <View className="mb-4">
              <Text className="block text-sm font-medium text-gray-900 mb-2">手机号</Text>
              <View className="bg-gray-50 rounded-xl px-4 py-3 flex items-center">
                <PhoneIcon size={20} color="#6b7280" />
                <Input
                  type="number"
                  value={phone}
                  placeholder="请输入手机号"
                  placeholderClass="text-gray-400 text-sm"
                  className="w-full text-sm ml-3 bg-transparent"
                  onInput={(e) => setPhone(e.detail.value)}
                  maxlength={11}
                />
              </View>
            </View>

            {/* 验证码输入 */}
            <View className="mb-6">
              <Text className="block text-sm font-medium text-gray-900 mb-2">验证码</Text>
              <View className="bg-gray-50 rounded-xl px-4 py-3 flex items-center">
                <Lock size={20} color="#6b7280" />
                <Input
                  type="number"
                  value={code}
                  placeholder="请输入验证码"
                  placeholderClass="text-gray-400 text-sm"
                  className="w-full text-sm ml-3 bg-transparent"
                  onInput={(e) => setCode(e.detail.value)}
                  maxlength={6}
                />
                <Button
                  className={`ml-2 px-3 py-1 rounded-lg text-xs ${
                    countdown > 0
                      ? 'bg-gray-200 text-gray-400'
                      : 'bg-blue-500 text-white'
                  }`}
                  onClick={handleSendCode}
                  disabled={countdown > 0 || sendingCode}
                >
                  {countdown > 0 ? `${countdown}s` : '发送验证码'}
                </Button>
              </View>
            </View>

            {/* 登录按钮 */}
            <Button
              className="w-full bg-blue-500 text-white rounded-xl py-3 mb-4"
              onClick={handlePhoneLogin}
              disabled={loading}
            >
              {loading ? '登录中...' : '登录'}
            </Button>
          </View>
        )}

        {/* 微信授权登录 */}
        {loginType === 'wechat' && (
          <View>
            <View className="mb-6">
              <Text className="block text-sm font-medium text-gray-900 mb-2">
                使用微信授权登录
              </Text>
              <Text className="block text-xs text-gray-500">
                授权后可跨设备同步您的待办数据
              </Text>
            </View>

            <Button
              className="w-full bg-green-500 text-white rounded-xl py-3 flex items-center justify-center gap-2"
              onClick={handleWechatLogin}
              disabled={loading}
            >
              <UserIcon size={20} color="#ffffff" />
              {loading ? '登录中...' : '微信授权登录'}
            </Button>
          </View>
        )}

        {/* 提示信息 */}
        <View className="mt-4 p-3 bg-blue-50 rounded-lg">
          <Text className="text-xs text-blue-600">
            💡 登录后可跨设备同步待办数据，无需担心数据丢失
          </Text>
        </View>

        {/* 取消按钮 */}
        <View className="mt-6 text-center">
          <Text className="text-sm text-gray-500" onClick={onCancel}>
            暂不登录
          </Text>
        </View>

        {/* 加载中遮罩 */}
        {loading && (
          <View className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <View className="bg-white rounded-2xl p-6 mx-4 w-full max-w-sm text-center">
              <Text className="text-base font-medium text-gray-900 mb-2">登录中...</Text>
              <Text className="text-sm text-gray-500">正在获取授权信息</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  )
}
