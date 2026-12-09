'use client';

import { useState, type FormEvent } from 'react';
import { downloadAttachment, formatSize, lookupRequest, type Attachment, type RequestDetails } from '../lib/requests';
import Modal from './Modal';

const statusLabels = {
  PENDING: 'Pendente',
  UNDER_REVIEW: 'Em análise',
  APPROVED: 'Aprovada',
  CANCELLED: 'Cancelada',
};

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export default function LookupModal({ onClose }: { onClose: () => void }) {
  const [result, setResult] = useState<{ request: RequestDetails; token: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [downloadError, setDownloadError] = useState('');

  async function consult(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = String(form.get('code') || '').trim();
    const token = String(form.get('token') || '').trim();
    setLoading(true);
    setError('');
    setDownloadError('');
    setResult(null);
    try {
      const request = await lookupRequest(code, token);
      setResult({ request, token });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Não foi possível consultar a solicitação.');
    } finally {
      setLoading(false);
    }
  }

  async function download(attachment: Attachment) {
    if (!result) return;
    setDownloading(attachment.id);
    setDownloadError('');
    try {
      await downloadAttachment(result.request.code, result.token, attachment);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : 'Não foi possível baixar o anexo.');
    } finally {
      setDownloading(null);
    }
  }

  const request = result?.request;

  return (
    <Modal title="Consultar solicitação" onClose={onClose}>
      <form className="lookup-form" onSubmit={consult}>
        <label>Código<input name="code" placeholder="LOC-..." required /></label>
        <label>Token de Acesso<input name="token" type="password" autoComplete="off" required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button button-primary" type="submit" disabled={loading || !!downloading}>
          {loading ? 'Consultando...' : 'Consultar'}
        </button>
      </form>
      {request && (
        <section className="lookup-result" aria-label="Resultado da consulta">
          <div className="result-heading">
            <h3>{request.code}</h3>
            <span className={`badge badge-${request.status}`}>{statusLabels[request.status]}</span>
          </div>
          <div className="dates muted">
            <span>Criada em {dateFormat.format(new Date(request.createdAt))}</span>
            <span>Atualizada em {dateFormat.format(new Date(request.updatedAt))}</span>
          </div>
          <dl className="details">
            <div><dt>Nome</dt><dd>{request.name}</dd></div>
            <div><dt>E-mail</dt><dd>{request.email}</dd></div>
            <div><dt>Telefone</dt><dd>{request.phone}</dd></div>
            <div className="description"><dt>Descrição da necessidade</dt><dd>{request.description}</dd></div>
          </dl>
          <h3>Anexos</h3>
          {request.attachments.length === 0 ? <p className="muted">Nenhum anexo enviado.</p> : (
            <ul className="file-list">
              {request.attachments.map((attachment) => (
                <li key={attachment.id}>
                  <span className="file-info"><span>{attachment.fileName}</span><small>{formatSize(attachment.size)}</small></span>
                  <button className="button button-primary button-small" type="button" onClick={() => download(attachment)} disabled={!!downloading}>
                    {downloading === attachment.id ? 'Baixando...' : 'Baixar'}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {downloadError && <p className="error" role="alert">{downloadError}</p>}
        </section>
      )}
    </Modal>
  );
}
