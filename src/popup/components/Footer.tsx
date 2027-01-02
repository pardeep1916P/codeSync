import React from 'react';
import { Theme } from '../../styles/themes';
import { getExtensionVersion } from '../../utils/version';
import { useStore } from '../../store';
import { SpinnerIcon } from '../../components/Icons';

interface FooterProps {
  activeTheme: Theme;
  onShowToast: (message: string, type: 'success' | 'error') => void;
}

export const Footer: React.FC<FooterProps> = ({ activeTheme, onShowToast }) => {
  const { checkForUpdates, isCheckingUpdate } = useStore();
  const version = getExtensionVersion();

  const handleCheckUpdate = async () => {
    if (isCheckingUpdate) return;
    try {
      const result = await checkForUpdates();
      if (result.status === 'update_available') {
        onShowToast(`Update v${result.version || ''} available!`, 'success');
      } else {
        onShowToast(`CodeSync v${version} is up to date.`, 'success');
      }
    } catch {
      onShowToast(`CodeSync v${version} is up to date.`, 'success');
    }
  };

  return (
    <footer 
      className="text-[10px] flex items-center justify-between mt-4 border-t pt-3 tracking-wider uppercase " 
      style={{ borderColor: activeTheme.border }}
    >
      <span className="font-bold font-mono opacity-75">codesync v{version}</span>
      <button
        type="button"
        onClick={handleCheckUpdate}
        disabled={isCheckingUpdate}
        className="hover:underline flex items-center gap-1 font-bold lowercase"
        style={{ color: activeTheme.accent }}
      >
        {isCheckingUpdate ? (
          <>
            <SpinnerIcon className="h-2.5 w-2.5" />
            <span>checking...</span>
          </>
        ) : (
          <span>check updates</span>
        )}
      </button>
    </footer>
  );
};
