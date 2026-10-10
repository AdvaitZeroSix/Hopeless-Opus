import { api } from '../../lib/api.js'
import { adminPreviewEnabled } from './previewMode.js'

export async function adminGet(path, params, signal) {
  if (import.meta.env.DEV && adminPreviewEnabled) return (await import('./previewData.js')).readPreview(path, params, signal)
  return (await api.get(`/admin/${path}`, { params, signal })).data
}
export async function adminWrite({ method = 'post', path, body }) {
  if (import.meta.env.DEV && adminPreviewEnabled) return (await import('./previewData.js')).writePreview({ method, path, body })
  return (await (method === 'delete' ? api.delete(`/admin/${path}`, { data: body }) : api[method](`/admin/${path}`, body))).data
}
export const runtimeStatus = async () => (await api.get('/story/status')).data
export async function exportPlayers(params) {
  const data = import.meta.env.DEV && adminPreviewEnabled
    ? (await import('./previewData.js')).previewCsv(params)
    : (await api.get('/admin/teams/export', { params, responseType: 'blob' })).data
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url; link.download = 'hopeless-opus-players.csv'; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
