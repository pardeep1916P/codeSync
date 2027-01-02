import React from 'react';
import { Theme, statusColor } from '../../styles/themes';
import { GitHubRepo } from '../../github/types';
import { RepoDropdown } from '../../components/RepoDropdown';

interface RepoSelectorProps {
  repositories: GitHubRepo[];
  selectedRepo: string | null;
  solvedCount: number;
  isLoading: boolean;
  onSelectRepo: (repoFullName: string) => void;
  activeTheme: Theme;
}

export const RepoSelector: React.FC<RepoSelectorProps> = ({
  repositories,
  selectedRepo,
  solvedCount,
  isLoading,
  onSelectRepo,
  activeTheme,
}) => (
  <div className="flex flex-col gap-2">
    <div className="flex justify-between items-center text-[10px] tracking-wider uppercase">
      <span className="font-bold opacity-75">TARGET_REPOSITORY</span>
      {selectedRepo && (
        <span className="font-extrabold" style={{ color: activeTheme.accent }}>
          SOLVED: {solvedCount}
        </span>
      )}
    </div>

    <RepoDropdown
      repositories={repositories}
      selectedRepo={selectedRepo}
      isLoading={isLoading}
      onSelectRepo={onSelectRepo}
      activeTheme={activeTheme}
      listClassName="max-h-44"
    />

    {!selectedRepo && repositories.length > 0 && (
      <div
        className="text-[10px] p-2.5 rounded-xl border flex items-center gap-2 animate-fade-in"
        style={{
          backgroundColor: 'rgba(59, 130, 246, 0.08)',
          borderColor: 'rgba(59, 130, 246, 0.25)',
          color: statusColor(activeTheme, 'info'),
        }}
      >
        <svg aria-hidden="true" className="w-3.5 h-3.5 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Choose a repository above to sync your accepted solutions automatically.</span>
      </div>
    )}
  </div>
);
