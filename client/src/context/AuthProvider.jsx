import { useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getMe } from '../lib/api.js'
import { AuthContext } from './authContext.js'
import { adminPreviewEnabled } from '../features/admin/previewMode.js'

const subscribe = (callback) => {
  window.addEventListener('storage', callback)
  window.addEventListener('auth-change', callback)
  return () => { window.removeEventListener('storage', callback); window.removeEventListener('auth-change', callback) }
}
const snapshot = () => localStorage.getItem('token') || ''

export default function AuthProvider({ children }) {
  const token = useSyncExternalStore(subscribe, snapshot)
  const isPreviewPage = adminPreviewEnabled && window.location.pathname.toLowerCase() === '/admin'
  const identity = useQuery({ queryKey: ['identity', token], queryFn: getMe, enabled: Boolean(token) && !isPreviewPage, refetchInterval: 60000 })
  return <AuthContext.Provider value={{ token, user: identity.data?.user, loading: Boolean(token) && identity.isPending, error: identity.error }}>{children}</AuthContext.Provider>
}
