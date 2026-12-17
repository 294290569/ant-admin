import { http } from '@/utils/http'
import type { DashboardOverview } from '@/types'

export function getDashboardOverviewApi(range: 7 | 30): Promise<DashboardOverview> {
  return http.get<DashboardOverview>('/dashboard/overview', { range })
}
