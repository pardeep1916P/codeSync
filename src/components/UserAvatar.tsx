import React from 'react';
import { Theme } from '../styles/themes';
import { GitHubUser } from '../github/types';
import { GitHubIcon } from './Icons';

interface UserAvatarProps {
  user: GitHubUser | null;
  className: string;
  activeTheme: Theme;
}

/** Decorative: the login is always printed next to it. */
export const UserAvatar: React.FC<UserAvatarProps> = ({ user, className, activeTheme }) => {
  const style = { borderColor: activeTheme.border, backgroundColor: activeTheme.inputBg };

  return user?.avatar_url ? (
    <img src={user.avatar_url} alt="" className={`rounded-full border shrink-0 ${className}`} style={style} />
  ) : (
    <span className={`rounded-full border shrink-0 flex items-center justify-center ${className}`} style={style}>
      <GitHubIcon className="w-1/2 h-1/2" />
    </span>
  );
};
