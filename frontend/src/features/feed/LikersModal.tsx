import { Avatar } from '@/components/Avatar'
import { Modal } from '@/components/Modal'
import { Spinner } from '@/components/Spinner'
import { useLikers } from '@/features/feed/hooks'

export interface LikersTarget {
  kind: 'post' | 'comment'
  id: number
}

/** "Who liked" — required for posts, comments, and replies alike. */
export function LikersModal({ target, onClose }: { target: LikersTarget; onClose: () => void }) {
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useLikers(
    target.kind,
    target.id,
  )
  const likers = data?.pages.flatMap((p) => p.data) ?? []

  return (
    <Modal title="Liked by" onClose={onClose}>
      {isPending ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : isError ? (
        <p className="py-4 text-center text-sm text-ink-faint">Could not load likes.</p>
      ) : likers.length === 0 ? (
        <p className="py-4 text-center text-sm text-ink-faint">No likes yet.</p>
      ) : (
        <ul className="space-y-3">
          {likers.map((user) => (
            <li key={user.id} className="flex items-center gap-3">
              <Avatar user={user} size="sm" />
              <span className="text-sm font-medium text-ink">
                {user.first_name} {user.last_name}
              </span>
            </li>
          ))}
        </ul>
      )}
      {hasNextPage ? (
        <button
          type="button"
          onClick={() => void fetchNextPage()}
          disabled={isFetchingNextPage}
          className="mt-4 w-full rounded-card border border-line py-2 text-sm font-medium text-ink-muted hover:bg-line-soft focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
        >
          {isFetchingNextPage ? 'Loading…' : 'Show more'}
        </button>
      ) : null}
    </Modal>
  )
}
