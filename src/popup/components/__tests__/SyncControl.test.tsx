// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEMES } from '../../../styles/themes';
import { SyncControl } from '../SyncControl';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

const render = (props: Partial<React.ComponentProps<typeof SyncControl>> = {}) => act(() => root.render(
  <SyncControl
    syncOnAccept
    syncHistoricalOnView={false}
    selectedRepo="me/solutions"
    isSyncing={false}
    pendingCount={0}
    heldCount={0}
    pendingSubmissions={[]}
    onManualSync={() => {}}
    onRequestClearQueue={() => {}}
    onRemoveItemFromQueue={() => {}}
    activeTheme={THEMES.amoled}
    {...props}
  />,
));
const button = (text: string) => Array.from(host.querySelectorAll('button')).find((b) => b.textContent === text);
const clearButton = () => host.querySelector('[aria-label="Clear queue"]');

beforeEach(() => {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe('SyncControl', () => {
  it('shows no sync button in auto sync when nothing is waiting', () => {
    render();
    expect(button('SYNC_NOW')).toBeUndefined();
    expect(button('TRIGGER_SYNC')).toBeUndefined();
    expect(host.textContent).toContain('UP TO DATE');
  });

  it('offers a retry in auto sync when solutions are still waiting', () => {
    const onManualSync = vi.fn();
    render({ pendingCount: 2, onManualSync });
    act(() => button('SYNC_NOW')!.click());
    expect(onManualSync).toHaveBeenCalledOnce();
  });

  it('shows no sync button when everything waits for a contest, but the queue can be cleared', () => {
    render({ pendingCount: 1, heldCount: 1 });
    expect(button('SYNC_NOW')).toBeUndefined();
    expect(host.textContent).toContain('1 PENDING · 1 HELD');
    expect(clearButton()).not.toBeNull();
  });

  it('keeps the sync button while auto sync is paused', () => {
    render({ syncOnAccept: false });
    expect(button('TRIGGER_SYNC')!.disabled).toBe(true);
    render({ syncOnAccept: false, pendingCount: 1 });
    expect(button('TRIGGER_SYNC')!.disabled).toBe(false);
  });

  it('does not claim to be up to date without a repository', () => {
    render({ selectedRepo: null });
    expect(host.textContent).not.toContain('UP TO DATE');
  });
});
