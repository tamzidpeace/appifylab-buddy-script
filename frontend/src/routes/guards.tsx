import { Navigate, Outlet } from 'react-router-dom'
import { Spinner } from '../components/Spinner'
import { useAuth } from '../lib/auth'

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <Spinner className="size-8" />
    </div>
  )
}

/** /feed and friends: guests get bounced to /login. */
export function RequireAuth() {
  const { state } = useAuth()
  if (state.status === 'loading') return <FullScreenLoader />
  if (state.status === 'guest') return <Navigate to="/login" replace />
  return <Outlet />
}

/** /login and /register: already-authed users go straight to the feed. */
export function RequireGuest() {
  const { state } = useAuth()
  if (state.status === 'loading') return <FullScreenLoader />
  if (state.status === 'authed') return <Navigate to="/feed" replace />
  return <Outlet />
}
