import React from 'react';
import { Theme, statusColor } from '../../styles/themes';
import { Button } from '../../components/Button';
import { ChevronIcon, CloseIcon, SpinnerIcon } from '../../components/Icons';
import { usePopover } from '../../components/hooks';
import { heldLabel } from '../../components/messages';

export interface PendingSubmission {
  id: string;
  title: string;
  lang: string;
  /** End of the contest it waits for, `null` when that is unknown, absent when it can sync */
  heldUntil?: number | null;
}

interface SyncControlProps {
  syncOnAccept: boolean;
  syncHistoricalOnView: boolean;
  selectedRepo: string | null;
  isSyncing: boolean;
  pendingCount: number;
  /** How many of them wait for a contest to end */
  heldCount: number;
  pendingSubmissions: PendingSubmission[];
  onManualSync: () => void;
  onRequestClearQueue: () => void;
  onRemoveItemFromQueue: (id: string) => void;
  activeTheme: Theme;
}

const StatusBadge: React.FC<{ color: string; title: string; children: React.ReactNode }> = ({ color, title, children }) => (
  <span
    className="text-[8px] font-extrabold px-1.5 py-0.5 rounded border uppercase tracking-wider flex items-center gap-1 shrink-0 animate-fade-in"
    style={{
      color,
      backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`,
      borderColor: `color-mix(in srgb, ${color} 30%, transparent)`,
    }}
    title={title}
  >
    <span aria-hidden="true" className="h-1 w-1 rounded-full" style={{ backgroundColor: color }}></span>
    {children}
  </span>
);

export const SyncControl: React.FC<SyncControlProps> = ({
  syncOnAccept,
  syncHistoricalOnView,
  selectedRepo,
  isSyncing,
  pendingCount,
  heldCount,
  pendingSubmissions,
  onManualSync,
  onRequestClearQueue,
  onRemoveItemFromQueue,
  activeTheme,
}) => {
  const { ref, isOpen, toggle } = usePopover();
  const hasPending = pendingCount > 0;
  const hasSyncable = pendingCount > heldCount;
  const canSync = Boolean(selectedRepo) && hasSyncable && !isSyncing;
  // Auto sync needs no button, except to retry solutions that are still waiting
  const showSyncButton = !syncOnAccept || hasSyncable;
  const isUpToDate = syncOnAccept && Boolean(selectedRepo) && !hasPending && !isSyncing;

  return (
    <div
      className="border rounded-2xl p-4 flex flex-col gap-4"
      style={{ backgroundColor: activeTheme.cardBg, borderColor: activeTheme.border }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-bold tracking-wider uppercase opacity-75">SYNC_STATUS</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {/* History Sync Badge (Only visible when active) */}
          {syncHistoricalOnView && (
            <StatusBadge
              color={statusColor(activeTheme, 'history')}
              title="History Sync is enabled: viewing past submissions will sync them"
            >
              HIST_SYNC: ACTIVE
            </StatusBadge>
          )}

          {/* Auto Sync Badge */}
          {isSyncing ? (
            <StatusBadge color={statusColor(activeTheme, 'info')} title="Syncing pending queue to GitHub">
              COMMITTING...
            </StatusBadge>
          ) : (
            <StatusBadge
              color={statusColor(activeTheme, syncOnAccept ? 'active' : 'paused')}
              title={syncOnAccept
                ? 'Auto Sync is enabled: solved problems are synced instantly'
                : 'Auto Sync is disabled: solved problems wait in the queue until you sync them'}
            >
              {syncOnAccept ? 'AUTO_SYNC: ACTIVE' : 'AUTO_SYNC: PAUSED'}
            </StatusBadge>
          )}
        </div>
      </div>

      {showSyncButton && (
        <Button
          onClick={onManualSync}
          disabled={!canSync}
          title={!selectedRepo ? 'Choose a repository first' : !hasPending ? 'Nothing to sync' : pendingCount === heldCount ? 'Held until the contest ends' : undefined}
          className="w-full py-2.5 text-xs font-bold tracking-wider uppercase border gap-2"
          style={{
            backgroundColor: canSync ? activeTheme.accent : activeTheme.cardBg,
            color: canSync ? activeTheme.bg : activeTheme.text,
            borderColor: canSync ? activeTheme.accent : activeTheme.border,
          }}
        >
          {isSyncing ? (
            <>
              <SpinnerIcon />
              <span>SYNCING_QUEUE...</span>
            </>
          ) : (
            syncOnAccept ? 'SYNC_NOW' : 'TRIGGER_SYNC'
          )}
        </Button>
      )}

      <div className="flex gap-2">
        {/* Collapsible Queue Dropdown */}
        <div className="relative flex-1 min-w-0" ref={ref}>
          <button
            type="button"
            onClick={toggle}
            disabled={!hasPending}
            aria-expanded={isOpen && hasPending}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 border rounded-xl text-xs font-semibold${hasPending ? ' hover-tint' : ''}`}
            style={{
              backgroundColor: activeTheme.inputBg,
              borderColor: activeTheme.border,
              color: hasPending ? activeTheme.textHighlight : activeTheme.text,
            }}
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: hasPending ? statusColor(activeTheme, 'paused') : statusColor(activeTheme, 'active') }}
              ></span>
              <span>
                {isUpToDate ? 'UP TO DATE' : `${pendingCount} PENDING${heldCount > 0 ? ` · ${heldCount} HELD` : ''}`}
              </span>
            </span>
            {hasPending && <ChevronIcon isOpen={isOpen} />}
          </button>

          {/* Dropdown list of pending items */}
          {isOpen && hasPending && (
            <div
              data-popover
              className="absolute left-0 right-0 bottom-full mb-1.5 max-h-44 overflow-y-auto border rounded-xl shadow-2xl z-50 p-2 flex flex-col gap-1"
              style={{ backgroundColor: activeTheme.bg, borderColor: activeTheme.border }}
            >
              {pendingSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 text-[11px] py-1.5 px-2.5 border rounded-xl shrink-0"
                  style={{ backgroundColor: activeTheme.inputBg, borderColor: activeTheme.border }}
                >
                  <span className="min-w-0 flex flex-col">
                    <span className="truncate" title={sub.title} style={{ color: activeTheme.textHighlight }}>
                      {sub.title}
                    </span>
                    {sub.heldUntil !== undefined && (
                      <span className="text-[10px]" title="Solutions are not published while the contest is running" style={{ color: statusColor(activeTheme, 'paused') }}>
                        {heldLabel(sub.heldUntil)}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {sub.lang && <span className="text-[10px] opacity-75">{sub.lang}</span>}
                    <button
                      type="button"
                      onClick={() => onRemoveItemFromQueue(sub.id)}
                      className="p-0.5 rounded hover-tint"
                      style={{ color: activeTheme.dangerText }}
                      title="Remove from queue"
                      aria-label={`Remove ${sub.title} from queue`}
                    >
                      <CloseIcon className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {hasPending && (
          <button
            type="button"
            onClick={onRequestClearQueue}
            disabled={isSyncing}
            className="px-3 border rounded-xl hover:opacity-85 disabled:opacity-50 transition-all flex items-center justify-center"
            style={{
              borderColor: activeTheme.dangerBorder,
              backgroundColor: activeTheme.dangerBg,
              color: activeTheme.dangerText,
            }}
            title="Clear queue"
            aria-label="Clear queue"
          >
            <svg aria-hidden="true" className="w-4 h-4 fill-none stroke-current" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              <line x1="10" y1="11" x2="10" y2="17"></line>
              <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};
