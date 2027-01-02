import React from 'react';
import { Theme, tint } from '../../styles/themes';
import { Modal } from '../../components/Modal';
import { CloseIcon } from '../../components/Icons';
import { DEFAULT_NOTES, RELEASE_NOTES } from './releaseNotes';

export interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void | Promise<void>;
  activeTheme: Theme;
  version: string;
}

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  isOpen,
  onClose,
  activeTheme,
  version,
}) => {
  if (!isOpen) return null;

  const highlights = RELEASE_NOTES[version] || DEFAULT_NOTES;

  return (
    <Modal onClose={onClose} labelledBy="whats-new-title" activeTheme={activeTheme}>
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: activeTheme.border }}>
          <h2 id="whats-new-title" className="flex items-center gap-2">
            <span 
              className="text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-widest shadow-sm"
              style={{ backgroundColor: activeTheme.accent, color: activeTheme.bg }}
            >
              WHAT&apos;S NEW
            </span>
            <span 
              className="text-xs font-extrabold tracking-wide"
              style={{ color: activeTheme.textHighlight }}
            >
              v{version}
            </span>
          </h2>

          <button 
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover-tint"
            style={{ color: activeTheme.text }}
            aria-label="Close release notes"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Highlights List */}
        <div className="flex flex-col gap-3 py-1">
          {highlights.map((item, idx) => (
            <div 
              key={idx} 
              className="p-2.5 rounded-xl border flex flex-col gap-1 transition-all"
              style={{ 
                backgroundColor: tint(3),
                borderColor: activeTheme.border 
              }}
            >
              <div className="flex items-center gap-2">
                <span 
                  className="text-[8px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded"
                  style={{ 
                    backgroundColor: tint(8),
                    color: activeTheme.accent 
                  }}
                >
                  {item.tag}
                </span>
                <span 
                  className="text-[11px] font-bold"
                  style={{ color: activeTheme.textHighlight }}
                >
                  {item.title}
                </span>
              </div>
              <p 
                className="text-[10px] leading-relaxed pl-0.5"
                style={{ color: activeTheme.text }}
              >
                {item.description}
              </p>
            </div>
          ))}
        </div>

        {/* Action Button */}
        <button
          type="button"
          data-autofocus
          onClick={onClose}
          className="w-full py-2.5 text-xs font-black tracking-wider uppercase rounded-xl shadow-lg transition-transform active:scale-95 hover:opacity-90 mt-1"
          style={{ 
            backgroundColor: activeTheme.accent, 
            color: activeTheme.bg 
          }}
        >
          GOT IT!
        </button>
    </Modal>
  );
};
