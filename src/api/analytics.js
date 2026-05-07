import { get } from './client';

export async function getAnalyticsSummary() {
  return get('/analytics/summary');
}
