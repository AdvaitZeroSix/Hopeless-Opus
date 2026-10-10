import { lazy, Suspense } from 'react'
import ProtectedRoute from '../routes/ProtectedRoute.jsx'
import AdminDashboard from '../features/admin/AdminDashboard.jsx'
import { adminPreviewEnabled } from '../features/admin/previewMode.js'

const AdminPreview = import.meta.env.DEV && adminPreviewEnabled ? lazy(() => import('../features/admin/AdminPreview.jsx')) : null

export default function AdminPage() {
  if (adminPreviewEnabled) return <Suspense fallback={<p role="status">Loading testing preview…</p>}><AdminPreview /></Suspense>
  return <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>
}
