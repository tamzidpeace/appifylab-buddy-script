import { memo, useState } from 'react'
import type { Post } from '../../api/types'
import { Avatar } from '../../components/Avatar'
import { Dropdown } from '../../components/Dropdown'
import { useAuthedUser } from '../../lib/auth'
import { timeAgo } from '../../lib/time'
import { CommentSection } from './Comments'
import { LikersModal, type LikersTarget } from './LikersModal'
import { useDeletePost, useTogglePostLike } from './hooks'
import { CommentIcon, ShareIcon, ThumbIcon } from './icons'

function PostCardInner({ post }: { post: Post }) {
  const me = useAuthedUser()
  const toggleLike = useTogglePostLike(post.id)
  const deletePost = useDeletePost()
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [likersTarget, setLikersTarget] = useState<LikersTarget | null>(null)

  const isAuthor = post.author.id === me.id

  function onDelete() {
    if (window.confirm('Delete this post? This cannot be undone.')) {
      deletePost.mutate(post.id)
    }
  }

  return (
    <article className="cv-auto mb-4 rounded-card bg-surface pb-4 pt-6 shadow-card">
      {/* Header — template meta format: "5 minute ago . Public" */}
      <div className="flex items-start justify-between px-6">
        <div className="flex gap-3">
          <Avatar user={post.author} />
          <div>
            <h4 className="text-base font-semibold text-ink-strong">
              {post.author.first_name} {post.author.last_name}
            </h4>
            <p className="text-xs text-ink-faint">
              {timeAgo(post.created_at)} .{' '}
              <span className={post.visibility === 'private' ? 'font-medium text-ink-muted' : ''}>
                {post.visibility === 'private' ? 'Private' : 'Public'}
              </span>
            </p>
          </div>
        </div>

        {/* Template's post dropdown — only the author gets Delete Post (PLAN.md §8) */}
        {isAuthor ? (
          <Dropdown
            buttonLabel="Post options"
            button={
              <svg width="4" height="17" viewBox="0 0 4 17" fill="none" aria-hidden>
                <circle cx="2" cy="2" r="2" fill="#C4C4C4" />
                <circle cx="2" cy="8" r="2" fill="#C4C4C4" />
                <circle cx="2" cy="15" r="2" fill="#C4C4C4" />
              </svg>
            }
          >
            <button
              type="button"
              onClick={onDelete}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-500 hover:bg-line-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-500"
            >
              <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden>
                <path
                  d="M2.25 4.5h13.5M6 4.5V3a1.5 1.5 0 011.5-1.5h3A1.5 1.5 0 0112 3v1.5m2.25 0V15a1.5 1.5 0 01-1.5 1.5h-7.5a1.5 1.5 0 01-1.5-1.5V4.5h10.5zM7.5 8.25v4.5M10.5 8.25v4.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Delete Post
            </button>
          </Dropdown>
        ) : null}
      </div>

      {/* Body */}
      {post.body ? (
        <p className="mt-3 whitespace-pre-wrap break-words px-6 text-[15px] text-ink">{post.body}</p>
      ) : null}
      {post.image_url ? (
        <div className="mt-3 px-6">
          <img
            src={post.image_url}
            alt=""
            className="max-h-[480px] w-full rounded-card object-cover"
            loading="lazy"
          />
        </div>
      ) : null}

      {/* Stats row — like count opens the likers modal ("who liked") */}
      <div className="mt-3 flex items-center justify-between px-6 pb-3 text-[13px] text-ink-faint">
        {post.like_count > 0 ? (
          <button
            type="button"
            onClick={() => setLikersTarget({ kind: 'post', id: post.id })}
            className="flex items-center gap-1.5 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
            aria-label="See who liked this post"
          >
            <span className="flex size-5 items-center justify-center rounded-full border-2 border-surface bg-primary text-white">
              <ThumbIcon filled className="size-[11px]" />
            </span>
            {post.like_count}
          </button>
        ) : (
          <span />
        )}
        {post.comment_count > 0 ? (
          <button
            type="button"
            onClick={() => setCommentsOpen((o) => !o)}
            className="hover:underline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="font-medium text-ink-muted">{post.comment_count}</span> Comment
            {post.comment_count === 1 ? '' : 's'}
          </button>
        ) : null}
      </div>

      {/* Action row — template "_feed_inner_timeline_reaction" (inset strip in dark mode) */}
      <div className="mx-6 flex rounded-card border-y border-line-soft dark:border-transparent dark:bg-inset">
        <button
          type="button"
          onClick={() => toggleLike.mutate()}
          aria-pressed={post.liked_by_me}
          className={`flex flex-1 items-center justify-center gap-2 rounded-card py-2.5 text-sm font-medium transition-colors hover:bg-line-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary dark:hover:bg-[#123150] ${
            post.liked_by_me ? 'text-primary dark:bg-[#123150]' : 'text-ink-muted'
          }`}
        >
          <ThumbIcon filled={post.liked_by_me} />
          {post.liked_by_me ? 'Liked' : 'Like'}
        </button>
        <button
          type="button"
          onClick={() => setCommentsOpen((o) => !o)}
          aria-expanded={commentsOpen}
          className="flex flex-1 items-center justify-center gap-2 rounded-card py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-line-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary dark:hover:bg-[#123150]"
        >
          <CommentIcon />
          Comment
        </button>
        {/* Share — template row item; decorative (sharing is outside the spec) */}
        <span className="flex flex-1 items-center justify-center gap-2 py-2.5 text-sm font-medium text-ink-muted">
          <ShareIcon />
          Share
        </span>
      </div>

      {/* Comments load lazily, only when expanded (PLAN.md §8) */}
      {commentsOpen ? <CommentSection postId={post.id} onShowLikers={setLikersTarget} /> : null}

      {likersTarget ? <LikersModal target={likersTarget} onClose={() => setLikersTarget(null)} /> : null}
    </article>
  )
}

/** Memoized: an optimistic like re-renders one card, not the whole list (PLAN.md §8). */
export const PostCard = memo(PostCardInner)
