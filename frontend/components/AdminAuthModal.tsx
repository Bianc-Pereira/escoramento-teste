'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { adminRequest } from '../lib/admin';
import Modal from './Modal';

export default function AdminAuthModal({ onLogin }: { onLogin: (key: string) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const key = String(new FormData(event.currentTarget).get('key') || '').trim();
    setError('');
    if (!key) {
      setError('Informe a chave administrativa.');
      return;
    }
    setBusy(true);
    try {
      await adminRequest('/auth/verify', key, { method: 'POST' });
      onLogin(key);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Autenticação do operador">
      <form className="lookup-form" onSubmit={submit}>
        <label>Chave de Acesso Administrativa<input name="key" type="password" required autoComplete="off" autoFocus /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="admin-actions form-actions">
          <Link href="/" className="button button-outline">Portal do Cliente</Link>
          <button className="button button-primary" disabled={busy}>{busy ? 'Validando…' : 'Entrar'}</button>
        </div>
      </form>
    </Modal>
  );
}
