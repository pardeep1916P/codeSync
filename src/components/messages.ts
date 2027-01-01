/** Logging out wipes local data, so the confirmation spells out what is lost. */
export function logoutWarning(pendingCount: number): string {
  const queue = pendingCount > 0
    ? ` ${pendingCount} unsynced ${pendingCount === 1 ? 'solution' : 'solutions'} in the queue will be lost.`
    : '';
  return `This removes your GitHub token, selected repository and sync preferences from this browser.${queue} Your GitHub repository is not changed.`;
}
