import { useEffect } from 'react'
import { ShieldCheck } from 'lucide-react'
import useAuth from '../context/useAuth.jsx'

export default function ProtectedRoute({ children, role, allowPasswordChange = false }) {
  const { token, user, loading, error } = useAuth()
  const redirectHome = Boolean(token && !loading && !error && role === 'admin' && user?.role === 'user')
  const needsPasswordChange = user?.mustChangePassword && !allowPasswordChange && !redirectHome
  const needsLogin = !loading && (!token || error)
  useEffect(() => {
    if (redirectHome) window.location.replace('/')
    else if (needsPasswordChange) window.location.replace('/change-password')
    else if (needsLogin) window.location.replace('/login')
  }, [redirectHome, needsPasswordChange, needsLogin])
  if (loading || redirectHome || needsPasswordChange || needsLogin) return <main className="grid min-h-screen place-items-center bg-admin-bg text-admin-ink" role="status">Checking your account…</main>
  if (role && user?.role !== role) return (
    <main className="grid min-h-screen place-items-center bg-admin-bg p-6 text-admin-ink">
      <section className="w-full max-w-md rounded-2xl border border-admin-line bg-white p-10 text-center">
        <ShieldCheck className="mx-auto mb-5 text-admin-accent" size={40} />
        <h1 className="text-2xl font-semibold">Access restricted</h1>
        <p className="mt-3 text-sm leading-6 text-admin-muted">This dashboard is available to administrators.</p>
        <a href="/login" className="mt-7 inline-block rounded-lg bg-admin-sidebar px-6 py-3 text-sm font-medium text-white">Go to sign in</a>
        <a href="/" className="mt-4 block text-sm text-admin-muted">Back to the game</a>
      </section>
    </main>
  )
  return children
}
