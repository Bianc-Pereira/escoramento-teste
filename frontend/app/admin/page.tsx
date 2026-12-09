'use client';

import { useCallback, useEffect, useState } from 'react';
import AdminAuthModal from '../../components/AdminAuthModal';
import Header from '../../components/Header';
import ManageRequestModal from '../../components/ManageRequestModal';
import { adminRequest, AdminAuthError, type AdminPage } from '../../lib/admin';
import { statusLabels, type RequestStatus } from '../../lib/requests';

const sessionKey = 'escoramento.adminKey';
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

export default function Admin() {
  const [key, setKey] = useState<string | null>();
  const [status, setStatus] = useState<RequestStatus | ''>('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<AdminPage>();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  const logout = useCallback(() => {
    sessionStorage.removeItem(sessionKey);
    setKey(null);
    setResult(undefined);
    setError('');
    setCode('');
    setPage(1);
    setStatus('');
  }, []);

  useEffect(() => {
    setKey(sessionStorage.getItem(sessionKey));
  }, []);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(page) });
    if (status) query.set('status', status);
    setLoading(true);
    setError('');
    adminRequest(`/requests?${query}`, key, { signal: controller.signal })
      .then((response) => response.json())
      .then((response: AdminPage) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, response.totalPages);
        if (page > lastPage) setPage(lastPage);
        else setResult(response);
      })
      .catch((error: Error) => {
        if (controller.signal.aborted) return;
        if (error instanceof AdminAuthError) logout();
        else setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [key, page, status, revision, logout]);

  return (
    <>
      <Header admin onLogout={key ? logout : undefined} />
      <main className="card shell">
        <div className="card-heading"><h1>Área Administrativa</h1></div>
        {key && <>
          <div className="admin-toolbar">
            <label>Filtrar por status
              <select value={status} onChange={(event) => {
                setStatus(event.target.value as RequestStatus | '');
                setPage(1);
              }}>
                <option value="">Todos</option>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          {error && <div className="admin-actions">
            <p className="error" role="alert">{error}</p>
            <button type="button" className="button button-outline" onClick={() => setRevision((value) => value + 1)}>Tentar novamente</button>
          </div>}
          {loading && <p className="muted" role="status">Carregando solicitações…</p>}
          {result && <>
            <div className="admin-table-scroll" aria-busy={loading}>
              <table className="admin-table">
                <thead><tr>
                  <th scope="col">Código</th><th scope="col">Cliente</th><th scope="col">Status</th>
                  <th scope="col">Anexos</th><th scope="col">Criado em</th><th scope="col">Ações</th>
                </tr></thead>
                <tbody>
                  {result.items.map((item) => <tr key={item.code}>
                    <th scope="row">{item.code}</th>
                    <td><strong>{item.name}</strong><br /><small>{item.email}</small></td>
                    <td><span className={`badge badge-${item.status}`}>{statusLabels[item.status]}</span></td>
                    <td>{item.attachments.length}</td>
                    <td>{date.format(new Date(item.createdAt))}</td>
                    <td><button type="button" className="button button-primary button-small" onClick={() => setCode(item.code)}>Gerenciar</button></td>
                  </tr>)}
                  {result.items.length === 0 && <tr><td colSpan={6} className="muted">Nenhuma solicitação encontrada.</td></tr>}
                </tbody>
              </table>
            </div>
            <nav className="admin-pagination" aria-label="Paginação de solicitações">
              <button type="button" className="button button-outline" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
              <span>Página {result.page} de {Math.max(1, result.totalPages)} (Total: {result.total})</span>
              <button type="button" className="button button-outline" disabled={loading || page >= result.totalPages} onClick={() => setPage(page + 1)}>Próxima</button>
            </nav>
          </>}
          {code && <ManageRequestModal code={code} adminKey={key} onClose={() => setCode('')}
            onChange={() => setRevision((value) => value + 1)} onUnauthorized={logout} />}
        </>}
      </main>
      {key === null && <AdminAuthModal onLogin={(value) => {
        sessionStorage.setItem(sessionKey, value);
        setKey(value);
      }} />}
    </>
  );
}
