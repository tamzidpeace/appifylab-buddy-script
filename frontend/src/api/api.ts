import type { ApiClient } from './client'
import { mockApi } from './mockApi'

/**
 * THE integration swap point (PLAN.md M3): replace mockApi with the Axios client.
 * Everything in the app imports `api` from here — nothing else changes at swap time.
 */
export const api: ApiClient = mockApi
