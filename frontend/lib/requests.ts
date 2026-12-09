const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export type Attachment = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
};

export type RequestStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'CANCELLED';

export type CreatedRequest = {
  code: string;
  accessToken: string;
  status: RequestStatus;
  createdAt: string;
  attachments: Attachment[];
};

export type RequestDetails = Omit<CreatedRequest, 'accessToken'> & {
  name: string;
  email: string;
  phone: string;
  description: string;
  updatedAt: string;
};

async function request(path: string, init: RequestInit) {
  let response: Response;
  try {
    response = await fetch(`${API_URL.replace(/\/$/, '')}/api/requests${path}`, init);
  } catch {
    throw new Error('Não foi possível conectar ao portal. Tente novamente.');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || 'Não foi possível concluir a operação.');
  }

  return response;
}

export async function createRequest(form: FormData): Promise<CreatedRequest> {
  const response = await request('', { method: 'POST', body: form });
  return response.json();
}

export async function lookupRequest(code: string, accessToken: string): Promise<RequestDetails> {
  const response = await request('/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, accessToken }),
  });
  return response.json();
}

export async function downloadAttachment(code: string, accessToken: string, attachment: Attachment) {
  const response = await request(`/${encodeURIComponent(code)}/attachments/${encodeURIComponent(attachment.id)}`, {
    headers: { 'x-access-token': accessToken },
  });
  await saveDownload(response, attachment.fileName);
}

export async function saveDownload(response: Response, fileName: string) {
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatSize(bytes: number) {
  const size = bytes >= 1024 ** 2 ? bytes / 1024 ** 2 : bytes / 1024;
  const unit = bytes >= 1024 ** 2 ? 'MB' : 'KB';
  return `${size.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unit}`;
}

export const statusLabels: Record<RequestStatus, string> = {
  PENDING: 'Pendente',
  UNDER_REVIEW: 'Em análise',
  APPROVED: 'Aprovada',
  CANCELLED: 'Cancelada',
};
