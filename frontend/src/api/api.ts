import { axiosApi } from '@/api/axiosApi'
import type { ApiClient } from '@/api/client'

/**
 * THE integration swap point (PLAN.md M3): the app talks to the real Laravel API through the
 * Axios client. mockApi still implements ApiClient for offline UI work, so swapping back is a
 * one-line change here — nothing else in the app moves.
 */
export const api: ApiClient = axiosApi
