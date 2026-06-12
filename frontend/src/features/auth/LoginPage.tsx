import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isApiError } from '@/api/client'
import { Spinner } from '@/components/Spinner'
import { useAuth } from '@/lib/auth'
import { AuthCardHeader, AuthLayout, GoogleButton, OrDivider } from '@/features/auth/AuthLayout'
import { TextField } from '@/features/auth/fields'
import { LoginSchema } from '@/features/auth/schemas'

type Errors = Partial<Record<'email' | 'password', string>>

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = LoginSchema.safeParse({ email, password })
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (key === 'email' || key === 'password') next[key] ??= issue.message
      }
      setErrors(next)
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      await login(parsed.data)
      navigate('/feed', { replace: true })
    } catch (err: unknown) {
      if (isApiError(err)) {
        setErrors({ email: err.errors?.email?.[0] ?? err.message })
      } else {
        setErrors({ email: 'Something went wrong. Please try again.' })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout illustration="/assets/images/login.png">
      <AuthCardHeader subtitle="Welcome back" title="Login to your account" />
      <GoogleButton label="Or sign-in with google" />
      <OrDivider />

      <form onSubmit={onSubmit} noValidate>
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <div className="mt-1 flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" defaultChecked className="size-4 accent-primary" />
            Remember me
          </label>
          <span className="cursor-pointer text-sm font-medium text-primary hover:underline">
            Forgot password?
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-10 flex h-12 w-full items-center justify-center gap-2 rounded-card bg-primary text-base font-medium text-white transition hover:shadow-pop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {submitting ? <Spinner className="size-4 border-white/40 border-t-white" /> : null}
          Login now
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-muted">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
        >
          Create New Account
        </Link>
      </p>
    </AuthLayout>
  )
}
