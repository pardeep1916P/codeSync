import React, { useEffect, useRef } from 'react';
import { Theme, surfaceColor } from '../styles/themes';

interface ModalProps {
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  role?: 'dialog' | 'alertdialog';
  maxWidth?: number;
  activeTheme: Theme;
  children: React.ReactNode;
}

/** Mount to open. Keeps focus inside, closes on Escape or a backdrop click, then restores focus. */
export const Modal: React.FC<ModalProps> = ({
  onClose,
  labelledBy,
  describedBy,
  role = 'dialog',
  maxWidth = 325,
  activeTheme,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const panel = panelRef.current;
    const opener = document.activeElement as HTMLElement | null;
    (panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel)?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input'));
      if (items.length === 0) return;
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? index <= 0 : index === items.length - 1) {
        e.preventDefault();
        items[e.shiftKey ? items.length - 1 : 0].focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-fade-in backdrop-blur-sm"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="w-full max-h-full overflow-y-auto border rounded-2xl p-5 flex flex-col gap-4 shadow-2xl animate-scale-up outline-none"
        style={{ maxWidth, backgroundColor: surfaceColor(activeTheme), borderColor: activeTheme.border }}
      >
        {children}
      </div>
    </div>
  );
};
