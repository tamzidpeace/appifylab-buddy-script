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
  Visibility,
} from '@/api/types'

/**
 * In-memory mock of the frozen contract. Seeded fresh on every page load (the session user id
 * survives reloads via localStorage so the auth flow feels real). Replaced by the Axios client
 * at M3 — both implement ApiClient, so the swap is compile-checked.
 */

const LATENCY_MS = 250
const PAGE_SIZE = 10
const SESSION_KEY = 'mock_session_user_id'

interface DbUser extends AuthUser {
  password: string
}

interface DbPost {
  id: number
  user_id: number
  body: string | null
  image_url: string | null
  visibility: Visibility
  created_at: string
}

interface DbComment {
  id: number
  post_id: number
  user_id: number
  parent_id: number | null
  body: string
  created_at: string
}

interface DbLike {
  user_id: number
  target: 'post' | 'comment'
  target_id: number
  created_at: string
}

const db = {
  users: [] as DbUser[],
  posts: [] as DbPost[],
  comments: [] as DbComment[],
  likes: [] as DbLike[],
  nextId: 1000,
}

const sleep = () => new Promise((r) => setTimeout(r, LATENCY_MS))
const id = () => ++db.nextId
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString()

// ---------------------------------------------------------------------------
// Seed: personas straight from the template pages
// ---------------------------------------------------------------------------

function seed(): void {
  const mk = (
    first: string,
    last: string,
    email: string,
    avatar: string | null,
  ): DbUser => ({
    id: id(),
    first_name: first,
    last_name: last,
    email,
    avatar,
    password: 'password',
  })

  const karim = mk('Karim', 'Saif', 'karim@example.com', '/assets/images/post_img.png')
  const steve = mk('Steve', 'Jobs', 'steve@example.com', '/assets/images/people1.png')
  const ryan = mk('Ryan', 'Roslansky', 'ryan@example.com', '/assets/images/people2.png')
  const dylan = mk('Dylan', 'Field', 'dylan@example.com', '/assets/images/people3.png')
  const radovan = mk('Radovan', 'SkillArena', 'radovan@example.com', '/assets/images/txt_img.png')
  db.users.push(karim, steve, ryan, dylan, radovan)

  const bodies = [
    '-Healthy Tracking App',
    'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.',
    'Shipping the new design system today. Huge thanks to everyone who reviewed!',
    'Hot take: keyset pagination beats OFFSET every single time.',
    'Weekend project: rebuilt my portfolio with React + Tailwind. Feedback welcome!',
    'There are many variations of passages of Lorem Ipsum available.',
    'Just finished a great book on distributed systems. Highly recommend.',
    'Coffee count today: 4. Productivity: questionable.',
    'The best error message is the one that never shows up.',
    'Refactoring is like cleaning your room — you find things you forgot existed.',
  ]

  const authors = [karim, steve, ryan, dylan, radovan]
  for (let i = 0; i < 28; i++) {
    const author = authors[i % authors.length]!
    db.posts.push({
      id: id(),
      user_id: author.id,
      body: bodies[i % bodies.length]!,
      image_url: i % 4 === 0 ? '/assets/images/timeline_img.png' : null,
      visibility: 'public',
      created_at: minutesAgo(5 + i * 37),
    })
  }

  // Likes + comments on the freshest posts so counts/likers are visible immediately
  const recent = [...db.posts].sort((a, b) => b.id - a.id).slice(0, 8)
  for (const post of recent) {
    for (const u of authors.filter((u) => u.id !== post.user_id).slice(0, (post.id % 4) + 1)) {
      db.likes.push({ user_id: u.id, target: 'post', target_id: post.id, created_at: minutesAgo(post.id % 60) })
    }
  }
  const firstRecent = recent[0]
  if (firstRecent) {
    const c1: DbComment = {
      id: id(),
      post_id: firstRecent.id,
      user_id: radovan.id,
      parent_id: null,
      body: 'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.',
      created_at: minutesAgo(21),
    }
    const c2: DbComment = {
      id: id(),
      post_id: firstRecent.id,
      user_id: steve.id,
      parent_id: null,
      body: 'Completely agree with this. Well said!',
      created_at: minutesAgo(14),
    }
    const r1: DbComment = {
      id: id(),
      post_id: firstRecent.id,
      user_id: ryan.id,
      parent_id: c1.id,
      body: 'Replying to say: same experience here.',
      created_at: minutesAgo(12),
    }
    db.comments.push(c1, c2, r1)
    db.likes.push({ user_id: steve.id, target: 'comment', target_id: c1.id, created_at: minutesAgo(10) })
    db.likes.push({ user_id: dylan.id, target: 'comment', target_id: c1.id, created_at: minutesAgo(9) })
  }
}

seed()

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function sessionUser(): DbUser {
  const raw = localStorage.getItem(SESSION_KEY)
  const user = raw ? db.users.find((u) => u.id === Number(raw)) : undefined
  if (!user) throw new ApiError(401, 'Unauthenticated.')
  return user
}

function toUser(u: DbUser): User {
  return { id: u.id, first_name: u.first_name, last_name: u.last_name, avatar: u.avatar ?? null }
}

function toAuthUser(u: DbUser): AuthUser {
  return { ...toUser(u), email: u.email }
}

function likeCount(target: 'post' | 'comment', targetId: number): number {
  return db.likes.filter((l) => l.target === target && l.target_id === targetId).length
}

function likedByMe(target: 'post' | 'comment', targetId: number, me: number): boolean {
  return db.likes.some((l) => l.target === target && l.target_id === targetId && l.user_id === me)
}

/** Most-recent likers as a small avatar-stack preview (newest first). */
function likersPreview(target: 'post' | 'comment', targetId: number, limit = 3): User[] {
  return db.likes
    .filter((l) => l.target === target && l.target_id === targetId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
    .map((l) => db.users.find((u) => u.id === l.user_id))
    .filter((u): u is DbUser => Boolean(u))
    .map(toUser)
}

function toPost(p: DbPost, me: number): Post {
  const author = db.users.find((u) => u.id === p.user_id)
  if (!author) throw new ApiError(500, 'Mock data integrity error')
  return {
    id: p.id,
    author: toUser(author),
    body: p.body,
    image_url: p.image_url,
    visibility: p.visibility,
    like_count: likeCount('post', p.id),
    comment_count: db.comments.filter((c) => c.post_id === p.id).length,
    liked_by_me: likedByMe('post', p.id, me),
    likers_preview: likersPreview('post', p.id),
    created_at: p.created_at,
  }
}

function toComment(c: DbComment, me: number): Comment {
  const author = db.users.find((u) => u.id === c.user_id)
  if (!author) throw new ApiError(500, 'Mock data integrity error')
  const replies = db.comments
    .filter((r) => r.parent_id === c.id)
    .sort((a, b) => a.id - b.id) // replies oldest-first, in full (PLAN.md §6)
    .map((r) => toComment(r, me))
  return {
    id: c.id,
    author: toUser(author),
    body: c.body,
    parent_id: c.parent_id,
    like_count: likeCount('comment', c.id),
    liked_by_me: likedByMe('comment', c.id, me),
    likers_preview: likersPreview('comment', c.id),
    replies,
    created_at: c.created_at,
  }
}

/** Keyset-style pagination over an id-desc-sorted array; cursor = last seen id. */
function paginate<T extends { id: number }>(rows: T[], cursor: string | null | undefined): Page<T> & { raw: T[] } {
  const sorted = [...rows].sort((a, b) => b.id - a.id)
  const from = cursor ? sorted.findIndex((r) => r.id < Number(cursor)) : 0
  const slice = from === -1 ? [] : sorted.slice(from, from + PAGE_SIZE)
  const last = slice[slice.length - 1]
  const hasMore = from !== -1 && from + PAGE_SIZE < sorted.length
  return { data: slice, next_cursor: hasMore && last ? String(last.id) : null, raw: slice }
}

function validate(condition: boolean, field: string, message: string): void {
  if (!condition) throw new ApiError(422, message, { [field]: [message] })
}

// ---------------------------------------------------------------------------
// The client
// ---------------------------------------------------------------------------

export const mockApi: ApiClient = {
  async register(payload: RegisterPayload) {
    await sleep()
    const email = payload.email.trim().toLowerCase()
    validate(!db.users.some((u) => u.email === email), 'email', 'The email has already been taken.')
    validate(payload.password === payload.password_confirmation, 'password', 'The password confirmation does not match.')
    const user: DbUser = {
      id: id(),
      first_name: payload.first_name.trim(),
      last_name: payload.last_name.trim(),
      email,
      avatar: null,
      password: payload.password,
    }
    db.users.push(user)
    localStorage.setItem(SESSION_KEY, String(user.id))
    return toAuthUser(user)
  },

  async login(payload: LoginPayload) {
    await sleep()
    const user = db.users.find(
      (u) => u.email === payload.email.trim().toLowerCase() && u.password === payload.password,
    )
    if (!user) throw new ApiError(422, 'These credentials do not match our records.', {
      email: ['These credentials do not match our records.'],
    })
    localStorage.setItem(SESSION_KEY, String(user.id))
    return toAuthUser(user)
  },

  async logout() {
    await sleep()
    localStorage.removeItem(SESSION_KEY)
  },

  async currentUser() {
    await sleep()
    return toAuthUser(sessionUser())
  },

  async feed(cursor) {
    await sleep()
    const me = sessionUser()
    // Mirrors the backend: public posts + my own private posts, newest first
    const visible = db.posts.filter((p) => p.visibility === 'public' || p.user_id === me.id)
    const page = paginate(visible, cursor)
    return { data: page.raw.map((p) => toPost(p, me.id)), next_cursor: page.next_cursor }
  },

  async createPost(payload: CreatePostPayload) {
    await sleep()
    const me = sessionUser()
    const body = payload.body.trim()
    validate(body.length > 0 || !!payload.image, 'body', 'Write something or attach an image.')
    const post: DbPost = {
      id: id(),
      user_id: me.id,
      body: body.length > 0 ? body : null,
      image_url: payload.image ? URL.createObjectURL(payload.image) : null,
      visibility: payload.visibility,
      created_at: new Date().toISOString(),
    }
    db.posts.push(post)
    return toPost(post, me.id)
  },

  async deletePost(postId) {
    await sleep()
    const me = sessionUser()
    const post = db.posts.find((p) => p.id === postId)
    if (!post) throw new ApiError(404, 'Post not found.')
    if (post.user_id !== me.id) throw new ApiError(403, 'You can only delete your own posts.')
    const commentIds = new Set(db.comments.filter((c) => c.post_id === postId).map((c) => c.id))
    db.posts = db.posts.filter((p) => p.id !== postId)
    db.comments = db.comments.filter((c) => c.post_id !== postId)
    db.likes = db.likes.filter(
      (l) =>
        !(l.target === 'post' && l.target_id === postId) &&
        !(l.target === 'comment' && commentIds.has(l.target_id)),
    )
  },

  async togglePostLike(postId): Promise<LikeResult> {
    await sleep()
    const me = sessionUser()
    const post = db.posts.find((p) => p.id === postId)
    if (!post || (post.visibility === 'private' && post.user_id !== me.id)) {
      throw new ApiError(404, 'Post not found.')
    }
    const existing = db.likes.findIndex(
      (l) => l.target === 'post' && l.target_id === postId && l.user_id === me.id,
    )
    if (existing >= 0) db.likes.splice(existing, 1)
    else db.likes.push({ user_id: me.id, target: 'post', target_id: postId, created_at: new Date().toISOString() })
    return { liked: existing < 0, like_count: likeCount('post', postId) }
  },

  async postLikers(postId, cursor) {
    await sleep()
    sessionUser()
    const likerIds = db.likes
      .filter((l) => l.target === 'post' && l.target_id === postId)
      .map((l) => l.user_id)
    const users = db.users.filter((u) => likerIds.includes(u.id))
    const page = paginate(users, cursor)
    return { data: page.raw.map(toUser), next_cursor: page.next_cursor }
  },

  async comments(postId, cursor) {
    await sleep()
    const me = sessionUser()
    const topLevel = db.comments.filter((c) => c.post_id === postId && c.parent_id === null)
    const page = paginate(topLevel, cursor) // top-level newest-first; replies nested in full
    return { data: page.raw.map((c) => toComment(c, me.id)), next_cursor: page.next_cursor }
  },

  async createComment(postId, body, parentId) {
    await sleep()
    const me = sessionUser()
    const post = db.posts.find((p) => p.id === postId)
    if (!post || (post.visibility === 'private' && post.user_id !== me.id)) {
      throw new ApiError(404, 'Post not found.')
    }
    validate(body.trim().length > 0, 'body', 'Comment cannot be empty.')
    if (parentId != null) {
      const parent = db.comments.find((c) => c.id === parentId && c.post_id === postId)
      if (!parent) throw new ApiError(404, 'Comment not found.')
      // 1 level of replies only — replying to a reply is rejected, same as the backend will
      validate(parent.parent_id === null, 'parent_id', 'You can only reply to top-level comments.')
    }
    const comment: DbComment = {
      id: id(),
      post_id: postId,
      user_id: me.id,
      parent_id: parentId ?? null,
      body: body.trim(),
      created_at: new Date().toISOString(),
    }
    db.comments.push(comment)
    return toComment(comment, me.id)
  },

  async toggleCommentLike(commentId): Promise<LikeResult> {
    await sleep()
    const me = sessionUser()
    const comment = db.comments.find((c) => c.id === commentId)
    if (!comment) throw new ApiError(404, 'Comment not found.')
    const existing = db.likes.findIndex(
      (l) => l.target === 'comment' && l.target_id === commentId && l.user_id === me.id,
    )
    if (existing >= 0) db.likes.splice(existing, 1)
    else db.likes.push({ user_id: me.id, target: 'comment', target_id: commentId, created_at: new Date().toISOString() })
    return { liked: existing < 0, like_count: likeCount('comment', commentId) }
  },

  async commentLikers(commentId, cursor) {
    await sleep()
    sessionUser()
    const likerIds = db.likes
      .filter((l) => l.target === 'comment' && l.target_id === commentId)
      .map((l) => l.user_id)
    const users = db.users.filter((u) => likerIds.includes(u.id))
    const page = paginate(users, cursor)
    return { data: page.raw.map(toUser), next_cursor: page.next_cursor }
  },
}
