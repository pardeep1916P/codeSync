import React, { useId, useState } from 'react';
import { Theme } from '../styles/themes';
import { Button } from './Button';

const NEW_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo&description=CodeSync';

interface PatFormProps {
  onSubmit: (token: string) => void | Promise<void>;
  isBusy: boolean;
  activeTheme: Theme;
  /** Puts the button next to the field on wide pages */
  inline?: boolean;
}

export const PatForm: React.FC<PatFormProps> = ({ onSubmit, isBusy, activeTheme, inline = false }) => {
  const [token, setToken] = useState('');
  const id = useId();
  const fieldStyle = {
    backgroundColor: activeTheme.inputBg,
    borderColor: activeTheme.border,
    color: activeTheme.textHighlight,
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (token.trim() && !isBusy) void onSubmit(token.trim());
      }}
    >
      <label htmlFor={id} className="block text-[10px] font-bold -mb-1.5 tracking-wider uppercase opacity-75">
        github_pat_token
      </label>
      <div className={`flex flex-col gap-3 ${inline ? 'sm:flex-row' : ''}`}>
        <input
          id={id}
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="ghp_..."
          aria-describedby={`${id}-hint`}
          autoComplete="off"
          spellCheck={false}
          required
          className={`w-full px-3.5 py-2.5 border rounded-xl text-xs font-mono ${inline ? 'sm:flex-1' : ''}`}
          style={fieldStyle}
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={isBusy || !token.trim()}
          className={`w-full py-2.5 text-xs font-bold tracking-wider uppercase border shrink-0 ${inline ? 'sm:w-auto' : ''}`}
          style={fieldStyle}
        >
          CONNECT_WITH_PAT
        </Button>
      </div>
      <p id={`${id}-hint`} className={`text-[10px] leading-relaxed opacity-80 ${inline ? '' : 'text-center'}`}>
        Needs the <code style={{ color: activeTheme.accent }}>repo</code> scope.{' '}
        <a
          href={NEW_TOKEN_URL}
          target="_blank"
          rel="noreferrer"
          className="underline font-bold"
          style={{ color: activeTheme.accent }}
        >
          Create a token on GitHub
        </a>
      </p>
    </form>
  );
};
