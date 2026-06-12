import { memo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Comment } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { Spinner } from '@/components/Spinner'
import { useAuthedUser } from '@/lib/auth'
import { timeAgo } from '@/lib/time'
import { useComments, useCreateComment, useToggleCommentLike } from '@/features/feed/hooks'
import { ImageIcon, MicIcon } from '@/features/feed/icons'
import { CommentReactionBadge } from '@/features/feed/Reactions'
import type { LikersTarget } from '@/features/feed/LikersModal'

function CommentBox({
  postId,
  parentId,
  placeholder,
  autoFocus,
  onDone,
}: {
  postId: number
  parentId?: number | null
  placeholder: string
  autoFocus?: boolean
  onDone?: () => void
}) {
  const user = useAuthedUser()
  const createComment = useCreateComment(postId)
  const [body, setBody] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = body.trim()
    if (trimmed.length === 0 || createComment.isPending) return
    createComment.mutate(
      { body: trimmed, parentId: parentId ?? null },
      {
        onSuccess: () => {
          setBody('')
          onDone?.()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <Avatar user={user} size="sm" />
      {/* Template comment box: rounded inset field, mic + image glyphs; Enter to post. */}
      <div className="flex w-full min-w-0 items-center gap-3 rounded-full bg-inset px-4">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="h-10 w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
        />
        <div className="flex shrink-0 items-center gap-2.5 text-ink-faint">
          {createComment.isPending ? (
            <Spinner className="size-4" />
          ) : (
            <>
              <MicIcon className="size-4" />
              <ImageIcon className="size-4" />
            </>
          )}
        </div>
        <button type="submit" className="sr-only">
          Post comment
        </button>
      </div>
    </form>
  )
}

/**
 * Memoized: patchCommentTree keeps untouched nodes' identity, so liking one comment
 * re-renders only that node — not every comment in the tree (PLAN.md §8).
 */
const CommentItem = memo(function CommentItemInner({
  postId,
  comment,
  isReply,
  onShowLikers,
}: {
  postId: number
  comment: Comment
  isReply: boolean
  onShowLikers: (target: LikersTarget) => void
}) {
  const toggleLike = useToggleCommentLike(postId, comment.id)
  const [replying, setReplying] = useState(false)

  return (
    <div className={isReply ? 'ml-10' : ''}>
      <div className="flex gap-2">
        <Avatar user={comment.author} size="sm" />
        <div className="min-w-0 flex-1">
          {/* Bubble + floating reaction badge (template `_total_reactions`) */}
          <div className="relative inline-block max-w-full rounded-xl bg-inset px-3.5 py-2.5">
            <h4 className="text-[13px] font-semibold text-ink-strong">
              {comment.author.first_name} {comment.author.last_name}
            </h4>
            <p className="whitespace-pre-wrap break-words text-[13px] text-ink">{comment.body}</p>
            <CommentReactionBadge
              count={comment.like_count}
              onClick={() => onShowLikers({ kind: 'comment', id: comment.id })}
            />
          </div>

          {/* Actions — template "Like. Reply. Share .21m" */}
          <div
            className={`flex items-center gap-3 px-1 text-xs text-ink-faint ${
              comment.like_count > 0 ? 'mt-4' : 'mt-1.5'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleLike.mutate()}
              className={`font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-primary ${
                comment.liked_by_me ? 'text-primary' : 'text-ink-muted'
              }`}
            >
              {comment.liked_by_me ? 'Liked' : 'Like'}
            </button>
            {!isReply ? (
              <button
                type="button"
                onClick={() => setReplying((r) => !r)}
                className="font-semibold text-ink-muted hover:underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                Reply
              </button>
            ) : null}
            {!isReply ? <span className="font-semibold text-ink-muted">Share</span> : null}
            <span aria-hidden>·</span>
            <span>{timeAgo(comment.created_at)}</span>
          </div>

          {replying ? (
            <div className="mt-2">
              <CommentBox
                postId={postId}
                parentId={comment.id}
                placeholder={`Reply to ${comment.author.first_name}…`}
                autoFocus
                onDone={() => setReplying(false)}
              />
            </div>
          ) : null}

          {/* One level of replies, oldest-first, in full (PLAN.md §6) */}
          {comment.replies.length > 0 ? (
            <div className="mt-3 space-y-3">
              {comment.replies.map((reply) => (
                <CommentItem
                  key={reply.id}
                  postId={postId}
                  comment={reply}
                  isReply
                  onShowLikers={onShowLikers}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
})

export function CommentSection({
  postId,
  onShowLikers,
}: {
  postId: number
  onShowLikers: (target: LikersTarget) => void
}) {
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useComments(
    postId,
    true,
  )
  const comments = data?.pages.flatMap((p) => p.data) ?? []

  return (
    <div className="px-6 pt-4">
      <CommentBox postId={postId} placeholder="Write a comment" />

      {hasNextPage ? (
        <button
          type="button"
          onClick={() => void fetchNextPage()}
          disabled={isFetchingNextPage}
          className="mt-4 text-sm font-semibold text-ink-muted hover:underline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
        >
          {isFetchingNextPage ? 'Loading…' : 'View previous comments'}
        </button>
      ) : null}

      <div className="mt-4 space-y-4 pb-1">
        {isPending ? (
          <div className="flex justify-center py-3">
            <Spinner />
          </div>
        ) : isError ? (
          <p className="py-2 text-center text-sm text-ink-faint">Could not load comments.</p>
        ) : comments.length === 0 ? (
          <p className="py-2 text-center text-sm text-ink-faint">No comments yet. Be the first!</p>
        ) : (
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              postId={postId}
              comment={comment}
              isReply={false}
              onShowLikers={onShowLikers}
            />
          ))
        )}
      </div>
    </div>
  )
}
