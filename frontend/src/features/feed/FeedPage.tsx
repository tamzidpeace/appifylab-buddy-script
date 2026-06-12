import { Spinner } from '@/components/Spinner'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useInView } from '@/lib/useInView'
import { Composer } from '@/features/feed/Composer'
import { MobileNav, Navbar } from '@/features/feed/Navbar'
import { PostCard } from '@/features/feed/PostCard'
import { ExploreCard, EventsCard, SuggestedPeople, YouMightLike, YourFriends } from '@/features/feed/Sidebars'
import { Stories } from '@/features/feed/Stories'
import { useFeed } from '@/features/feed/hooks'

function FeedList() {
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useFeed()

  const sentinelRef = useInView(() => {
    if (!isFetchingNextPage) void fetchNextPage()
  }, hasNextPage)

  if (isPending) {
    return (
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="animate-pulse rounded-card bg-surface p-6 shadow-card motion-reduce:animate-none">
            <div className="flex gap-3">
              <div className="size-10 rounded-full bg-line-soft" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-3 w-1/4 rounded bg-line-soft" />
                <div className="h-2.5 w-1/6 rounded bg-line-soft" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-3 w-full rounded bg-line-soft" />
              <div className="h-3 w-2/3 rounded bg-line-soft" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-card bg-surface p-8 text-center shadow-card">
        <p className="text-sm text-ink-muted">Could not load the feed. Please refresh.</p>
      </div>
    )
  }

  const posts = data.pages.flatMap((p) => p.data)

  if (posts.length === 0) {
    return (
      <div className="rounded-card bg-surface p-8 text-center shadow-card">
        <p className="text-sm text-ink-muted">No posts yet — write the first one!</p>
      </div>
    )
  }

  return (
    <>
      <ul aria-label="Feed">
        {posts.map((post) => (
          <li key={post.id}>
            <PostCard post={post} />
          </li>
        ))}
      </ul>

      {/* IntersectionObserver sentinel — no scroll listeners (PLAN.md §8) */}
      <div ref={sentinelRef} aria-hidden />
      {isFetchingNextPage ? (
        <div className="flex justify-center py-4">
          <Spinner />
        </div>
      ) : null}
      {!hasNextPage ? (
        <p className="py-6 text-center text-xs text-ink-faint">You&apos;re all caught up.</p>
      ) : null}
    </>
  )
}

/**
 * Template 3-column shell (3/6/3). "All 3 sides are scrollable": the sidebars are sticky
 * below the fixed header and scroll independently inside their own viewport-height box;
 * the middle column scrolls with the page. Below lg the sidebars collapse, the header
 * shrinks to logo + search, and MobileNav pins the icon bar to the bottom.
 */
export default function FeedPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <ThemeToggle />
      <main className="mx-auto w-full max-w-[1320px] px-4 pb-20 pt-[76px] lg:pb-6 lg:pt-[104px]">
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="hidden min-w-0 lg:col-span-3 lg:block">
            <div className="scrollbar-none sticky top-[104px] max-h-[calc(100vh-128px)] space-y-4 overflow-y-auto">
              <ExploreCard />
              <SuggestedPeople />
              <EventsCard />
            </div>
          </aside>

          {/* min-w-0: stop wide content (post images) from blowing the auto grid track past the viewport */}
          <section className="min-w-0 lg:col-span-6">
            <Stories />
            <Composer />
            <FeedList />
          </section>

          <aside className="hidden min-w-0 lg:col-span-3 lg:block">
            <div className="scrollbar-none sticky top-[104px] max-h-[calc(100vh-128px)] space-y-4 overflow-y-auto">
              <YouMightLike />
              <YourFriends />
            </div>
          </aside>
        </div>
      </main>
      <MobileNav />
    </div>
  )
}
