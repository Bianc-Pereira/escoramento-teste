'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { adminJson, adminRequest, AdminAuthError } from '../lib/admin';
import { formatSize, statusLabels, saveDownload, type Attachment, type RequestDetails, type RequestStatus } from '../lib/requests';
import Modal from './Modal';

const transitions: Record<RequestStatus, { status: RequestStatus; label: string }[]> = {
  PENDING: [{ status: 'UNDER_REVIEW', label: 'Iniciar Análise' }, { status: 'CANCELLED', label: 'Cancelar' }],
  UNDER_REVIEW: [{ status: 'APPROVED', label: 'Aprovar' }, { status: 'CANCELLED', label: 'Cancelar' }],
  APPROVED: [],
  CANCELLED: [],
};

export default function ManageRequestModal({ code, adminKey, onClose, onChange, onUnauthorized }: {
  code: string;
  adminKey: string;
  onClose: () => void;
  onChange: () => void;
  onUnauthorized: () => void;
}) {
  const path = `/requests/${encodeURIComponent(code)}`;
  const [request, setRequest] = useState<RequestDetails>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState({ name: '', email: '', phone: '', description: '' });

  useEffect(() => {
    const controller = new AbortController();
    adminRequest(path, adminKey, { signal: controller.signal })
      .then((response) => response.json())
      .then((details: RequestDetails) => {
        if (controller.signal.aborted) return;
        setRequest(details);
        setDraft({ name: details.name, email: details.email, phone: details.phone, description: details.description });
      })
      .catch((error: Error) => {
        if (controller.signal.aborted) return;
        if (error instanceof AdminAuthError) onUnauthorized();
        else setError(error.message);
      });
    return () => controller.abort();
  }, [path, adminKey, onUnauthorized]);

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (error) {
      if (error instanceof AdminAuthError) onUnauthorized();
      else setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function mutate(suffix: string, init: RequestInit) {
    void perform(async () => {
      await adminRequest(path + suffix, adminKey, init);
      onChange();
      const response = await adminRequest(path, adminKey);
      setRequest(await response.json());
      setNotice('Solicitação atualizada.');
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutate('', adminJson('PATCH', draft));
  }

  function upload(event: ChangeEvent<HTMLInputElement>, attachment?: Attachment) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    const body = new FormData();
    body.append('attachments', file);
    mutate(attachment ? `/attachments/${encodeURIComponent(attachment.id)}` : '/attachments', {
      method: attachment ? 'PUT' : 'POST',
      body,
    });
  }

  return (
    <Modal title={`Gerenciar ${code}`} onClose={busy ? undefined : onClose} wide>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="muted" role="status">{notice}</p>}
      {!request && !error && <p role="status">Carregando solicitação…</p>}
      {request && <>
        <form onSubmit={save} className="admin-section">
          <h3>Dados Cadastrais e Descrição</h3>
          <fieldset className="form-fields form-grid" disabled={busy}>
            <label>Nome<input name="name" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label>E-mail<input name="email" type="email" required value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label>
            <label>Telefone<input name="phone" type="tel" required value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></label>
            <label className="wide">Descrição<textarea name="description" required rows={3} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></label>
          </fieldset>
          <div className="form-actions"><button className="button button-primary" disabled={busy}>Salvar Alterações</button></div>
        </form>
        <section className="admin-section">
          <div className="result-heading">
            <h3>Fluxo de Status</h3>
            <span className={`badge badge-${request.status}`}>{statusLabels[request.status]}</span>
          </div>
          {transitions[request.status].length > 0 ? (
            <div className="admin-actions">
              {transitions[request.status].map(({ status, label }) => (
                <button key={status} type="button" disabled={busy} className={`button ${status === 'CANCELLED' ? 'button-outline' : 'button-primary'}`}
                  onClick={() => mutate('/status', adminJson('PATCH', { status }))}>{label}</button>
              ))}
            </div>
          ) : <p className="muted">A solicitação está em um estado final.</p>}
        </section>
        <section className="admin-section">
          <h3>Documentos Anexados</h3>
          {request.attachments.length === 0 && <p className="muted">Nenhum anexo enviado.</p>}
          <ul className="file-list">
            {request.attachments.map((attachment) => {
              const suffix = `/attachments/${encodeURIComponent(attachment.id)}`;
              return (
                <li key={attachment.id}>
                  <span className="file-info">{attachment.fileName}<small>{formatSize(attachment.size)}</small></span>
                  <div className="admin-actions">
                    <button type="button" className="button button-outline button-small" disabled={busy}
                      onClick={() => void perform(async () => {
                        await saveDownload(await adminRequest(path + suffix, adminKey), attachment.fileName);
                      })}>Baixar</button>
                    <label className="button button-outline button-small file-picker">
                      Substituir<input type="file" accept=".pdf,.png,.jpg,.jpeg" disabled={busy}
                        aria-label={`Substituir ${attachment.fileName}`} onChange={(e) => upload(e, attachment)} />
                    </label>
                    <button type="button" className="button button-outline button-small" disabled={busy}
                      onClick={() => {
                        if (window.confirm(`Remover o arquivo "${attachment.fileName}"?`)) mutate(suffix, { method: 'DELETE' });
                      }}>Remover</button>
                  </div>
                </li>
              );
            })}
          </ul>
          {request.attachments.length < 5 && (
            <div className="upload-box">
              <p className="muted">PDF, PNG ou JPEG de até 10 MB.</p>
              <label className="button button-outline file-picker">
                Adicionar arquivo<input type="file" accept=".pdf,.png,.jpg,.jpeg" aria-label="Adicionar arquivo" disabled={busy} onChange={(e) => upload(e)} />
              </label>
            </div>
          )}
        </section>
      </>}
    </Modal>
  );
}
