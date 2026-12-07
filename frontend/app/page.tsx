'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Header from '../components/Header';
import ConfirmationModal from '../components/ConfirmationModal';
import LookupModal from '../components/LookupModal';
import { createRequest, formatSize, type CreatedRequest } from '../lib/requests';

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function CustomerPortal() {
  const formRef = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmation, setConfirmation] = useState<CreatedRequest | null>(null);
  const [lookupOpen, setLookupOpen] = useState(false);

  function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    if (!selected.length) return;

    if (files.length + selected.length > MAX_FILES) {
      setFileError('Selecione no máximo 5 arquivos.');
      return;
    }

    const invalid = selected.find((file) => !/\.(pdf|png|jpe?g)$/i.test(file.name) || file.size > MAX_FILE_SIZE || file.size === 0);
    if (invalid) {
      setFileError(`Arquivo "${invalid.name}" inválido. Envie PDF, PNG ou JPEG de até 10 MB.`);
      return;
    }

    setFiles([...files, ...selected]);
    setFileError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    files.forEach((file) => body.append('attachments', file));
    setSending(true);
    setError('');
    try {
      setConfirmation(await createRequest(body));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Não foi possível enviar a solicitação.');
    } finally {
      setSending(false);
    }
  }

  function closeConfirmation() {
    formRef.current?.reset();
    setFiles([]);
    setFileError('');
    setError('');
    setConfirmation(null);
  }

  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="shell hero-content">
            <div>
              <h1>Solicitação de Locação de Equipamentos</h1>
              <p>Envie sua necessidade técnica e os documentos para análise da nossa equipe.</p>
            </div>
            <button className="button button-highlight" type="button" disabled={sending} onClick={() => setLookupOpen(true)}>Consultar Solicitação</button>
          </div>
        </section>

        <section className="card shell" aria-labelledby="form-title">
          <div className="card-heading">
            <h2 id="form-title">Nova solicitação</h2>
            <p className="muted">Campos com <span className="required">*</span> são obrigatórios.</p>
          </div>
          <form ref={formRef} onSubmit={submit}>
            <fieldset className="form-fields" disabled={sending}>
              <div className="form-grid">
                <label>Nome <span className="required">*</span><input name="name" autoComplete="name" placeholder="Nome completo" required /></label>
                <label>E-mail <span className="required">*</span><input name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" required /></label>
                <label>Telefone <span className="required">*</span><input name="phone" type="tel" autoComplete="tel" placeholder="(00) 00000-0000" required /></label>
                <label className="wide">Descrição da necessidade <span className="required">*</span><textarea name="description" placeholder="Descreva os equipamentos e a necessidade da sua obra." rows={4} required /></label>
              </div>
              <div className="attachments">
                <h3 id="attachments-title">Anexos</h3>
                <div className="upload-box">
                  <div>
                    <p id="upload-hint">PDF, PNG ou JPEG · Até 5 arquivos de 10 MB cada</p>
                    <small className="muted">{files.length} de {MAX_FILES} selecionados</small>
                  </div>
                  <label className="button button-outline file-picker">
                    Selecionar arquivos
                    <input type="file" aria-describedby="upload-hint" accept=".pdf,.png,.jpg,.jpeg" multiple onChange={selectFiles} />
                  </label>
                </div>
                {fileError && <p role="alert" className="error">{fileError}</p>}
                {files.length > 0 && (
                  <ul className="file-list" aria-labelledby="attachments-title">
                    {files.map((file, index) => (
                      <li key={`${file.name}-${index}`}>
                        <span className="file-info"><span>{file.name}</span><small>{formatSize(file.size)}</small></span>
                        <button className="button button-outline button-small" type="button" aria-label={`Remover ${file.name}`} onClick={() => {
                          setFiles(files.filter((_, position) => position !== index));
                          setFileError('');
                        }}>Remover</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="form-actions">
                <button className="button button-primary" type="submit">{sending ? 'Enviando...' : 'Enviar Solicitação'}</button>
              </div>
            </fieldset>
          </form>
        </section>
      </main>
      {confirmation && <ConfirmationModal request={confirmation} onClose={closeConfirmation} />}
      {lookupOpen && <LookupModal onClose={() => setLookupOpen(false)} />}
    </>
  );
}
