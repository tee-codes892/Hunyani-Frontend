import { del, get, postForm } from './client';

export async function listDocuments(category) {
  const path =
    category && category !== 'All'
      ? `/documents?category=${encodeURIComponent(category)}`
      : '/documents';
  const res = await get(path);
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function uploadDocument(file, category, name) {
  const form = new FormData();
  form.append('file', file);
  form.append('category', category);
  if (name) form.append('name', name);
  return postForm('/documents', form);
}

export async function deleteDocumentApi(id) {
  return del(`/documents/${encodeURIComponent(id)}`);
}
