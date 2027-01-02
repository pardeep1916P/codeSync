import React, { useEffect, useState } from 'react';
import { Theme, tint } from '../styles/themes';
import { Modal } from './Modal';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  activeTheme: Theme;
  confirmLabel?: string;
  cancelLabel?: string;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  activeTheme,
  confirmLabel = 'CONFIRM',
  cancelLabel = 'CANCEL',
}) => {
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) setIsBusy(false);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <Modal
      role="alertdialog"
      onClose={onCancel}
      labelledBy="confirm-title"
      describedBy="confirm-message"
      maxWidth={320}
      activeTheme={activeTheme}
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="confirm-title"
          className="text-[10px] font-extrabold tracking-widest uppercase opacity-80"
          style={{ color: activeTheme.text }}
        >
          {title}
        </h2>
        <p
          id="confirm-message"
          className="text-xs font-semibold leading-relaxed"
          style={{ color: activeTheme.textHighlight }}
        >
          {message}
        </p>
      </div>

      <div className="flex gap-2.5 mt-2">
        <button
          type="button"
          data-autofocus
          onClick={onCancel}
          className="flex-1 py-2 text-xs font-bold tracking-wider uppercase border rounded-xl hover:opacity-85 transition-all"
          style={{
            borderColor: activeTheme.border,
            color: activeTheme.textHighlight,
            backgroundColor: tint(4),
          }}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => {
            setIsBusy(true);
            void onConfirm();
          }}
          className="flex-1 py-2 text-xs font-bold tracking-wider uppercase border rounded-xl hover:opacity-85 disabled:opacity-50 transition-all"
          style={{
            backgroundColor: activeTheme.dangerBg,
            borderColor: activeTheme.dangerBorder,
            color: activeTheme.dangerText,
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
