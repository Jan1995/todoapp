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

  console.log('=== 开始登录流程 ===')
  console.log('环境类型:', isWeapp ? '微信小程序' : 'H5')

  try {
    let user

    if (isWeapp) {
      // 小程序环境：使用 Taro.login 获取 code
      console.log('调用 Taro.login() 获取 code...')
      const loginRes = await Taro.login()
      const code = loginRes.code

      console.log('获取到 code:', code ? '成功' : '失败')
      console.log('Code 值:', code ? code.substring(0, 10) + '...' : 'null')

      if (!code) {
        throw new Error('获取登录凭证失败，请检查微信开发者工具设置')
      }

      // 调用后端登录接口
      console.log('调用后端登录接口...')
      const res = await Network.request({
        url: '/api/users/login',
        method: 'POST',
        data: {
          code,
          nickname: '用户',
        },
      })

      console.log('后端响应:', res.data)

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
      console.log('=== 登录流程完成 ===')
      return user
    } else {
      throw new Error('登录返回数据异常')
    }
  } catch (error: any) {
    console.error('=== 登录失败 ===')
    console.error('错误信息:', error.message)
    console.error('完整错误:', error)
    throw error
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
