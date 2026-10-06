import ProtectedRoute from '../routes/ProtectedRoute.jsx'
import AdminDashboard from '../features/admin/AdminDashboard.jsx'
export default function AdminPage() { return <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute> }
