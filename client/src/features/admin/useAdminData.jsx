import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminGet } from './api.js'
import { adminPreviewEnabled } from './previewMode.js'

export function useAdminData(path, params = {}, options = {}) {
  return useQuery({ queryKey: ['admin', adminPreviewEnabled ? 'preview' : 'api', path, params], queryFn: ({ signal }) => adminGet(path, params, signal), ...options })
}
export function useDebounced(value) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => { const timer = setTimeout(() => setDebounced(value), 350); return () => clearTimeout(timer) }, [value])
  return debounced
}
