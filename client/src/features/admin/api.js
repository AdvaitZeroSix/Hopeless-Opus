import { api } from '../../lib/api.js'

export const adminGet = async (path, params, signal) => (await api.get(`/admin/${path}`, { params, signal })).data
export const adminWrite = async ({ method = 'post', path, body }) => (await (method === 'delete' ? api.delete(`/admin/${path}`, { data: body }) : api[method](`/admin/${path}`, body))).data
export const runtimeStatus = async () => (await api.get('/story/status')).data
export async function exportPlayers(params) {
  const { data } = await api.get('/admin/teams/export', { params, responseType: 'blob' })
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url; link.download = 'hopeless-opus-players.csv'; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
