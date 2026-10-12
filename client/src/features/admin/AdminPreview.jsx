import AdminDashboard from './AdminDashboard.jsx'
import { AuthContext } from '../../context/authContext.js'

const previewIdentity = {
  token: '',
  user: { role: 'admin', teamLeader: { name: 'Preview administrator' } },
  loading: false,
  error: null,
}

export default function AdminPreview() {
  return <AuthContext.Provider value={previewIdentity}><AdminDashboard /></AuthContext.Provider>
}
