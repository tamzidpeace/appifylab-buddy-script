import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { isApiError } from '../../api/client'
import type { Visibility } from '../../api/types'
import { Avatar } from '../../components/Avatar'
import { Dropdown } from '../../components/Dropdown'
import { FieldError } from '../../components/FieldError'
import { Spinner } from '../../components/Spinner'
import { useAuthedUser } from '../../lib/auth'
import { useCreatePost } from './hooks'
import {
  ArticleIcon,
  CalendarIcon,
  ChevronDownIcon,
  GlobeIcon,
  LockIcon,
  PhotoIcon,
  PlaneIcon,
  VideoIcon,
} from './icons'

/**
 * Template composer ("_feed_inner_text_area"): borderless "Write something …" row with a
 * pencil glyph, then an inset toolbar — Photo/Video/Event/Article left (labels hide on
 * small screens, icon-only like the mobile screenshot), blue plane "Post" button right.
 * Only Photo is functional; the Public/Private control is ours (required feature).
 */
export function Composer() {
  const user = useAuthedUser()
  const createPost = useCreatePost()
  const [body, setBody] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('public')
  const [image, setImage] = useState<File | null>(null)
  const [error, setError] = useState<string | undefined>()
  const fileRef = useRef<HTMLInputElement | null>(null)

  // Object URL for the preview; revoked on change/unmount (PLAN.md §8 — no base64 FileReader)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!image) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(image)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  const canPost = (body.trim().length > 0 || image !== null) && !createPost.isPending

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canPost) return
    setError(undefined)
    createPost.mutate(
      { body: body.trim(), image, visibility },
      {
        onSuccess: () => {
          setBody('')
          setImage(null)
          setVisibility('public')
          if (fileRef.current) fileRef.current.value = ''
        },
        onError: (err: unknown) => {
          setError(isApiError(err) ? err.message : 'Could not create the post. Try again.')
        },
      },
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mb-4 rounded-card bg-surface p-6 shadow-card"
      aria-label="Create a post"
    >
      {/* "Write something …" row — transparent textarea + audience selector (replaces the
          template's decorative pencil with the required public/private control). */}
      <div className="flex items-start gap-3">
        <Avatar user={user} />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write something ..."
          rows={2}
          className="min-h-14 w-full min-w-0 resize-none bg-transparent pt-2 text-[15px] text-ink outline-none placeholder:text-ink-faint"
        />
        <div className="mt-1 shrink-0">
          <Dropdown
            buttonLabel="Post visibility"
            panelClassName="w-52"
            triggerClassName="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
            button={
              <span className="flex items-center gap-1.5">
                {visibility === 'private' ? <LockIcon className="size-3.5" /> : <GlobeIcon className="size-3.5" />}
                <span className="capitalize">{visibility}</span>
                <ChevronDownIcon className="text-current" />
              </span>
            }
          >
            <div role="radiogroup" aria-label="Post visibility">
              {(
                [
                  { value: 'public', Icon: GlobeIcon, label: 'Public', hint: 'Anyone can see this post' },
                  { value: 'private', Icon: LockIcon, label: 'Private', hint: 'Only you can see this post' },
                ] as const
              ).map(({ value, Icon, label, hint }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={visibility === value}
                  onClick={() => setVisibility(value)}
                  className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-line-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                >
                  <span className={`mt-0.5 ${visibility === value ? 'text-primary' : 'text-icon'}`}>
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-sm font-medium ${visibility === value ? 'text-primary' : 'text-ink-strong'}`}>
                      {label}
                    </span>
                    <span className="block text-xs text-ink-faint">{hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </Dropdown>
        </div>
      </div>

      {previewUrl ? (
        <div className="relative mt-3 overflow-hidden rounded-card border border-line-soft">
          <img src={previewUrl} alt="Selected attachment preview" className="max-h-80 w-full object-cover" />
          <button
            type="button"
            aria-label="Remove image"
            onClick={() => {
              setImage(null)
              if (fileRef.current) fileRef.current.value = ''
            }}
            className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-white"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ) : null}

      <FieldError message={error} />

      {/* Inset toolbar — template "_feed_inner_timeline_reaction" strip */}
      <div className="mt-4 flex items-center justify-between gap-2 rounded-card bg-inset px-3 py-2.5">
        <div className="flex items-center gap-1 sm:gap-2">
          {/* The template has no file input — hidden input behind its Photo button (PLAN.md §8) */}
          <label className="flex cursor-pointer items-center gap-2 rounded-card px-2.5 py-2 text-sm text-ink-muted transition-colors hover:bg-line-soft focus-within:outline-2 focus-within:outline-primary sm:px-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
            <PhotoIcon className="text-icon" />
            <span className="hidden sm:inline">Photo</span>
          </label>
          {/* Video/Event/Article — decorative, the spec covers feed features only */}
          <span className="flex items-center gap-2 px-2.5 py-2 text-sm text-ink-muted sm:px-3">
            <VideoIcon className="text-icon" />
            <span className="hidden sm:inline">Video</span>
          </span>
          <span className="flex items-center gap-2 px-2.5 py-2 text-sm text-ink-muted sm:px-3">
            <CalendarIcon className="text-icon" />
            <span className="hidden sm:inline">Event</span>
          </span>
          <span className="hidden items-center gap-2 px-3 py-2 text-sm text-ink-muted md:flex">
            <ArticleIcon className="text-icon" />
            <span>Article</span>
          </span>
        </div>

        <button
          type="submit"
          disabled={!canPost}
          className="flex h-10 shrink-0 items-center gap-2 rounded-card bg-accent px-5 text-sm font-medium text-white transition hover:shadow-pop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 sm:px-7"
        >
          {createPost.isPending ? (
            <Spinner className="size-3.5 border-white/40 border-t-white" />
          ) : (
            <PlaneIcon className="size-4" />
          )}
          Post
        </button>
      </div>
    </form>
  )
}
