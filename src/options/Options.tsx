import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { Button } from '../components/Button';
import { ConfirmModal } from '../components/ConfirmModal';
import { ErrorBanner } from '../components/ErrorBanner';
import { ChevronIcon, GitHubIcon, SpinnerIcon } from '../components/Icons';
import { LoadingScreen } from '../components/LoadingScreen';
import { PatForm } from '../components/PatForm';
import { RepoDropdown } from '../components/RepoDropdown';
import { ThemeList } from '../components/ThemeList';
import { Toast } from '../components/Toast';
import { UserAvatar } from '../components/UserAvatar';
import { useConfirm, usePopover, useSyncToasts, useTheme, useToast } from '../components/hooks';
import { logoutWarning } from '../components/messages';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import { PlatformStatsAggregator } from '../popup/components/PlatformStatsAggregator';
import { Theme } from '../styles/themes';
import { LayoutSelect } from './LayoutSelect';
import { sendTestNotification } from './testNotification';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="flex flex-col gap-3">
    <h2 className="text-xs font-bold tracking-wider uppercase opacity-80">{title}</h2>
    {children}
  </section>
);

const Card: React.FC<{ activeTheme: Theme; isDanger?: boolean; children: React.ReactNode }> = ({
  activeTheme,
  isDanger = false,
  children,
}) => (
  <div
    className="border rounded-2xl p-5 flex flex-col gap-5"
    style={{
      backgroundColor: isDanger ? activeTheme.dangerBg : activeTheme.cardBg,
      borderColor: isDanger ? activeTheme.dangerBorder : activeTheme.border,
    }}
  >
    {children}
  </div>
);

interface SettingSwitchProps {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  activeTheme: Theme;
}

const SettingSwitch: React.FC<SettingSwitchProps> = ({ id, title, description, checked, onChange, activeTheme }) => (
  <div
    className="flex items-center justify-between gap-6 border-b pb-5 last:border-b-0 last:pb-0"
    style={{ borderColor: activeTheme.border }}
  >
    <div className="flex flex-col gap-1.5">
      <Label
        htmlFor={id}
        className="cursor-pointer text-xs font-bold tracking-wider uppercase"
        style={{ color: activeTheme.textHighlight }}
      >
        {title}
      </Label>
      <p id={`${id}-hint`} className="text-[11px] font-semibold leading-relaxed opacity-85">{description}</p>
    </div>
    <Switch id={id} aria-describedby={`${id}-hint`} checked={checked} onCheckedChange={onChange} />
  </div>
);

export const Options: React.FC = () => {
  const store = useStore();
  const { initialize } = store;
  const { theme, themeId, setThemeId } = useTheme();
  const { toast, showToast, dismissToast } = useToast();
  const { requestConfirm, confirmProps } = useConfirm();
  const themePopover = usePopover();
  // Later loading states belong to signing in and must not unmount the form
  const [isReady, setIsReady] = useState(false);
  const pendingCount = store.commitQueue.length;

  useSyncToasts(showToast);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!store.isLoading) setIsReady(true);
  }, [store.isLoading]);

  // Failures stay visible in the error banner, so only success needs a toast
  const connect = async (signIn: () => Promise<void>) => {
    await signIn();
    if (useStore.getState().githubToken) showToast('Connected to GitHub.', 'success');
  };

  const handleNotificationsChange = async (enabled: boolean) => {
    await store.setDesktopNotifications(enabled);
    if (!enabled) {
      showToast('Desktop notifications disabled', 'success');
      return;
    }
    const problem = await sendTestNotification();
    if (problem) showToast(problem, 'error');
    else showToast('Desktop notifications enabled (test sent)', 'success');
  };

  if (!isReady) {
    return <LoadingScreen activeTheme={theme} className="w-full min-h-[60vh]" />;
  }

  const fieldStyle = {
    backgroundColor: theme.inputBg,
    borderColor: theme.border,
    color: theme.textHighlight,
  };

  return (
    <div
      className="flex flex-col gap-8 font-mono p-5 sm:p-8 rounded-2xl border transition-colors duration-300 w-full"
      style={{ backgroundColor: theme.bg, color: theme.text, borderColor: theme.border }}
    >
      {/* Title */}
      <header className="border-b pb-5" style={{ borderColor: theme.border }}>
        <h1 className="text-xl font-black flex items-center gap-2" style={{ color: theme.textHighlight }}>
          <span aria-hidden="true" className="font-extrabold" style={{ color: theme.accent }}>$</span>
          <span>codesync --config</span>
        </h1>
        <p className="text-xs mt-1.5 leading-relaxed opacity-85">
          Connect GitHub, choose where solutions are saved and control what gets synced.
        </p>
      </header>

      {store.error && <ErrorBanner message={store.error} activeTheme={theme} />}

      {/* Main Settings Form */}
      <main className="flex flex-col gap-8">
        <Section title="1. GitHub Authentication">
          <Card activeTheme={theme}>
            {store.githubToken ? (
              <div className="flex items-center justify-between gap-4 w-full">
                <div className="flex items-center gap-4 min-w-0">
                  <UserAvatar user={store.user} className="w-12 h-12" activeTheme={theme} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate" style={{ color: theme.textHighlight }}>
                      {store.user?.login || store.githubUser || 'GitHub user'}
                    </p>
                    <p className="text-[10px] font-bold flex items-center gap-1.5 uppercase tracking-wider mt-0.5" style={{ color: theme.accent }}>
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: theme.accent }}></span>
                      STATUS: CONNECTED
                    </p>
                  </div>
                </div>
                <Button
                  variant="danger"
                  onClick={() => requestConfirm({
                    title: 'DISCONNECT GITHUB',
                    message: logoutWarning(pendingCount),
                    confirmLabel: 'DISCONNECT',
                    onConfirm: async () => {
                      await store.logout();
                      showToast('Disconnected from GitHub.', 'success');
                    },
                  })}
                  className="text-xs uppercase tracking-wider shrink-0"
                  style={{ backgroundColor: theme.dangerBg, borderColor: theme.dangerBorder, color: theme.dangerText }}
                >
                  Disconnect
                </Button>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold" style={{ color: theme.textHighlight }}>Not connected</p>
                    <p className="text-xs mt-1 leading-relaxed opacity-85">
                      Link your GitHub account to start syncing solutions.
                    </p>
                  </div>
                  <Button
                    onClick={() => connect(store.loginOAuth)}
                    disabled={store.isLoading}
                    className="text-xs uppercase tracking-wider gap-2 self-start sm:self-auto shrink-0"
                    style={{ backgroundColor: theme.textHighlight, color: theme.bg }}
                  >
                    {store.isLoading ? <SpinnerIcon className="w-4 h-4" /> : <GitHubIcon />}
                    {store.isLoading ? 'Connecting...' : 'Authenticate OAuth'}
                  </Button>
                </div>

                <div className="flex items-center text-[10px] font-bold tracking-wider uppercase">
                  <div className="flex-grow border-t" style={{ borderColor: theme.border }}></div>
                  <span className="px-2 opacity-75">Or use a personal access token</span>
                  <div className="flex-grow border-t" style={{ borderColor: theme.border }}></div>
                </div>

                <PatForm
                  inline
                  onSubmit={(token) => connect(() => store.login(token))}
                  isBusy={store.isLoading}
                  activeTheme={theme}
                />
              </>
            )}
          </Card>
        </Section>

        <Section title="2. Target Repository">
          <Card activeTheme={theme}>
            {store.githubToken ? (
              <div className="flex flex-col gap-3 w-full max-w-md">
                <RepoDropdown
                  repositories={store.repositories}
                  selectedRepo={store.selectedRepo}
                  isLoading={store.isLoadingGithub}
                  onSelectRepo={store.selectRepo}
                  activeTheme={theme}
                />
                <p className="text-[11px] leading-relaxed opacity-85">
                  Every accepted solution is committed to this repository.
                </p>
              </div>
            ) : (
              <p className="text-xs leading-relaxed opacity-85">Connect GitHub above to choose a repository.</p>
            )}
          </Card>
        </Section>

        <Section title="3. Platform Activity Breakdown">
          <PlatformStatsAggregator
            platformStats={store.platformStats}
            totalSolved={store.solvedCount}
            activeTheme={theme}
            selectedRepo={store.selectedRepo}
          />
        </Section>

        <Section title="4. Synchronization Rules">
          <Card activeTheme={theme}>
            <SettingSwitch
              id="auto-sync"
              title="Instant Sync on Accept"
              description="Commit a solution as soon as it is accepted on any supported platform. When off, solutions wait in the queue until you sync them. Solutions to a running Codeforces, CodeChef or HackerRank contest are held back until it ends."
              checked={store.syncOnAccept}
              onChange={(checked) => {
                store.setSyncOnAccept(checked);
                showToast(checked ? 'Instant Sync enabled' : 'Instant Sync disabled', 'success');
              }}
              activeTheme={theme}
            />
            <SettingSwitch
              id="history-sync"
              title="Historical Submissions Sync"
              description="Also sync older accepted submissions when you view them on the platform. Not available on GeeksforGeeks."
              checked={store.syncHistoricalOnView}
              onChange={(checked) => {
                store.setSyncHistoricalOnView(checked);
                showToast(checked ? 'History Sync enabled' : 'History Sync disabled', 'success');
              }}
              activeTheme={theme}
            />
            <SettingSwitch
              id="desktop-notifications"
              title="Desktop Notifications"
              description="Show a system notification when a submission is queued or synced."
              checked={store.desktopNotifications}
              onChange={handleNotificationsChange}
              activeTheme={theme}
            />
          </Card>
        </Section>

        <Section title="5. Repository Structure Layout">
          <Card activeTheme={theme}>
            <p className="text-xs leading-relaxed opacity-85">
              Choose how solution folders are organized. This applies to new solutions; existing files stay where they are.
            </p>
            <LayoutSelect
              value={store.folderLayout}
              onSelect={(id, name) => {
                store.setFolderLayout(id);
                showToast(`Directory layout set to ${name}`, 'success');
              }}
              activeTheme={theme}
            />
          </Card>
        </Section>

        <Section title="6. Appearance">
          <Card activeTheme={theme}>
            <div className="relative w-full max-w-md" ref={themePopover.ref}>
              <button
                type="button"
                onClick={themePopover.toggle}
                aria-expanded={themePopover.isOpen}
                aria-label={`Theme: ${theme.name}`}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 border rounded-xl text-xs font-bold hover-tint"
                style={fieldStyle}
              >
                {theme.name}
                <ChevronIcon isOpen={themePopover.isOpen} />
              </button>
              {themePopover.isOpen && (
                <ThemeList
                  themeId={themeId}
                  activeTheme={theme}
                  className="left-0 right-0 mt-1.5 max-h-60"
                  onSelect={(id) => {
                    setThemeId(id);
                    themePopover.close();
                  }}
                />
              )}
            </div>
          </Card>
        </Section>

        <Section title="7. Danger Zone">
          <Card activeTheme={theme} isDanger>
            <div className="flex items-center justify-between gap-4 pb-5 border-b" style={{ borderColor: theme.dangerBorder }}>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.dangerText }}>Clear Pending Queue</p>
                <p className="text-[11px] mt-1 font-semibold leading-relaxed opacity-85">
                  Removes all queued submissions without unlinking your GitHub account.
                </p>
              </div>
              <Button
                variant="secondary"
                className="text-xs tracking-wider uppercase shrink-0"
                disabled={pendingCount === 0}
                onClick={() => requestConfirm({
                  title: 'CLEAR PENDING QUEUE',
                  message: `Remove ${pendingCount === 1 ? 'the pending solution' : `all ${pendingCount} pending solutions`} from the sync queue? They will not be synced to GitHub.`,
                  confirmLabel: 'CLEAR',
                  onConfirm: async () => {
                    await store.clearQueue();
                    showToast('Cleared pending sync queue.', 'success');
                  },
                })}
                style={fieldStyle}
              >
                Clear Queue ({pendingCount})
              </Button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.dangerText }}>Reset Extension Settings</p>
                <p className="text-[11px] mt-1 font-semibold leading-relaxed opacity-85">
                  Clears your stored GitHub token, chosen repository, pending queue and preferences.
                </p>
              </div>
              <Button
                variant="danger"
                className="text-xs tracking-wider uppercase shrink-0"
                onClick={() => requestConfirm({
                  title: 'RESET EXTENSION SETTINGS',
                  message: logoutWarning(pendingCount),
                  confirmLabel: 'RESET ALL',
                  onConfirm: async () => {
                    await store.logout();
                    showToast('All settings reset.', 'success');
                  },
                })}
                style={{ backgroundColor: theme.dangerText, color: theme.bg }}
              >
                Reset All
              </Button>
            </div>
          </Card>
        </Section>
      </main>

      <footer className="text-center text-[11px] border-t pt-5" style={{ borderColor: theme.border }}>
        Need help? Read the documentation on{' '}
        <a href="https://github.com/pardeep1916P/codeSync" target="_blank" rel="noreferrer" className="underline font-bold" style={{ color: theme.accent }}>
          GitHub
        </a>.
      </footer>

      <Toast toast={toast} onClose={dismissToast} activeTheme={theme} className="fixed bottom-8 left-0 right-0 px-4" />

      {/* Custom Confirmation Modal */}
      <ConfirmModal {...confirmProps} activeTheme={theme} />
    </div>
  );
};
