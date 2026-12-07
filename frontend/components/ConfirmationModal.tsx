'use client';

import { useState } from 'react';
import type { CreatedRequest } from '../lib/requests';
import Modal from './Modal';

export default function ConfirmationModal({ request, onClose }: {
  request: CreatedRequest;
  onClose: () => void;
}) {
  const [feedback, setFeedback] = useState('');

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(`${label} copiado.`);
    } catch {
      setFeedback('Selecione o valor e copie manualmente.');
    }
  }

  return (
    <Modal title="Solicitação enviada com sucesso!" onClose={onClose}>
      <p className="muted modal-intro">Guarde o código e o token para acompanhar a sua solicitação. O token não poderá ser recuperado depois.</p>
      <div className="credentials">
        {[['Código', request.code], ['Token de Acesso', request.accessToken]].map(([label, value]) => (
          <div className="credential" key={label}>
            <span>{label}</span>
            <div className="credential-value">
              <code>{value}</code>
              <button className="button button-outline button-small" type="button" aria-label={`Copiar ${label}`} onClick={() => copy(value, label)}>Copiar</button>
            </div>
          </div>
        ))}
      </div>
      {feedback && <p role="status" className="muted">{feedback}</p>}
      <div className="modal-actions">
        <button className="button button-primary" type="button" onClick={onClose}>Entendi</button>
      </div>
    </Modal>
  );
}
