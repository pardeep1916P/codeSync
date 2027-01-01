import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { Header } from './components/Header';
import { UpdateBanner } from './components/UpdateBanner';
import { UserProfileCard } from './components/UserProfileCard';
import { RepoSelector } from './components/RepoSelector';
import { SyncControl } from './components/SyncControl';
import { AuthForm } from './components/AuthForm';
import { ConfirmModal } from './components/ConfirmModal';
import { WhatsNewModal } from './components/WhatsNewModal';
import { Footer } from './components/Footer';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingScreen } from '../components/LoadingScreen';
import { Toast } from '../components/Toast';
import { useConfirm, useSyncToasts, useTheme, useToast } from '../components/hooks';
import { logoutWarning } from '../components/messages';
import { getExtensionVersion } from '../utils/version';
import { getLocalStorage, sendRuntimeMessage } from '../utils/chrome';

interface PendingSubmission {
  id: string;
  title: string;
  lang: string;
}

interface ManualSyncResult {
  success: boolean;
  synced?: number;
  error?: string;
}

export const Popup: React.FC = () => {
  const store = useStore();
  const { initialize, showWhatsNew, dismissWhatsNew, commitQueue } = store;
  const { theme, themeId, setThemeId } = useTheme();
  const { toast, showToast, dismissToast } = useToast();
  const { requestConfirm, confirmProps } = useConfirm();
  const [isRefreshingGithub, setIsRefreshingGithub] = useState(false);
  const [pendingSubmissions, setPendingSubmissions] = useState<PendingSubmission[]>([]);
  // Later loading states belong to signing in and must not unmount the form
  const [isReady, setIsReady] = useState(false);

  useSyncToasts(showToast);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!store.isLoading) setIsReady(true);
  }, [store.isLoading]);

  useEffect(() => {
    let isCurrent = true;
    getLocalStorage(commitQueue.map((id) => `sub_${id}`)).then((stored) => {
      if (!isCurrent) return;
      setPendingSubmissions(commitQueue.map((id) => {
        const data = stored[`sub_${id}`] as { problem?: { title?: string }; language?: string } | undefined;
        return { id, title: data?.problem?.title || `Submission #${id}`, lang: data?.language || '' };
      }));
    });
    return () => {
      isCurrent = false;
    };
  }, [commitQueue]);

  const handleRefreshGithubData = async () => {
    if (isRefreshingGithub) return;
    setIsRefreshingGithub(true);
    try {
      await store.refreshGithubData(true);
      showToast('GitHub data refreshed.', 'success');
    } catch {
      // The store already shows the reason in the error banner
    } finally {
      setIsRefreshingGithub(false);
    }
  };

  const handleManualSync = async () => {
    const result = await sendRuntimeMessage<ManualSyncResult | undefined>({ action: 'TRIGGER_SYNC' });
    if (result?.success) {
      const synced = result.synced ?? 0;
      showToast(synced > 0 ? `Synced ${synced} ${synced === 1 ? 'solution' : 'solutions'} to GitHub.` : 'Nothing left to sync.', 'success');
    } else {
      showToast(`Sync failed: ${result?.error || 'the extension did not respond. Try again.'}`, 'error');
    }
  };

  const openOptionsPage = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open('../options/index.html', '_blank');
    }
  };

  if (!isReady) {
    return <LoadingScreen activeTheme={theme} className="h-[480px] w-[360px] p-6" />;
  }

  return (
    <div
      className="relative flex flex-col justify-between h-[480px] w-[360px] p-5 font-mono select-none transition-colors duration-300 box-border overflow-hidden"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      {/* Terminal Title Bar */}
      <Header
        activeTheme={theme}
        themeId={themeId}
        setThemeId={setThemeId}
        hasGithubToken={!!store.githubToken}
        isRefreshingGithub={isRefreshingGithub}
        onRefreshGithub={handleRefreshGithubData}
        onOpenOptions={openOptionsPage}
      />

      {/* Main Content (the negative margin leaves room for focus rings inside the scroll area) */}
      <main className="flex-1 flex flex-col gap-3.5 overflow-y-auto no-scrollbar -mx-1 px-1 py-1">
        {/* Update Notification Banner */}
        <UpdateBanner activeTheme={theme} onShowToast={showToast} />

        {store.error && <ErrorBanner message={store.error} activeTheme={theme} />}

        {!store.githubToken ? (
          <AuthForm
            onLoginOAuth={store.loginOAuth}
            onLoginPAT={store.login}
            isBusy={store.isLoading}
            showIntro={!store.error}
            activeTheme={theme}
          />
        ) : (
          <div className="flex flex-col gap-4">
            <UserProfileCard
              user={store.user}
              githubUser={store.githubUser}
              activeTheme={theme}
              onLogout={() => requestConfirm({
                title: 'LOG OUT',
                message: logoutWarning(commitQueue.length),
                confirmLabel: 'LOG OUT',
                onConfirm: store.logout,
              })}
            />

            <RepoSelector
              repositories={store.repositories}
              selectedRepo={store.selectedRepo}
              solvedCount={store.solvedCount}
              isLoading={store.isLoadingGithub}
              onSelectRepo={store.selectRepo}
              activeTheme={theme}
            />

            <SyncControl
              syncOnAccept={store.syncOnAccept}
              syncHistoricalOnView={store.syncHistoricalOnView}
              selectedRepo={store.selectedRepo}
              isSyncing={store.isSyncing}
              pendingCount={commitQueue.length}
              pendingSubmissions={pendingSubmissions}
              onManualSync={handleManualSync}
              onRequestClearQueue={() => requestConfirm({
                title: 'CLEAR QUEUE',
                message: 'Remove every pending solution from the sync queue? They will not be synced to GitHub.',
                confirmLabel: 'CLEAR',
                onConfirm: async () => {
                  await store.clearQueue();
                  showToast('Queue cleared.', 'success');
                },
              })}
              onRemoveItemFromQueue={async (id) => {
                await store.removeItemFromQueue(id);
                showToast('Item removed from queue.', 'success');
              }}
              activeTheme={theme}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer activeTheme={theme} onShowToast={showToast} />

      <Toast toast={toast} onClose={dismissToast} activeTheme={theme} className="absolute bottom-12 left-4 right-4" />

      {/* Post-Upgrade What's New Modal */}
      <WhatsNewModal
        isOpen={showWhatsNew}
        onClose={dismissWhatsNew}
        activeTheme={theme}
        version={getExtensionVersion()}
      />

      {/* Custom Confirmation Modal */}
      <ConfirmModal {...confirmProps} activeTheme={theme} />
    </div>
  );
};
export default Popup;
