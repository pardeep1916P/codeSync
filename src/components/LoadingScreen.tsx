import React from 'react';
import { Theme } from '../styles/themes';
import { SpinnerIcon } from './Icons';

export const LoadingScreen: React.FC<{ activeTheme: Theme; className: string }> = ({ activeTheme, className }) => (
  <div
    role="status"
    className={`flex flex-col items-center justify-center gap-3 font-mono box-border ${className}`}
    style={{ backgroundColor: activeTheme.bg, color: activeTheme.textHighlight }}
  >
    <SpinnerIcon className="h-7 w-7" />
    <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: activeTheme.text }}>
      $ loading_codesync...
    </span>
  </div>
);
