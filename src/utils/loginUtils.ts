import Taro from '@tarojs/taro'

export interface UserSettings {
  id: string
  nickname: string
  createdAt: string
}

/**
 * 简化的登录函数
 * 使用本地存储，确保数据持久化
 */
export function ensureUserLoggedIn(): UserSettings {
  // 尝试从本地存储获取用户信息
  let userId = Taro.getStorageSync('userId')
  let nickname = Taro.getStorageSync('nickname')

  if (!userId) {
    // 首次使用，创建新用户
    userId = `user_${Date.now()}`
    nickname = '用户'
    Taro.setStorageSync('userId', userId)
    Taro.setStorageSync('nickname', nickname)
  }

  return {
    id: userId,
    nickname,
    createdAt: new Date().toISOString()
  }
}

/**
 * 获取当前用户 ID
 */
export function getUserId(): string {
  return Taro.getStorageSync('userId') || ''
}

/**
 * 获取当前用户昵称
 */
export function getNickname(): string {
  return Taro.getStorageSync('nickname') || '用户'
}
