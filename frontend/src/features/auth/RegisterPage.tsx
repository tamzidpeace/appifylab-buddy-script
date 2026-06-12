import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isApiError } from '@/api/client'
import { Spinner } from '@/components/Spinner'
import { useAuth } from '@/lib/auth'
import { AuthCardHeader, AuthLayout, GoogleButton, OrDivider } from '@/features/auth/AuthLayout'
import { TextField } from '@/features/auth/fields'
import { RegisterSchema } from '@/features/auth/schemas'

const FIELDS = ['first_name', 'last_name', 'email', 'password', 'password_confirmation'] as const
type Field = (typeof FIELDS)[number]
type Errors = Partial<Record<Field, string>>

function isField(v: unknown): v is Field {
  return typeof v === 'string' && (FIELDS as readonly string[]).includes(v)
}

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState<Record<Field, string>>({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    password_confirmation: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [agreed, setAgreed] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const set = (field: Field) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [field]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = RegisterSchema.safeParse(values)
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (isField(key)) next[key] ??= issue.message
      }
      setErrors(next)
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      await register(parsed.data)
      navigate('/feed', { replace: true })
    } catch (err: unknown) {
      if (isApiError(err) && err.errors) {
        const next: Errors = {}
        for (const [key, msgs] of Object.entries(err.errors)) {
          if (isField(key)) next[key] = msgs[0]
        }
        setErrors(Object.keys(next).length > 0 ? next : { email: err.message })
      } else {
        setErrors({ email: 'Something went wrong. Please try again.' })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout illustration="/assets/images/registration.png">
      <AuthCardHeader subtitle="Get Started Now" title="Registration" />
      <GoogleButton label="Register with google" />
      <OrDivider />

      <form onSubmit={onSubmit} noValidate>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <TextField
              label="First name"
              autoComplete="given-name"
              value={values.first_name}
              onChange={set('first_name')}
              error={errors.first_name}
            />
            <TextField
              label="Last name"
              autoComplete="family-name"
              value={values.last_name}
              onChange={set('last_name')}
              error={errors.last_name}
            />
          </div>
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={set('email')}
            error={errors.email}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={set('password')}
            error={errors.password}
          />
          <TextField
            label="Repeat Password"
            type="password"
            autoComplete="new-password"
            value={values.password_confirmation}
            onChange={set('password_confirmation')}
            error={errors.password_confirmation}
          />

          <label className="mt-1 flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="size-4 accent-primary"
            />
            I agree to terms &amp; conditions
          </label>

          <button
            type="submit"
            disabled={submitting || !agreed}
            className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-card bg-primary text-base font-medium text-white transition hover:shadow-pop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
          >
            {submitting ? <Spinner className="size-4 border-white/40 border-t-white" /> : null}
            Create Account
          </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-muted">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
        >
          Login
        </Link>
      </p>
    </AuthLayout>
  )
}
