import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Comment } from '../../api/types'
import { Avatar } from '../../components/Avatar'
import { Spinner } from '../../components/Spinner'
import { useAuthedUser } from '../../lib/auth'
import { timeAgo } from '../../lib/time'
import { useComments, useCreateComment, useToggleCommentLike } from './hooks'
import type { LikersTarget } from './LikersModal'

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
      <div className="flex w-full items-center rounded-full border border-line-soft bg-canvas/70 pr-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="h-9 w-full bg-transparent px-4 text-sm text-ink outline-none placeholder:text-ink-faint"
        />
        <button
          type="submit"
          disabled={body.trim().length === 0 || createComment.isPending}
          aria-label="Send comment"
          className="rounded-full p-1.5 text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
        >
          {createComment.isPending ? (
            <Spinner className="size-4" />
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </div>
    </form>
  )
}

function CommentItem({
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
          <div className="inline-block max-w-full rounded-card bg-canvas/80 px-3.5 py-2">
            <h4 className="text-[13px] font-semibold text-ink-strong">
              {comment.author.first_name} {comment.author.last_name}
            </h4>
            <p className="whitespace-pre-wrap break-words text-[13px] text-ink">{comment.body}</p>
          </div>

          <div className="mt-1 flex items-center gap-3 px-1 text-xs text-ink-faint">
            <button
              type="button"
              onClick={() => toggleLike.mutate()}
              className={`font-medium hover:underline focus-visible:outline-2 focus-visible:outline-primary ${
                comment.liked_by_me ? 'text-primary' : ''
              }`}
            >
              {comment.liked_by_me ? 'Liked' : 'Like'}
            </button>
            {!isReply ? (
              <button
                type="button"
                onClick={() => setReplying((r) => !r)}
                className="font-medium hover:underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                Reply
              </button>
            ) : null}
            {comment.like_count > 0 ? (
              <button
                type="button"
                onClick={() => onShowLikers({ kind: 'comment', id: comment.id })}
                className="flex items-center gap-1 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                aria-label={`See who liked this ${isReply ? 'reply' : 'comment'}`}
              >
                <span className="flex size-4 items-center justify-center rounded-full bg-primary text-white">
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.3a2 2 0 002-1.7l1.4-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
                  </svg>
                </span>
                {comment.like_count}
              </button>
            ) : null}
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
            <div className="mt-2 space-y-2">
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
}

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
    <div className="border-t border-line-soft px-6 pt-4">
      <CommentBox postId={postId} placeholder="Write a comment" />

      <div className="mt-4 space-y-3 pb-1">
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

        {hasNextPage ? (
          <button
            type="button"
            onClick={() => void fetchNextPage()}
            disabled={isFetchingNextPage}
            className="text-sm font-medium text-ink-muted hover:underline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
          >
            {isFetchingNextPage ? 'Loading…' : 'View previous comments'}
          </button>
        ) : null}
      </div>
    </div>
  )
}
