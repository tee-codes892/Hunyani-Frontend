import { get, post } from './client';
import { keysToSnake } from './transform';

export async function listQuizResults(params = {}) {
  const q = new URLSearchParams(params).toString();
  const path = q ? `/quiz-results?${q}` : '/quiz-results';
  const res = await get(path);
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function listMyQuizResults() {
  const res = await get('/quiz-results/mine');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function createQuizResult(body) {
  return post('/quiz-results', keysToSnake(body));
}
