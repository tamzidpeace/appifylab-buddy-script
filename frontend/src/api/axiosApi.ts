import axios, { type AxiosError, type AxiosInstance } from 'axios'
import { ApiError, type ApiClient } from '@/api/client'
import type {
  AuthUser,
  Comment,
  CreatePostPayload,
  LikeResult,
  LoginPayload,
  Page,
  Post,
  RegisterPayload,
  User,
} from '@/api/types'

/**
 * Axios implementation of ApiClient against the Laravel API (PLAN.md M3) — identical shapes
 * to mockApi, so swapping it in at ./api.ts is compile-checked. Sanctum SPA cookie mode:
 * `withCredentials` carries the session cookie, the XSRF-TOKEN cookie is primed once via
 * /sanctum/csrf-cookie and echoed as X-XSRF-TOKEN on every mutating request, and the response
 * interceptor collapses Laravel's { message, errors } envelope into the ApiError the UI already
 * handles (status 0 = transport failure, no response). VITE_API_URL is the API origin in
 * cross-origin dev (:5173 → :8080) and unset in the same-origin demo build, where the relative
 * '/api' base resolves against :8080.
 */
const API_ORIGIN = import.meta.env.VITE_API_URL ?? ''

const http: AxiosInstance = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

/**
 * Prime the CSRF cookie once per page load; a failed attempt clears the memo so the next
 * mutating request retries instead of awaiting a permanently rejected promise.
 */
let csrfReady: Promise<void> | null = null
function ensureCsrf(): Promise<void> {
  if (csrfReady === null) {
    csrfReady = axios
      .get(`${API_ORIGIN}/sanctum/csrf-cookie`, { withCredentials: true })
      .then(() => undefined)
      .catch((error: unknown) => {
        csrfReady = null
        throw error
      })
  }
  return csrfReady
}

http.interceptors.request.use(async (config) => {
  const method = (config.method ?? 'get').toLowerCase()
  if (method !== 'get' && method !== 'head') {
    await ensureCsrf()
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; errors?: Record<string, string[]> }>) => {
    const response = error.response
    if (response) {
      throw new ApiError(response.status, response.data?.message ?? error.message, response.data?.errors)
    }
    throw new ApiError(0, error.message)
  },
)

export const axiosApi: ApiClient = {
  async register(payload: RegisterPayload) {
    const { data } = await http.post<AuthUser>('/register', payload)
    return data
  },
  async login(payload: LoginPayload) {
    const { data } = await http.post<AuthUser>('/login', payload)
    return data
  },
  async logout() {
    await http.post('/logout')
  },
  async currentUser() {
    const { data } = await http.get<AuthUser>('/user')
    return data
  },
  async feed(cursor) {
    const { data } = await http.get<Page<Post>>('/posts', { params: { cursor: cursor ?? undefined } })
    return data
  },
  async createPost(payload: CreatePostPayload) {
    if (payload.image) {
      const form = new FormData()
      form.append('visibility', payload.visibility)
      if (payload.body.trim().length > 0) {
        form.append('body', payload.body)
      }
      form.append('image', payload.image)
      const { data } = await http.post<Post>('/posts', form)
      return data
    }
    const { data } = await http.post<Post>('/posts', { body: payload.body, visibility: payload.visibility })
    return data
  },
  async deletePost(id) {
    await http.delete(`/posts/${id}`)
  },
  async togglePostLike(id) {
    const { data } = await http.post<LikeResult>(`/posts/${id}/like`)
    return data
  },
  async postLikers(id, cursor) {
    const { data } = await http.get<Page<User>>(`/posts/${id}/likers`, { params: { cursor: cursor ?? undefined } })
    return data
  },
  async comments(postId, cursor) {
    const { data } = await http.get<Page<Comment>>(`/posts/${postId}/comments`, {
      params: { cursor: cursor ?? undefined },
    })
    return data
  },
  async createComment(postId, body, parentId) {
    const { data } = await http.post<Comment>(`/posts/${postId}/comments`, { body, parent_id: parentId ?? null })
    return data
  },
  async toggleCommentLike(id) {
    const { data } = await http.post<LikeResult>(`/comments/${id}/like`)
    return data
  },
  async commentLikers(id, cursor) {
    const { data } = await http.get<Page<User>>(`/comments/${id}/likers`, { params: { cursor: cursor ?? undefined } })
    return data
  },
}
