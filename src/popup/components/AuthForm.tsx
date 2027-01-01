import React from 'react';
import { Theme } from '../../styles/themes';
import { GitHubIcon, SpinnerIcon } from '../../components/Icons';
import { PatForm } from '../../components/PatForm';

interface AuthFormProps {
  onLoginOAuth: () => void;
  onLoginPAT: (token: string) => void | Promise<void>;
  isBusy: boolean;
  /** Dropped while an error is shown, so the whole form stays visible */
  showIntro: boolean;
  activeTheme: Theme;
}

export const AuthForm: React.FC<AuthFormProps> = ({ onLoginOAuth, onLoginPAT, isBusy, showIntro, activeTheme }) => (
  <div className="flex-1 flex flex-col justify-center gap-4">
    {showIntro && (
      <p className="text-[11px] text-center leading-relaxed">
        Sync accepted solutions to your GitHub repository from LeetCode, Codeforces, CodeChef, HackerRank and
        GeeksforGeeks.
      </p>
    )}

    <button
      type="button"
      onClick={onLoginOAuth}
      disabled={isBusy}
      className="w-full flex items-center justify-center gap-2.5 font-bold py-2.5 px-4 rounded-xl shadow transition-all duration-150 active:scale-95 disabled:opacity-60 text-xs tracking-wider uppercase"
      style={{ backgroundColor: activeTheme.textHighlight, color: activeTheme.bg }}
    >
      {isBusy ? <SpinnerIcon className="w-4 h-4" /> : <GitHubIcon />}
      {isBusy ? 'CONNECTING...' : 'AUTHENTICATE_OAUTH'}
    </button>

    <div className="flex items-center text-[10px] font-bold tracking-wider uppercase">
      <div className="flex-grow border-t" style={{ borderColor: activeTheme.border }}></div>
      <span className="px-2 opacity-75">OR_USE_ACCESS_TOKEN</span>
      <div className="flex-grow border-t" style={{ borderColor: activeTheme.border }}></div>
    </div>

    <PatForm onSubmit={onLoginPAT} isBusy={isBusy} activeTheme={activeTheme} />
  </div>
);
