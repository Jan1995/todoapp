import Taro from '@tarojs/taro'
import { Network } from '@/network'

export interface UserSettings {
  id: string
  openid: string
  nickname: string
  subscribe_daily_reminder: boolean
  subscribe_deadline_reminder: boolean
  created_at: string
  updated_at: string | null
}

/**
 * 通用登录函数
 * 支持微信小程序和 H5 环境
 */
export async function login(): Promise<UserSettings> {
  const isWeapp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP

  try {
    let user

    if (isWeapp) {
      // 小程序环境：使用 Taro.login 获取 code
      const loginRes = await Taro.login()
      const code = loginRes.code

      if (!code) {
        throw new Error('获取登录凭证失败')
      }

      // 调用后端登录接口
      const res = await Network.request({
        url: '/api/users/login',
        method: 'POST',
        data: {
          code,
          nickname: '用户',
        },
      })

      if (res.data.code === 200) {
        user = res.data.data
      } else {
        throw new Error(res.data.msg || '登录失败')
      }
    } else {
      // H5 环境：使用降级登录（临时 openid）
      console.log('H5 环境，使用降级登录')
      // 检查是否已经有临时 openid
      const storedOpenid = Taro.getStorageSync('openid')
      if (storedOpenid) {
        console.log('发现已存储的 openid:', storedOpenid)
        // 已有 openid，直接登录
        const res = await Network.request({
          url: '/api/users/login',
          method: 'POST',
          data: {
            openid: storedOpenid,
            nickname: '用户',
          },
        })
        console.log('使用已存储 openid 登录响应:', res.data)
        if (res.data && res.data.code === 200) {
          user = res.data.data
        }
      } else {
        console.log('没有已存储的 openid，创建新的')
        // 没有 openid，创建新的
        const tempOpenid = `h5_temp_${Date.now()}`
        console.log('创建临时 openid:', tempOpenid)
        const res = await Network.request({
          url: '/api/users/login',
          method: 'POST',
          data: {
            openid: tempOpenid,
            nickname: 'H5用户',
          },
        })
        console.log('新 openid 登录响应:', res.data)
        if (res.data && res.data.code === 200) {
          user = res.data.data
        }
      }
    }

    if (user) {
      // 保存用户信息到本地存储
      Taro.setStorageSync('userId', user.id)
      Taro.setStorageSync('openid', user.openid)
      console.log('登录成功:', user)
      return user
    } else {
      throw new Error('登录返回数据异常')
    }
  } catch (error) {
    console.error('登录失败:', error)

    // 降级处理：如果后端登录失败，使用本地模拟登录
    console.log('使用本地模拟登录')

    // 检查是否已有持久化的用户信息
    let tempOpenid = Taro.getStorageSync('persistent_openid')
    let tempUserId = Taro.getStorageSync('persistent_userId')

    if (!tempOpenid || !tempUserId) {
      // 生成新的持久化用户标识符
      tempOpenid = `local_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
      tempUserId = `local_id_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`

      // 保存到持久化存储
      Taro.setStorageSync('persistent_openid', tempOpenid)
      Taro.setStorageSync('persistent_userId', tempUserId)
      console.log('创建新的持久化用户标识:', { tempOpenid, tempUserId })
    } else {
      console.log('使用已有的持久化用户标识:', { tempOpenid, tempUserId })
    }

    const localUser: UserSettings = {
      id: tempUserId,
      openid: tempOpenid,
      nickname: '本地用户',
      subscribe_daily_reminder: true,
      subscribe_deadline_reminder: true,
      created_at: new Date().toISOString(),
      updated_at: null,
    }

    // 保存用户信息到本地存储
    Taro.setStorageSync('userId', tempUserId)
    Taro.setStorageSync('openid', tempOpenid)
    Taro.setStorageSync('userSettings', localUser)

    console.log('本地模拟登录成功:', localUser)
    return localUser
  }
}

/**
 * 检查是否已登录
 */
export function isLoggedIn(): boolean {
  const openid = Taro.getStorageSync('openid')
  const userId = Taro.getStorageSync('userId')
  return !!(openid && userId)
}

/**
 * 获取当前用户 openid
 */
export function getOpenid(): string | null {
  return Taro.getStorageSync('openid') || null
}

/**
 * 获取当前用户 ID
 */
export function getUserId(): string | null {
  return Taro.getStorageSync('userId') || null
}

/**
 * 退出登录
 */
export function logout(): void {
  Taro.removeStorageSync('userId')
  Taro.removeStorageSync('openid')
  Taro.removeStorageSync('userSettings')
  console.log('已退出登录')
}

/**
 * 检查是否有手机号
 */
export function hasPhone(): boolean {
  const userSettings = Taro.getStorageSync('userSettings')
  return !!(userSettings && userSettings.phone)
}
