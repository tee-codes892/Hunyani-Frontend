import { del, get, patch, post } from './client';
import { keysToSnake } from './transform';

export async function listQuizzes(params = {}) {
  const q = new URLSearchParams(params).toString();
  const path = q ? `/quizzes?${q}` : '/quizzes';
  const res = await get(path);
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function getQuiz(id) {
  return get(`/quizzes/${encodeURIComponent(id)}`);
}

export async function createQuiz(body) {
  return post('/quizzes', keysToSnake(body));
}

export async function updateQuiz(id, body) {
  return patch(`/quizzes/${encodeURIComponent(id)}`, keysToSnake(body));
}

export async function deleteQuiz(id) {
  return del(`/quizzes/${encodeURIComponent(id)}`);
}
