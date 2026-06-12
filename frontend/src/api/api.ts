import type { ApiClient } from '@/api/client'
import { mockApi } from '@/api/mockApi'

/**
 * THE integration swap point (PLAN.md M3): replace mockApi with the Axios client.
 * Everything in the app imports `api` from here — nothing else changes at swap time.
 */
export const api: ApiClient = mockApi
