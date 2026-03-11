import { Network } from '@/network'
import { useUserStore } from '@/stores/user'

/**
 * 带用户认证的网络请求
 * 自动添加 X-User-Id header
 */
export const requestWithAuth = (options: any) => {
  const user = useUserStore.getState().user

  const headers = {
    ...options.header,
    ...(user ? { 'X-User-Id': user.id } : {}),
  }

  return Network.request({
    ...options,
    header: headers,
  })
}

export const uploadFileWithAuth = (options: any) => {
  const user = useUserStore.getState().user

  return Network.uploadFile({
    ...options,
    header: {
      ...(options.header || {}),
      ...(user ? { 'X-User-Id': user.id } : {}),
    },
  })
}
