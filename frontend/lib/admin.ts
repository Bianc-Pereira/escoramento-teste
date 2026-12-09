import type { RequestDetails } from './requests';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export type AdminPage = {
  items: RequestDetails[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export class AdminAuthError extends Error {}

export async function adminRequest(path: string, key: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('x-admin-key', key);
  let response: Response;
  try {
    response = await fetch(`${API_URL.replace(/\/$/, '')}/api/admin${path}`, { ...init, headers });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.');
  }
  if (response.status === 401) throw new AdminAuthError('Chave administrativa inválida.');
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || 'Não foi possível concluir a operação.');
  }
  return response;
}

export function adminJson(method: 'PATCH', body: object): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
