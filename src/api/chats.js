import { get, patch, post } from './client';

export async function getInbox() {
  const res = await get('/chats/inbox');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function getChatMessages(chatId) {
  const res = await get(`/chats/${encodeURIComponent(chatId)}/messages`);
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function sendChatMessage(chatId, body) {
  return post(`/chats/${encodeURIComponent(chatId)}/messages`, body);
}

export async function patchMessage(id, body) {
  return patch(`/messages/${encodeURIComponent(id)}`, body);
}
