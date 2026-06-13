import { axiosApi } from '@/api/axiosApi'
import type { ApiClient } from '@/api/client'

// Swap point for the API implementation. Use axiosApi for the real backend, mockApi for offline UI work.
export const api: ApiClient = axiosApi
