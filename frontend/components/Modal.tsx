'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export default function Modal({ title, onClose, children, wide }: {
  title: string;
  onClose?: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={wide ? "modal modal-wide" : "modal"}
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      <div className="modal-header">
        <h2 id="modal-title">{title}</h2>
        {onClose && <button className="icon-button" type="button" aria-label="Fechar" onClick={onClose}>×</button>}
      </div>
      {children}
    </dialog>
  );
}
