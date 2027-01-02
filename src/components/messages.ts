/** Logging out wipes local data, so the confirmation spells out what is lost. */
export function logoutWarning(pendingCount: number): string {
  const queue = pendingCount > 0
    ? ` ${pendingCount} unsynced ${pendingCount === 1 ? 'solution' : 'solutions'} in the queue will be lost.`
    : '';
  return `This removes your GitHub token, selected repository and sync preferences from this browser.${queue} Your GitHub repository is not changed.`;
}

/** `null` means the platform could not be asked when the contest ends. */
export function heldLabel(until: number | null): string {
  if (until === null) return 'held: contest end unknown';
  const time = new Date(until).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `held until ${time}`;
}

export function manualSyncMessage(synced: number, held: number): string {
  const count = (n: number) => `${n} ${n === 1 ? 'solution' : 'solutions'}`;
  if (synced > 0) return `Synced ${count(synced)} to GitHub.${held > 0 ? ` ${held} held until the contest ends.` : ''}`;
  return held > 0 ? `${count(held)} held until the contest ends.` : 'Nothing left to sync.';
}
