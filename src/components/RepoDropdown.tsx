import React, { useState } from 'react';
import { Theme, statusColor, tint } from '../styles/themes';
import { GitHubRepo } from '../github/types';
import { ChevronIcon, PrivateIcon, PublicIcon, SpinnerIcon } from './Icons';
import { usePopover } from './hooks';

const SEARCH_THRESHOLD = 8;

interface RepoDropdownProps {
  repositories: GitHubRepo[];
  selectedRepo: string | null;
  isLoading: boolean;
  onSelectRepo: (repoFullName: string) => void;
  activeTheme: Theme;
  listClassName?: string;
}

export const RepoDropdown: React.FC<RepoDropdownProps> = ({
  repositories,
  selectedRepo,
  isLoading,
  onSelectRepo,
  activeTheme,
  listClassName = 'max-h-60',
}) => {
  const { ref, isOpen, toggle, close } = usePopover();
  const [query, setQuery] = useState('');

  const visibilityIcon = (repo: GitHubRepo) => (repo.private
    ? <PrivateIcon color={statusColor(activeTheme, 'private')} />
    : <PublicIcon color={statusColor(activeTheme, 'active')} />);

  const boxStyle = {
    backgroundColor: activeTheme.inputBg,
    borderColor: activeTheme.border,
    color: activeTheme.textHighlight,
  };

  if (repositories.length === 0 && !selectedRepo) {
    return isLoading ? (
      <div role="status" className="flex items-center gap-2 border rounded-xl px-3.5 py-2.5 text-xs font-semibold" style={boxStyle}>
        <SpinnerIcon />
        Loading repositories...
      </div>
    ) : (
      <div
        className="text-[11px] border rounded-xl p-3 leading-relaxed"
        style={{
          backgroundColor: activeTheme.dangerBg,
          borderColor: activeTheme.dangerBorder,
          color: activeTheme.dangerText,
        }}
      >
        No repositories found. Create one on GitHub, or check that your token can access your repositories, then refresh.
      </div>
    );
  }

  const selected = repositories.find((r) => r.full_name === selectedRepo);
  const needle = query.trim().toLowerCase();
  const matches = needle ? repositories.filter((r) => r.full_name.toLowerCase().includes(needle)) : repositories;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setQuery('');
          toggle();
        }}
        aria-expanded={isOpen}
        aria-label={selectedRepo ? `Target repository: ${selectedRepo}` : 'Select target repository'}
        title={selectedRepo ?? undefined}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 border rounded-xl text-xs font-semibold hover-tint"
        style={boxStyle}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected && visibilityIcon(selected)}
          <span className={`truncate ${selectedRepo ? '' : 'opacity-75'}`}>{selectedRepo ?? 'Select repository...'}</span>
        </span>
        <ChevronIcon isOpen={isOpen} />
      </button>

      {isOpen && (
        <div
          data-popover
          className={`absolute left-0 right-0 mt-1.5 flex flex-col border rounded-xl shadow-2xl z-50 overflow-hidden ${listClassName}`}
          style={{ backgroundColor: activeTheme.bg, borderColor: activeTheme.border }}
        >
          {repositories.length > SEARCH_THRESHOLD && (
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search repositories..."
              aria-label="Search repositories"
              className="w-full px-3.5 py-2 text-xs border-b bg-transparent shrink-0 focus-inset"
              style={{ borderColor: activeTheme.border, color: activeTheme.textHighlight }}
            />
          )}
          <div className="overflow-y-auto py-1">
            {matches.map((repo) => {
              const isSelected = repo.full_name === selectedRepo;
              return (
                <button
                  key={repo.id}
                  type="button"
                  data-option
                  aria-pressed={isSelected}
                  title={repo.full_name}
                  onClick={() => {
                    close();
                    if (!isSelected) onSelectRepo(repo.full_name);
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-xs font-semibold hover-tint focus-inset"
                  style={{
                    color: isSelected ? activeTheme.textHighlight : activeTheme.text,
                    backgroundColor: isSelected ? tint(8) : 'transparent',
                  }}
                >
                  {visibilityIcon(repo)}
                  <span className="truncate">{repo.full_name}</span>
                </button>
              );
            })}
            {matches.length === 0 && (
              <p className="px-3.5 py-2 text-[11px] opacity-80">
                {needle ? 'No repository matches your search.' : 'No other repositories available.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
