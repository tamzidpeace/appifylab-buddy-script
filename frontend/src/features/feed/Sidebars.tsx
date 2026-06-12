import type { ReactNode } from 'react'
import {
  BookmarkIcon,
  FindFriendsIcon,
  GamingIcon,
  GroupIcon,
  InsightsIcon,
  LearningIcon,
  SavePostIcon,
  SearchIcon,
  SettingsIcon,
} from '@/features/feed/icons'

/**
 * Left/right sidebars, rebuilt 1:1 from the template (feed.html lines 655-825 and
 * 1560-1750). Everything here is decorative shell — the spec's features live in the
 * middle column — so links/buttons are non-interactive placeholders.
 */

function SideCard({
  title,
  action,
  divider = false,
  children,
}: {
  title: string
  action?: string
  divider?: boolean
  children: ReactNode
}) {
  return (
    <section className="rounded-card bg-surface p-6 shadow-card">
      <div className="flex items-center justify-between">
        <h4 className="text-base font-semibold text-ink-strong">{title}</h4>
        {action ? <span className="cursor-pointer text-sm text-accent">{action}</span> : null}
      </div>
      {divider ? <hr className="mt-4 border-line-soft" /> : null}
      {children}
    </section>
  )
}

const EXPLORE = [
  { label: 'Learning', icon: LearningIcon, isNew: true },
  { label: 'Insights', icon: InsightsIcon, isNew: false },
  { label: 'Find friends', icon: FindFriendsIcon, isNew: false },
  { label: 'Bookmarks', icon: BookmarkIcon, isNew: false },
  { label: 'Group', icon: GroupIcon, isNew: false },
  { label: 'Gaming', icon: GamingIcon, isNew: true },
  { label: 'Settings', icon: SettingsIcon, isNew: false },
  { label: 'Save post', icon: SavePostIcon, isNew: false },
]

export function ExploreCard() {
  return (
    <SideCard title="Explore">
      <ul className="mt-4">
        {EXPLORE.map(({ label, icon: Icon, isNew }) => (
          <li key={label} className="flex items-center justify-between py-2.5">
            <span className="flex cursor-pointer items-center gap-4 text-[15px] text-ink">
              {/* Fixed-width box centres the template glyphs (varying viewBoxes) so labels align */}
              <span className="flex w-6 shrink-0 justify-center text-icon">
                <Icon />
              </span>
              {label}
            </span>
            {isNew ? (
              <span className="rounded bg-success px-2 py-0.5 text-xs font-medium text-white">
                New
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </SideCard>
  )
}

const SUGGESTED = [
  { img: '/assets/images/people1.png', name: 'Steve Jobs', role: 'CEO of Apple' },
  { img: '/assets/images/people2.png', name: 'Ryan Roslansky', role: 'CEO of Linkedin' },
  { img: '/assets/images/people3.png', name: 'Dylan Field', role: 'CEO of Figma' },
]

export function SuggestedPeople() {
  return (
    <SideCard title="Suggested People" action="See All">
      <div className="mt-4">
        {SUGGESTED.map((p) => (
          <div key={p.name} className="flex items-center justify-between gap-2 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <img src={p.img} alt="" loading="lazy" decoding="async" className="size-12 shrink-0 rounded-full object-cover" />
              <div className="min-w-0">
                <h4 className="truncate text-[15px] font-medium text-ink-strong">{p.name}</h4>
                <p className="truncate text-xs text-ink-muted">{p.role}</p>
              </div>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-card border border-primary px-3.5 py-1.5 text-sm text-primary transition-colors hover:bg-primary hover:text-white dark:text-ink-strong dark:hover:bg-primary"
            >
              Connect
            </button>
          </div>
        ))}
      </div>
    </SideCard>
  )
}

function EventCard() {
  return (
    <div className="mt-4 overflow-hidden rounded-card border border-line-soft">
      <img src="/assets/images/feed_event1.png" alt="" loading="lazy" decoding="async" className="h-32 w-full object-cover" />
      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className="text-center leading-tight">
            <p className="text-xl font-semibold text-primary">10</p>
            <p className="text-xs text-ink-muted">Jul</p>
          </div>
          <h4 className="text-sm font-medium text-ink-strong">No more terrorism no more cry</h4>
        </div>
        <hr className="my-3 border-line-soft" />
        <div className="flex items-center justify-between">
          <p className="text-xs text-ink-muted">17 People Going</p>
          <button
            type="button"
            className="rounded-card border border-primary px-3.5 py-1 text-sm text-primary transition-colors hover:bg-primary hover:text-white"
          >
            Going
          </button>
        </div>
      </div>
    </div>
  )
}

export function EventsCard() {
  return (
    <SideCard title="Events" action="See all">
      <EventCard />
      <EventCard />
    </SideCard>
  )
}

export function YouMightLike() {
  return (
    <SideCard title="You Might Like" action="See All" divider>
      <div className="mt-4 flex items-center gap-3">
        <img src="/assets/images/Avatar.png" alt="" loading="lazy" decoding="async" className="size-12 shrink-0 rounded-full object-cover" />
        <div className="min-w-0">
          <h4 className="truncate text-[15px] font-medium text-ink-strong">Radovan SkillArena</h4>
          <p className="truncate text-xs text-ink-muted">Founder &amp; CEO at Trophy</p>
        </div>
      </div>
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          className="flex-1 rounded-card border border-line py-2 text-sm text-ink-muted transition-colors hover:border-primary hover:text-primary dark:border-primary dark:text-ink-strong"
        >
          Ignore
        </button>
        <button
          type="button"
          className="flex-1 rounded-card bg-accent py-2 text-sm font-medium text-white transition hover:shadow-pop"
        >
          Follow
        </button>
      </div>
    </SideCard>
  )
}

const FRIENDS = [
  { img: '/assets/images/people1.png', name: 'Steve Jobs', role: 'CEO of Apple', online: false },
  { img: '/assets/images/people2.png', name: 'Ryan Roslansky', role: 'CEO of Linkedin', online: true },
  { img: '/assets/images/people3.png', name: 'Dylan Field', role: 'CEO of Figma', online: true },
  { img: '/assets/images/people1.png', name: 'Steve Jobs', role: 'CEO of Apple', online: false },
  { img: '/assets/images/people2.png', name: 'Ryan Roslansky', role: 'CEO of Linkedin', online: true },
  { img: '/assets/images/people3.png', name: 'Dylan Field', role: 'CEO of Figma', online: true },
]

export function YourFriends() {
  return (
    <SideCard title="Your Friends" action="See All">
      <form className="relative mt-4" onSubmit={(e) => e.preventDefault()}>
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-icon" />
        <input
          type="search"
          placeholder="input search text"
          aria-label="Search friends"
          className="h-10 w-full rounded-full border border-transparent bg-canvas pl-11 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint hover:border-primary focus-visible:border-primary"
        />
      </form>
      <div className="mt-2">
        {FRIENDS.map((f, i) => (
          <div key={i} className="flex items-center justify-between gap-2 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <img src={f.img} alt="" loading="lazy" decoding="async" className="size-11 shrink-0 rounded-full object-cover" />
              <div className="min-w-0">
                <h4 className="truncate text-[15px] font-medium text-ink-strong">{f.name}</h4>
                <p className="truncate text-xs text-ink-muted">{f.role}</p>
              </div>
            </div>
            {f.online ? (
              <span className="size-3 shrink-0 rounded-full border-2 border-surface bg-success" aria-label="Online" />
            ) : (
              <span className="shrink-0 text-xs text-ink-faint">5 minute ago</span>
            )}
          </div>
        ))}
      </div>
    </SideCard>
  )
}
