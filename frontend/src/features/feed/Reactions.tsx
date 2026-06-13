import type { User } from '@/api/types'
import { ThumbIcon } from '@/features/feed/icons'

// Overlapping liker-avatar stack with a count circle. Clicking opens the likers modal; falls back to an icon badge when no preview exists.
export function ReactionStack({
  count,
  likers = [],
  onClick,
}: {
  count: number
  likers?: User[]
  onClick: () => void
}) {
  if (count <= 0) return <span />
  const shown = likers.slice(0, 5)
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center hover:opacity-90 focus-visible:outline-2 focus-visible:outline-primary"
      aria-label="See who liked this post"
    >
      <span className="flex items-center">
        {shown.length > 0 ? (
          shown.map((u, i) => (
            <span
              key={u.id}
              className={`size-8 overflow-hidden rounded-full border border-surface bg-canvas ${i > 0 ? '-ml-4' : ''}`}
            >
              {u.avatar ? (
                <img src={u.avatar} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-primary/15 text-[10px] font-medium text-primary">
                  {(u.first_name[0] ?? '').toUpperCase()}
                </span>
              )}
            </span>
          ))
        ) : (
          <span className="flex size-8 items-center justify-center rounded-full border border-surface bg-primary text-white">
            <ThumbIcon filled className="size-4" />
          </span>
        )}
        <span className="-ml-4 flex size-8 items-center justify-center rounded-full border-2 border-surface bg-primary text-[12px] font-medium text-white">
          {count > 9 ? '9+' : count}
        </span>
      </span>
    </button>
  )
}

// Floating like pill with a count, anchored to the bottom-right of the comment bubble.
export function CommentReactionBadge({ count, onClick }: { count: number; onClick: () => void }) {
  if (count <= 0) return null
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="See who liked this comment"
      className="absolute -bottom-3 right-2 flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 shadow-pop focus-visible:outline-2 focus-visible:outline-primary"
    >
      <ThumbIcon className="size-4 text-primary" />
      <span className="text-xs font-medium text-ink">{count}</span>
    </button>
  )
}
