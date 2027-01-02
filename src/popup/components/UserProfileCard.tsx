import React from 'react';
import { Theme } from '../../styles/themes';
import { GitHubUser } from '../../github/types';
import { UserAvatar } from '../../components/UserAvatar';

interface UserProfileCardProps {
  user: GitHubUser | null;
  /** Saved login, shown until the GitHub profile is loaded */
  githubUser: string | null;
  activeTheme: Theme;
  onLogout: () => void;
}

export const UserProfileCard: React.FC<UserProfileCardProps> = ({ user, githubUser, activeTheme, onLogout }) => (
  <div
    className="border rounded-2xl p-3.5 flex items-center gap-3.5"
    style={{ backgroundColor: activeTheme.cardBg, borderColor: activeTheme.border }}
  >
    <UserAvatar user={user} className="w-11 h-11" activeTheme={activeTheme} />
    <div className="flex-1 min-w-0">
      <p className="text-xs font-bold truncate" style={{ color: activeTheme.textHighlight }}>
        {user?.login || githubUser || 'GitHub user'}
      </p>
      <p className="text-[10px] font-bold flex items-center gap-1 uppercase tracking-wider" style={{ color: activeTheme.accent }}>
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: activeTheme.accent }}></span>
        GITHUB_ACTIVE
      </p>
    </div>
    <button
      type="button"
      onClick={onLogout}
      className="text-[10px] font-bold border px-2.5 py-1.5 rounded-xl hover:opacity-85 transition-all duration-150 tracking-wider uppercase"
      style={{
        backgroundColor: activeTheme.dangerBg,
        borderColor: activeTheme.dangerBorder,
        color: activeTheme.dangerText,
      }}
    >
      LOGOUT
    </button>
  </div>
);
