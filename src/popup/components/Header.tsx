import React from 'react';
import { Theme } from '../../styles/themes';
import { ThemeList } from '../../components/ThemeList';
import { usePopover } from '../../components/hooks';

interface HeaderProps {
  activeTheme: Theme;
  themeId: string;
  setThemeId: (id: string) => void;
  hasGithubToken: boolean;
  isRefreshingGithub: boolean;
  onRefreshGithub: () => void;
  onOpenOptions: () => void;
}

const ICON_BUTTON = 'p-1 rounded-lg border flex items-center justify-center hover-tint disabled:opacity-50';

export const Header: React.FC<HeaderProps> = ({
  activeTheme,
  themeId,
  setThemeId,
  hasGithubToken,
  isRefreshingGithub,
  onRefreshGithub,
  onOpenOptions,
}) => {
  const { ref, isOpen, toggle, close } = usePopover();
  const buttonStyle = {
    borderColor: activeTheme.border,
    backgroundColor: activeTheme.inputBg,
    color: activeTheme.text,
  };

  return (
    <header className="flex items-center justify-between border-b pb-3.5 mb-4" style={{ borderColor: activeTheme.border }}>
      <h1 className="flex items-center gap-2 text-xs font-bold tracking-wider" style={{ color: activeTheme.textHighlight }}>
        <span aria-hidden="true" className="text-base leading-none font-extrabold" style={{ color: activeTheme.accent }}>$</span>
        codesync --status
      </h1>
      <div className="flex items-center gap-2 relative" ref={ref}>
        {/* Refresh GitHub Data */}
        {hasGithubToken && (
          <button
            type="button"
            onClick={onRefreshGithub}
            disabled={isRefreshingGithub}
            className={ICON_BUTTON}
            style={buttonStyle}
            title="Refresh GitHub data"
            aria-label="Refresh GitHub data"
          >
            <svg aria-hidden="true" className={`w-4 h-4 fill-none stroke-current ${isRefreshingGithub ? 'animate-spin' : ''}`} viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 4v6h-6" />
              <path d="M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
          </button>
        )}

        {/* Theme Dropdown Toggle */}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          className={ICON_BUTTON}
          style={buttonStyle}
          title="Switch theme"
          aria-label="Switch theme"
        >
          <svg aria-hidden="true" className="w-4 h-4 fill-none stroke-current" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        </button>

        {isOpen && (
          <ThemeList
            themeId={themeId}
            activeTheme={activeTheme}
            className="right-0 top-full mt-1.5 w-52 max-h-64"
            onSelect={(id) => {
              setThemeId(id);
              close();
            }}
          />
        )}

        <button
          type="button"
          onClick={onOpenOptions}
          className={ICON_BUTTON}
          style={buttonStyle}
          title="Open settings"
          aria-label="Open settings"
        >
          <svg aria-hidden="true" className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </header>
  );
};
