import { create } from 'zustand'
import { api } from '@/api/api'
import { isApiError } from '@/api/client'
import type { AuthUser, LoginPayload, RegisterPayload } from '@/api/types'

/** Discriminated union — the route guard narrows on `status`, no nullable-user checks. */
export type AuthState =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'authed'; user: AuthUser }

interface AuthStore {
  status: 'loading' | 'guest' | 'authed'
  user: AuthUser | null
  bootstrap: () => Promise<void>
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
}

/**
 * Client/global auth state in Zustand (server state stays in TanStack Query). The store lives
 * outside React, so its actions are stable references and `set()` is always safe — no provider,
 * no "setState after unmount" guard. `bootstrap()` runs once from main.tsx on app load.
 */
export const useAuthStore = create<AuthStore>((set) => ({
  status: 'loading',
  user: null,
  bootstrap: async () => {
    try {
      const user = await api.currentUser()
      set({ status: 'authed', user })
    } catch (e: unknown) {
      set({ status: 'guest', user: null })
      if (!isApiError(e) || e.status !== 401) console.error(e)
    }
  },
  login: async (payload) => {
    const user = await api.login(payload)
    set({ status: 'authed', user })
  },
  register: async (payload) => {
    const user = await api.register(payload)
    set({ status: 'authed', user })
  },
  logout: async () => {
    await api.logout()
    set({ status: 'guest', user: null })
  },
}))

/**
 * Compatible facade over the store: returns the discriminated `state` plus the actions, so
 * existing consumers (guards, pages, Navbar) don't change. Actions are stable references;
 * only `status` and `user` are subscribed.
 */
export function useAuth(): {
  state: AuthState
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
} {
  const status = useAuthStore((s) => s.status)
  const user = useAuthStore((s) => s.user)
  const login = useAuthStore((s) => s.login)
  const register = useAuthStore((s) => s.register)
  const logout = useAuthStore((s) => s.logout)

  const state: AuthState =
    status === 'authed' && user ? { status: 'authed', user } : { status: status === 'authed' ? 'guest' : status }

  return { state, login, register, logout }
}

/** For screens that are only reachable when authed (inside the route guard). */
export function useAuthedUser(): AuthUser {
  const user = useAuthStore((s) => s.user)
  if (!user) throw new Error('useAuthedUser outside an authed route')
  return user
}
