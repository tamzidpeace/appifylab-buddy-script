import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../api/api'
import { isApiError } from '../api/client'
import type { AuthUser, LoginPayload, RegisterPayload } from '../api/types'

/** Discriminated union — the route guard narrows on `status`, no nullable-user checks. */
export type AuthState =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'authed'; user: AuthUser }

interface AuthContextValue {
  state: AuthState
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    api
      .currentUser()
      .then((user) => {
        if (!cancelled) setState({ status: 'authed', user })
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ status: 'guest' })
        if (!isApiError(e) || e.status !== 401) console.error(e)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (payload: LoginPayload) => {
    const user = await api.login(payload)
    setState({ status: 'authed', user })
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const user = await api.register(payload)
    setState({ status: 'authed', user })
  }, [])

  const logout = useCallback(async () => {
    await api.logout()
    setState({ status: 'guest' })
  }, [])

  const value = useMemo(
    () => ({ state, login, register, logout }),
    [state, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** For screens that are only reachable when authed (inside the route guard). */
export function useAuthedUser(): AuthUser {
  const { state } = useAuth()
  if (state.status !== 'authed') throw new Error('useAuthedUser outside an authed route')
  return state.user
}
