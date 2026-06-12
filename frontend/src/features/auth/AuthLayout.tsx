import type { ReactNode } from 'react'

/**
 * Tailwind rebuild of the template's auth page frame: decorative corner shapes,
 * big illustration on the left (hidden below lg, as the original responsive.css does),
 * form column on the right.
 */
export function AuthLayout({
  illustration,
  children,
}: {
  illustration: string
  children: ReactNode
}) {
  return (
    <section className="relative min-h-screen overflow-hidden bg-canvas">
      <img src="/assets/images/shape1.svg" alt="" className="pointer-events-none absolute left-0 top-0" />
      <img src="/assets/images/shape2.svg" alt="" className="pointer-events-none absolute right-0 top-0" />
      <img src="/assets/images/shape3.svg" alt="" className="pointer-events-none absolute bottom-0 left-1/3" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl items-center px-6 py-10">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12">
          <div className="hidden lg:col-span-8 lg:block">
            <img src={illustration} alt="" className="mx-auto w-full max-w-2xl" />
          </div>
          <div className="lg:col-span-4">{children}</div>
        </div>
      </div>
    </section>
  )
}
