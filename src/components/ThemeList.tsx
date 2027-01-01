import React from 'react';
import { THEMES, Theme, tint } from '../styles/themes';

interface ThemeListProps {
  themeId: string;
  onSelect: (id: string) => void;
  activeTheme: Theme;
  className?: string;
}

/** Popover panel listing every theme. Render it inside a container from `usePopover`. */
export const ThemeList: React.FC<ThemeListProps> = ({ themeId, onSelect, activeTheme, className = '' }) => (
  <div
    data-popover
    className={`absolute overflow-y-auto border rounded-xl shadow-2xl z-50 py-1 ${className}`}
    style={{ backgroundColor: activeTheme.bg, borderColor: activeTheme.border }}
  >
    {Object.values(THEMES).map((t) => {
      const isSelected = themeId === t.id;
      return (
        <button
          key={t.id}
          type="button"
          data-option
          aria-pressed={isSelected}
          onClick={() => onSelect(t.id)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-[11px] font-bold hover-tint focus-inset"
          style={{
            color: isSelected ? activeTheme.textHighlight : activeTheme.text,
            backgroundColor: isSelected ? tint(8) : 'transparent',
          }}
        >
          <span className="truncate">{t.name}</span>
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full border shrink-0 flex items-center justify-center"
            style={{ backgroundColor: t.bg, borderColor: activeTheme.border }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: t.accent }}></span>
          </span>
        </button>
      );
    })}
  </div>
);
