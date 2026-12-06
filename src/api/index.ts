import { mockApi } from './mock'
import type { LunchApi } from './types'

// 之後接 Supabase 時，只要在這裡換成 supabaseApi。
export const api: LunchApi = mockApi
export * from './types'
