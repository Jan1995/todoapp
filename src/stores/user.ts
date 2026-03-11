import { create } from 'zustand'

export interface UserInfo {
  id: string
  openid: string
  nickname: string
  avatar: string
}

interface UserState {
  user: UserInfo | null
  isLoggedIn: boolean
  setUser: (user: UserInfo | null) => void
  logout: () => void
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  isLoggedIn: false,
  setUser: (user) => set({ user, isLoggedIn: !!user }),
  logout: () => set({ user: null, isLoggedIn: false }),
}))
