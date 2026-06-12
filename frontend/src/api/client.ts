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
 * The single seam between UI and data source. mockApi (M1) and the Axios client (M3)
 * both implement this — any shape drift between them is a compile error.
 */
export interface ApiClient {
  register(payload: RegisterPayload): Promise<AuthUser>
  login(payload: LoginPayload): Promise<AuthUser>
  logout(): Promise<void>
  /** Rejects with ApiError(401) when there is no session. */
  currentUser(): Promise<AuthUser>

  feed(cursor?: string | null): Promise<Page<Post>>
  createPost(payload: CreatePostPayload): Promise<Post>
  deletePost(id: number): Promise<void>

  togglePostLike(id: number): Promise<LikeResult>
  postLikers(id: number, cursor?: string | null): Promise<Page<User>>

  comments(postId: number, cursor?: string | null): Promise<Page<Comment>>
  createComment(postId: number, body: string, parentId?: number | null): Promise<Comment>
  toggleCommentLike(id: number): Promise<LikeResult>
  commentLikers(id: number, cursor?: string | null): Promise<Page<User>>
}

/** Mirrors Laravel's error envelope: { message, errors: { field: [msg] } } on 422. */
export class ApiError extends Error {
  readonly status: number
  readonly errors?: Record<string, string[]>

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError
}
