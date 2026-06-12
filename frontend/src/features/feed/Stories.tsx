/**
 * Stories strip — decorative, straight from the template (no story feature in the spec).
 * Desktop: rectangular cards (Your Story + people). Mobile: circular avatar row, scrollable.
 */

const PEOPLE = [
  { img: '/assets/images/card_ppl2.png', mobile: '/assets/images/mobile_story_img1.png', name: 'Ryan Roslansky' },
  { img: '/assets/images/card_ppl3.png', mobile: '/assets/images/mobile_story_img2.png', name: 'Ryan Roslansky' },
  { img: '/assets/images/card_ppl4.png', mobile: '/assets/images/mobile_story_img1.png', name: 'Ryan Roslansky' },
]

export function Stories() {
  return (
    <>
      {/* Desktop cards */}
      <div className="relative mb-4 hidden grid-cols-4 gap-3 md:grid">
        <div className="relative h-[190px] overflow-hidden rounded-card">
          <img src="/assets/images/card_ppl1.png" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex h-16 flex-col items-center justify-center gap-1 bg-[#112032]/90">
            <span className="absolute -top-4 flex size-8 items-center justify-center rounded-full border-2 border-white bg-accent text-white">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path stroke="currentColor" strokeLinecap="round" d="M6 2.5v7M2.5 6h7" />
              </svg>
            </span>
            <p className="mt-3 text-xs text-white">Your Story</p>
          </div>
        </div>
        {PEOPLE.map((p, i) => (
          <div key={i} className="relative h-[190px] overflow-hidden rounded-card">
            <img src={p.img} alt="" className="h-full w-full object-cover" />
            <span className="absolute right-2 top-2 size-8 overflow-hidden rounded-full border-2 border-white">
              <img src="/assets/images/mini_pic.png" alt="" className="h-full w-full object-cover" />
            </span>
            <p className="absolute bottom-2 left-3 text-xs font-medium text-white drop-shadow">{p.name}</p>
          </div>
        ))}
        <button
          type="button"
          aria-label="More stories"
          className="absolute -right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-accent text-white shadow-pop"
        >
          <svg width="9" height="8" viewBox="0 0 9 8" fill="none" aria-hidden>
            <path fill="#fff" d="M8 4l.366-.341.318.341-.318.341L8 4zm-7 .5a.5.5 0 010-1v1zM5.566.659l2.8 3-.732.682-2.8-3L5.566.66zm2.8 3.682l-2.8 3-.732-.682 2.8-3 .732.682zM8 4.5H1v-1h7v1z" />
          </svg>
        </button>
      </div>

      {/* Mobile circles — template `_card_story_img`: 60px, 3px border (blue active / #C5C5C5) */}
      <div className="mb-4 flex gap-4 overflow-x-auto pb-1 md:hidden">
        <div className="flex w-[66px] shrink-0 flex-col items-center gap-1.5">
          <span className="relative size-[66px] overflow-hidden rounded-full">
            <img src="/assets/images/mobile_story_img.png" alt="" className="h-full w-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-accent text-white">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                  <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" d="M6 2.5v7M2.5 6h7" />
                </svg>
              </span>
            </span>
          </span>
          <p className="whitespace-nowrap text-sm font-medium text-primary">Your Story</p>
        </div>
        {[...PEOPLE, ...PEOPLE].map((p, i) => (
          <div key={i} className="flex w-[66px] shrink-0 flex-col items-center gap-1.5">
            <span
              className={`size-[66px] overflow-hidden rounded-full border-[3px] ${
                i % 2 === 0 ? 'border-primary' : 'border-[#C5C5C5]'
              }`}
            >
              <img src={p.mobile} alt="" className="h-full w-full rounded-full object-cover" />
            </span>
            <p className="w-[66px] truncate text-center text-sm text-ink">{p.name.split(' ')[0]}…</p>
          </div>
        ))}
      </div>
    </>
  )
}
