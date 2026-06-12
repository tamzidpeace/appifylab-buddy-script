import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query'
import { api } from '../../api/api'
import type { Comment, CreatePostPayload, LikeResult, Page, Post, User } from '../../api/types'

type FeedData = InfiniteData<Page<Post>, string | null>
type CommentsData = InfiniteData<Page<Comment>, string | null>

export const feedKey = ['feed'] as const
export const commentsKey = (postId: number) => ['comments', postId] as const
export const likersKey = (kind: 'post' | 'comment', id: number) => ['likers', kind, id] as const

// ---------------------------------------------------------------------------
// Cache surgery helpers — patch in place, never invalidate whole lists for a
// one-field change (PLAN.md §8). Untouched rows keep identity so memo holds.
// ---------------------------------------------------------------------------

function patchPost(data: FeedData | undefined, postId: number, patch: (p: Post) => Post): FeedData | undefined {
  if (!data) return data
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      data: page.data.map((p) => (p.id === postId ? patch(p) : p)),
    })),
  }
}

function patchCommentTree(
  data: CommentsData | undefined,
  commentId: number,
  patch: (c: Comment) => Comment,
): CommentsData | undefined {
  if (!data) return data
  const walk = (c: Comment): Comment => {
    if (c.id === commentId) return patch(c)
    if (c.replies.length === 0) return c
    const replies = c.replies.map(walk)
    return replies.some((r, i) => r !== c.replies[i]) ? { ...c, replies } : c
  }
  return {
    ...data,
    pages: data.pages.map((page) => ({ ...page, data: page.data.map(walk) })),
  }
}

function applyLikePatch(liked: boolean, count: number) {
  return <T extends { liked_by_me: boolean; like_count: number }>(item: T): T => ({
    ...item,
    liked_by_me: liked,
    like_count: count,
  })
}

function invalidateLikers(qc: QueryClient, kind: 'post' | 'comment', id: number) {
  void qc.invalidateQueries({ queryKey: likersKey(kind, id) })
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useFeed() {
  return useInfiniteQuery({
    queryKey: feedKey,
    queryFn: ({ pageParam }) => api.feed(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
}

/** Lazy: only fetches when the comment section is expanded (PLAN.md §8). */
export function useComments(postId: number, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: commentsKey(postId),
    queryFn: ({ pageParam }) => api.comments(postId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    enabled,
  })
}

/** Lazy: only fetches when the likers modal opens. */
export function useLikers(kind: 'post' | 'comment', id: number) {
  return useInfiniteQuery({
    queryKey: likersKey(kind, id),
    queryFn: ({ pageParam }): Promise<Page<User>> =>
      kind === 'post' ? api.postLikers(id, pageParam) : api.commentLikers(id, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export function useCreatePost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreatePostPayload) => api.createPost(payload),
    onSuccess: (post) => {
      qc.setQueryData<FeedData>(feedKey, (old) => {
        if (!old) return old
        const [first, ...rest] = old.pages
        if (!first) return old
        return { ...old, pages: [{ ...first, data: [post, ...first.data] }, ...rest] }
      })
    },
  })
}

export function useDeletePost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (postId: number) => api.deletePost(postId),
    onMutate: async (postId) => {
      await qc.cancelQueries({ queryKey: feedKey })
      const previous = qc.getQueryData<FeedData>(feedKey)
      qc.setQueryData<FeedData>(feedKey, (old) =>
        old
          ? {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                data: page.data.filter((p) => p.id !== postId),
              })),
            }
          : old,
      )
      return { previous }
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.previous) qc.setQueryData(feedKey, ctx.previous)
    },
  })
}

export function useTogglePostLike(postId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.togglePostLike(postId),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: feedKey })
      const previous = qc.getQueryData<FeedData>(feedKey)
      qc.setQueryData<FeedData>(feedKey, (old) =>
        patchPost(old, postId, (p) =>
          applyLikePatch(!p.liked_by_me, p.like_count + (p.liked_by_me ? -1 : 1))(p),
        ),
      )
      return { previous }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(feedKey, ctx.previous)
    },
    onSuccess: (result: LikeResult) => {
      // reconcile with server truth
      qc.setQueryData<FeedData>(feedKey, (old) =>
        patchPost(old, postId, applyLikePatch(result.liked, result.like_count)),
      )
      invalidateLikers(qc, 'post', postId)
    },
  })
}

export function useToggleCommentLike(postId: number, commentId: number) {
  const qc = useQueryClient()
  const key = commentsKey(postId)
  return useMutation({
    mutationFn: () => api.toggleCommentLike(commentId),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData<CommentsData>(key)
      qc.setQueryData<CommentsData>(key, (old) =>
        patchCommentTree(old, commentId, (c) =>
          applyLikePatch(!c.liked_by_me, c.like_count + (c.liked_by_me ? -1 : 1))(c),
        ),
      )
      return { previous }
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous)
    },
    onSuccess: (result: LikeResult) => {
      qc.setQueryData<CommentsData>(key, (old) =>
        patchCommentTree(old, commentId, applyLikePatch(result.liked, result.like_count)),
      )
      invalidateLikers(qc, 'comment', commentId)
    },
  })
}

export function useCreateComment(postId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ body, parentId }: { body: string; parentId?: number | null }) =>
      api.createComment(postId, body, parentId),
    onSuccess: (comment) => {
      qc.setQueryData<CommentsData>(commentsKey(postId), (old) => {
        if (!old) return old
        if (comment.parent_id === null) {
          // top-level: newest-first → prepend
          const [first, ...rest] = old.pages
          if (!first) return old
          return { ...old, pages: [{ ...first, data: [comment, ...first.data] }, ...rest] }
        }
        // reply: oldest-first under its parent → append
        return patchCommentTree(old, comment.parent_id, (parent) => ({
          ...parent,
          replies: [...parent.replies, comment],
        }))
      })
      qc.setQueryData<FeedData>(feedKey, (old) =>
        patchPost(old, postId, (p) => ({ ...p, comment_count: p.comment_count + 1 })),
      )
    },
  })
}
