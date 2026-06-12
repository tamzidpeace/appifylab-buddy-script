import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Avatar } from '../../components/Avatar'
import { Dropdown } from '../../components/Dropdown'
import { MoonGlyph, SunGlyph, useTheme } from '../../components/ThemeToggle'
import { useAuth, useAuthedUser } from '../../lib/auth'
import {
  Badge,
  BellIcon,
  ChatIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  GearIcon,
  HelpIcon,
  HomeIcon,
  LogoutIcon,
  MenuIcon,
  SearchIcon,
  UsersIcon,
} from './icons'

function useLogout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  return async function onLogout() {
    await logout()
    qc.clear()
    navigate('/login', { replace: true })
  }
}

/** Profile dropdown rows (template "_top_inner_dropdown" look): icon circle, label, chevron. */
function DropdownRow({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  onClick?: () => void
}) {
  const inner = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas text-accent">
        {icon}
      </span>
      <span className="flex-1 text-sm text-ink">{label}</span>
      <ChevronRightIcon className="text-ink-faint" />
    </>
  )
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-line-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        {inner}
      </button>
    )
  }
  // Decorative rows — the spec covers feed features only; these mirror the template.
  return <span className="flex w-full items-center gap-3 px-4 py-2.5">{inner}</span>
}

/**
 * Template header rebuild (feed.html "Desktop Menu"): fixed bar — logo, wide search pill,
 * icon nav (home active + underline, friends, bell "6", chat "2"), profile dropdown.
 * Below lg the header collapses to logo + search (mobile screenshot); MobileNav takes over.
 */
export function Navbar() {
  const user = useAuthedUser()
  const onLogout = useLogout()

  return (
    <header className="fixed inset-x-0 top-0 z-30 bg-surface shadow-card">
      <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-4 px-4 lg:h-20">
        {/* Logo */}
        <a href="/feed" className="shrink-0" aria-label="Buddy Script home">
          <img src="/assets/images/logo.svg" alt="Buddy Script" className="h-8" />
        </a>

        {/* Search (decorative) — pill on desktop; icon-only on mobile per the given design */}
        <form
          role="search"
          className="relative mx-auto hidden w-full min-w-0 max-w-[580px] lg:block"
          onSubmit={(e) => e.preventDefault()}
        >
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-icon" />
          <input
            type="search"
            placeholder="input search text"
            aria-label="Search"
            className="h-11 w-full rounded-full border border-transparent bg-canvas pl-11 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint hover:border-primary focus-visible:border-primary"
          />
        </form>
        <button
          type="button"
          aria-label="Search"
          className="ml-auto flex size-10 items-center justify-center rounded-full text-icon hover:bg-line-soft focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
        >
          <SearchIcon className="size-5" />
        </button>

        {/* Icon nav (decorative besides Home; template-exact glyphs + badges) */}
        <nav aria-label="Primary" className="hidden h-full items-center lg:flex">
          {/* Home — active, full-width template underline (#00ACFF) */}
          <span className="relative flex h-full items-center px-4 text-primary">
            <HomeIcon />
            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#00ACFF]" aria-hidden />
          </span>
          <span className="flex h-full items-center px-4 text-icon">
            <UsersIcon />
          </span>
          <span className="relative flex h-full items-center px-4 text-icon">
            <span className="relative">
              <BellIcon />
              <Badge count={6} />
            </span>
          </span>
          <span className="relative flex h-full items-center px-4 text-icon">
            <span className="relative">
              <ChatIcon />
              <Badge count={2} />
            </span>
          </span>
        </nav>

        {/* Profile + dropdown */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <Avatar user={user} size="sm" />
          <Dropdown
            buttonLabel="Account menu"
            panelClassName="w-64"
            button={
              <span className="flex items-center gap-2">
                <span className="whitespace-nowrap text-base text-ink-strong">
                  {user.first_name} {user.last_name}
                </span>
                <ChevronDownIcon className="text-ink-strong" />
              </span>
            }
          >
            <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3.5">
              <Avatar user={user} size="md" />
              <div>
                <h4 className="text-sm font-semibold text-ink-strong">
                  {user.first_name} {user.last_name}
                </h4>
                <span className="text-xs text-primary">View Profile</span>
              </div>
            </div>
            <DropdownRow icon={<GearIcon className="size-[18px]" />} label="Settings" />
            <DropdownRow icon={<HelpIcon className="size-[18px]" />} label="Help & Support" />
            <DropdownRow
              icon={<LogoutIcon className="size-[18px]" />}
              label="Log Out"
              onClick={() => void onLogout()}
            />
          </Dropdown>
        </div>
      </div>
    </header>
  )
}

/**
 * Mobile fixed bottom nav (mobile screenshots): home active, friends, bell "6", chat "2",
 * hamburger. The hamburger opens a small sheet with the profile row + Log Out so signing
 * out stays reachable on phones.
 */
export function MobileNav() {
  const user = useAuthedUser()
  const onLogout = useLogout()
  const { dark, toggle } = useTheme()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="fixed inset-x-0 bottom-0 z-30 lg:hidden">
      {open ? (
        <div className="absolute bottom-full right-3 mb-2 w-60 overflow-hidden rounded-card border border-line-soft bg-surface shadow-pop">
          <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3">
            <Avatar user={user} size="md" />
            <div>
              <h4 className="text-sm font-semibold text-ink-strong">
                {user.first_name} {user.last_name}
              </h4>
              <span className="text-xs text-primary">View Profile</span>
            </div>
          </div>
          {/* Theme switch — the template moves its "Switching Btn" into the mobile menu */}
          <button
            type="button"
            onClick={toggle}
            aria-pressed={dark}
            className="flex w-full items-center gap-3 border-b border-line-soft px-4 py-3 text-left text-sm text-ink hover:bg-line-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          >
            {dark ? <SunGlyph className="size-4 text-accent" /> : <MoonGlyph className="size-4 text-accent" />}
            <span className="flex-1">Dark Mode</span>
            <span
              className={`relative h-5 w-9 rounded-full transition-colors ${dark ? 'bg-primary' : 'bg-line'}`}
              aria-hidden
            >
              <span
                className={`absolute top-0.5 size-4 rounded-full bg-white shadow-card transition-all ${
                  dark ? 'left-[18px]' : 'left-0.5'
                }`}
              />
            </span>
          </button>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-ink hover:bg-line-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          >
            <LogoutIcon className="text-accent" />
            Log Out
          </button>
        </div>
      ) : null}

      <nav
        aria-label="Primary"
        className="flex h-14 items-center justify-around border-t border-line-soft bg-surface px-2"
      >
        <span className="relative flex h-full items-center px-3 text-primary">
          <HomeIcon />
          <span className="absolute inset-x-1 top-0 h-[3px] rounded-b bg-primary" aria-hidden />
        </span>
        <span className="flex h-full items-center px-3 text-icon">
          <UsersIcon />
        </span>
        <span className="flex h-full items-center px-3 text-icon">
          <span className="relative">
            <BellIcon />
            <Badge count={6} />
          </span>
        </span>
        <span className="flex h-full items-center px-3 text-icon">
          <span className="relative">
            <ChatIcon />
            <Badge count={2} />
          </span>
        </span>
        <button
          type="button"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex h-full items-center px-3 text-icon focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          <MenuIcon />
        </button>
      </nav>
    </div>
  )
}
