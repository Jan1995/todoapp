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
    let nickname = '用户'
    let avatarKey: string | undefined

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

      // 获取用户信息（头像和昵称）
      try {
        console.log('调用 Taro.getUserProfile() 获取用户信息...')
        const profileRes = await Taro.getUserProfile({
          desc: '用于完善用户资料',
        })

        if (profileRes.userInfo) {
          console.log('获取到用户信息:', profileRes.userInfo)
          nickname = profileRes.userInfo.nickName || '用户'

          // 如果用户选择了头像，上传头像
          if (profileRes.userInfo.avatarUrl) {
            console.log('用户选择了头像，开始上传...')
            try {
              // 下载头像图片到本地临时路径
              const downloadRes = await Network.downloadFile({
                url: profileRes.userInfo.avatarUrl,
              })

              console.log('头像下载成功:', downloadRes.tempFilePath)

              // 上传头像到后端
              const uploadRes = await Network.uploadFile({
                url: '/api/users/upload-avatar',
                filePath: downloadRes.tempFilePath,
                name: 'file',
              })

              console.log('头像上传响应:', uploadRes.data)

              const uploadData = JSON.parse(uploadRes.data)
              if (uploadData.code === 200) {
                avatarKey = uploadData.data.avatarKey
                console.log('头像上传成功，key:', avatarKey)
              }
            } catch (avatarError) {
              console.error('头像上传失败:', avatarError)
              // 头像上传失败不影响登录流程
            }
          }
        }
      } catch (profileError) {
        console.error('获取用户信息失败:', profileError)
        // 用户拒绝授权不影响登录流程，使用默认昵称
        console.log('用户拒绝授权，使用默认昵称')
      }

      // 调用后端登录接口
      console.log('调用后端登录接口...')
      console.log('登录参数:', { code, nickname, avatarKey })
      const res = await Network.request({
        url: '/api/users/login',
        method: 'POST',
        data: {
          code,
          nickname,
          avatarKey,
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

      // H5 环境下让用户选择头像
      try {
        console.log('提示用户选择头像...')
        const chooseRes = await Taro.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album', 'camera'],
          sizeType: ['compressed'],
        })

        if (chooseRes.tempFiles && chooseRes.tempFiles.length > 0) {
          const tempFile = chooseRes.tempFiles[0]
          console.log('用户选择了图片:', tempFile.tempFilePath)

          // 上传头像到后端
          const uploadRes = await Network.uploadFile({
            url: '/api/users/upload-avatar',
            filePath: tempFile.tempFilePath,
            name: 'file',
          })

          console.log('头像上传响应:', uploadRes.data)
          const uploadData = JSON.parse(uploadRes.data)

          if (uploadData.code === 200) {
            avatarKey = uploadData.data.avatarKey
            console.log('头像上传成功，key:', avatarKey)
          }
        }
      } catch (chooseError) {
        console.error('用户取消选择图片或选择失败:', chooseError)
        // 用户取消不影响登录流程
      }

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
            nickname: 'H5用户',
            avatarKey,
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
            avatarKey,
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
