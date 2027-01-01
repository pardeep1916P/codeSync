import React from 'react';
import { Theme, surfaceColor } from '../styles/themes';
import { ToastState } from './hooks';
import { CloseIcon } from './Icons';

interface ToastProps {
  toast: ToastState | null;
  onClose: () => void;
  activeTheme: Theme;
  /** Positions the container; the card is centered inside it with Flexbox */
  className: string;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose, activeTheme, className }) => {
  const isError = toast?.type === 'error';
  const color = isError ? activeTheme.dangerText : activeTheme.accent;

  // The live region stays mounted, otherwise screen readers miss the first message
  return (
    <div aria-live="polite" className={`flex justify-center pointer-events-none z-50 ${className}`}>
      {toast && (
        <div
          role={isError ? 'alert' : undefined}
          className="pointer-events-auto w-full max-w-md p-3 rounded-xl text-[11px] leading-relaxed font-bold shadow-2xl border flex items-start justify-between gap-3 animate-fade-in"
          style={{
            backgroundColor: surfaceColor(activeTheme),
            // Danger tints are translucent, so they sit on top of the opaque surface
            backgroundImage: isError ? `linear-gradient(${activeTheme.dangerBg}, ${activeTheme.dangerBg})` : undefined,
            borderColor: isError ? activeTheme.dangerBorder : activeTheme.border,
            color,
          }}
        >
          <span className="flex items-start gap-2 min-w-0">
            <span className="h-1.5 w-1.5 mt-1.5 rounded-full shrink-0" style={{ backgroundColor: color }}></span>
            <span className="min-w-0 break-words line-clamp-4 select-text">{toast.message}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss message"
            className="p-0.5 rounded-lg hover-tint shrink-0"
          >
            <CloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
