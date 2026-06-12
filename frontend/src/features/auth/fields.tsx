import type { InputHTMLAttributes } from 'react'
import { FieldError } from '../../components/FieldError'

/** Template field look: label above, 48px input, 6px radius, #E8E8E8 border. */
export function TextField({
  label,
  error,
  ...input
}: { label: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="mb-3.5">
      <label className="mb-2 block text-sm font-medium text-ink">
        {label}
        <input
          {...input}
          aria-invalid={!!error}
          className={`mt-2 block h-12 w-full rounded-card border bg-surface px-4 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 ${
            error ? 'border-red-400' : 'border-line'
          }`}
        />
      </label>
      <FieldError message={error} />
    </div>
  )
}
