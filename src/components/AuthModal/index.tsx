import { View, Text, Button, Input, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { User as UserIcon, LogIn } from 'lucide-react-taro'
import { useState } from 'react'

interface AuthModalProps {
  visible: boolean
  onConfirm: (avatarUrl: string, nickname: string) => void
  onCancel: () => void
}

export default function AuthModal({ visible, onConfirm, onCancel }: AuthModalProps) {
  const [avatarUrl, setAvatarUrl] = useState('')
  const [nickname, setNickname] = useState('')
  const [loading, setLoading] = useState(false)

  // 选择头像
  const handleChooseAvatar = (e: any) => {
    console.log('选择头像:', e.detail.avatarUrl)
    setAvatarUrl(e.detail.avatarUrl)
  }

  // 输入昵称
  const handleNicknameInput = (e: any) => {
    console.log('输入昵称:', e.detail.value)
    setNickname(e.detail.value)
  }

  // 确认授权
  const handleConfirm = async () => {
    // 验证必填项
    if (!nickname.trim()) {
      Taro.showToast({
        title: '请输入昵称',
        icon: 'none'
      })
      return
    }

    setLoading(true)

    try {
      // 调用父组件的确认回调
      await onConfirm(avatarUrl, nickname)
    } catch (error) {
      console.error('授权失败:', error)
      Taro.showToast({
        title: '授权失败，请重试',
        icon: 'none'
      })
    } finally {
      setLoading(false)
    }
  }

  if (!visible) return null

  const isWeapp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP

  return (
    <View className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <View className="bg-white rounded-3xl p-6 mx-4 w-full max-w-sm">
        {/* 头部 */}
        <View className="text-center mb-6">
          <View className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-3">
            <LogIn size={32} color="#3b82f6" />
          </View>
          <Text className="block text-xl font-bold text-gray-900 mb-1">
            欢迎使用
          </Text>
          <Text className="block text-sm text-gray-500">
            请授权登录以使用完整功能
          </Text>
        </View>

        {/* 头像选择 */}
        <View className="mb-4">
          <Text className="block text-sm font-medium text-gray-900 mb-2">
            选择头像
          </Text>
          <View className="flex justify-center mb-3">
            {/* 头像预览 */}
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                className="w-20 h-20 rounded-full border-2 border-blue-200"
                mode="aspectFill"
              />
            ) : (
              <View className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                <UserIcon size={32} color="#9ca3af" />
              </View>
            )}
          </View>
          {/* 头像选择按钮（仅在小程序环境显示） */}
          {isWeapp ? (
            <Button
              openType="chooseAvatar"
              onChooseAvatar={handleChooseAvatar}
              className="w-full bg-blue-50 text-blue-500 text-sm rounded-xl py-2"
            >
              点击选择头像
            </Button>
          ) : (
            <Text className="block text-xs text-gray-400 text-center">
              H5 环境暂不支持头像选择
            </Text>
          )}
        </View>

        {/* 昵称输入 */}
        <View className="mb-6">
          <Text className="block text-sm font-medium text-gray-900 mb-2">
            输入昵称
          </Text>
          <View className="bg-gray-50 rounded-xl px-4 py-3">
            <Input
              type="nickname"
              value={nickname}
              placeholder="请输入您的昵称"
              placeholderClass="text-gray-400 text-sm"
              className="w-full text-sm"
              onInput={handleNicknameInput}
              maxlength={20}
            />
          </View>
        </View>

        {/* 操作按钮 */}
        <View className="flex gap-3">
          <Button
            className="flex-1 bg-white text-gray-900 border border-gray-200 rounded-xl py-3"
            onClick={onCancel}
          >
            取消
          </Button>
          <Button
            className="flex-1 bg-blue-500 text-white rounded-xl py-3"
            onClick={handleConfirm}
          >
            {loading ? '授权中...' : '确认授权'}
          </Button>
        </View>

        {/* 提示信息 */}
        <View className="mt-4 p-3 bg-blue-50 rounded-lg">
          <Text className="text-xs text-blue-600">
            授权后即可使用待办管理、消息推送等功能
          </Text>
        </View>
      </View>
    </View>
  )
}
