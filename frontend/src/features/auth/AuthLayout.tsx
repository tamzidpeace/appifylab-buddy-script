import type { ReactNode } from 'react'

/**
 * Tailwind rebuild of the template's auth frame (login.html / registration.html):
 * decorative corner shapes, big illustration, and a white content card. On lg+ the
 * illustration sits left (8/12) and the card right (4/12); below lg they stack with the
 * illustration on top — exactly the template's col-md-12 behaviour.
 */
export function AuthLayout({
  illustration,
  children,
}: {
  illustration: string
  children: ReactNode
}) {
  return (
    <section className="relative min-h-screen overflow-hidden bg-canvas py-10 lg:py-20">
      <img src="/assets/images/shape1.svg" alt="" aria-hidden className="pointer-events-none absolute left-0 top-0" />
      <img src="/assets/images/shape2.svg" alt="" aria-hidden className="pointer-events-none absolute right-5 top-0" />
      <img src="/assets/images/shape3.svg" alt="" aria-hidden className="pointer-events-none absolute bottom-0 right-0 hidden xl:block" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-7xl items-center px-4 lg:px-6">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7 xl:col-span-8">
            <img src={illustration} alt="" className="mx-auto w-full max-w-[560px]" />
          </div>
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="rounded-card bg-surface p-6 shadow-card sm:p-10 lg:p-12">{children}</div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Centered logo + subtitle + title — the template card header. */
export function AuthCardHeader({ subtitle, title }: { subtitle: string; title: string }) {
  return (
    <div className="mb-10">
      <img src="/assets/images/logo.svg" alt="Buddy Script" className="mx-auto mb-7 h-9" />
      <p className="text-center text-sm text-ink">{subtitle}</p>
      <h1 className="mt-2 text-center text-[28px] font-semibold leading-tight text-ink-strong">{title}</h1>
    </div>
  )
}

/** Decorative Google button (OAuth is outside the spec; kept for design fidelity). */
export function GoogleButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="flex w-full items-center justify-center gap-2 rounded-card border border-line bg-surface px-6 py-3 text-base font-medium text-ink-strong transition-colors hover:bg-line-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <img src="/assets/images/google.svg" alt="" className="size-5" />
      {label}
    </button>
  )
}

/** "Or" divider with flanking rules (template `_social_login_content_bottom_txt`). */
export function OrDivider() {
  return (
    <div className="my-8 flex items-center gap-4">
      <span className="h-px flex-1 bg-line" />
      <span className="text-sm text-ink-faint">Or</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}
