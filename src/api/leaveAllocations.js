import { post } from './client';
import { keysToSnake } from './transform';

export async function bulkAllocate(body) {
  return post('/leave-allocations/bulk', keysToSnake(body));
}

export async function individualAllocate(body) {
  return post('/leave-allocations/individual', keysToSnake(body));
}
