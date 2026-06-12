import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

/** Replaces the template's Bootstrap dropdown plugin with React state + click-outside. */
export function Dropdown({
  button,
  buttonLabel,
  children,
  panelClassName = 'w-48',
  triggerClassName = 'rounded-full p-2 hover:bg-line-soft focus-visible:outline-2 focus-visible:outline-primary',
}: {
  button: ReactNode
  buttonLabel: string
  children: ReactNode
  panelClassName?: string
  triggerClassName?: string
}) {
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
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={buttonLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={triggerClassName}
      >
        {button}
      </button>
      {open ? (
        <div
          className={`absolute right-0 z-20 mt-1 overflow-hidden rounded-card border border-line-soft bg-surface shadow-pop ${panelClassName}`}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}
