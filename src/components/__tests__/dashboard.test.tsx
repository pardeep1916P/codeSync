// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEMES, statusColor, surfaceColor } from '../../styles/themes';
import { ConfirmModal } from '../ConfirmModal';
import { PatForm } from '../PatForm';
import { RepoDropdown } from '../RepoDropdown';
import { ThemeList } from '../ThemeList';
import { Toast } from '../Toast';
import { useToast } from '../hooks';
import { logoutWarning } from '../messages';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const theme = THEMES.amoled;
const repos = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  name: `repo-${i}`,
  full_name: `octo/repo-${i}`,
  private: i % 2 === 1,
})) as unknown as React.ComponentProps<typeof RepoDropdown>['repositories'];

let host: HTMLDivElement;
let root: Root;

const render = (node: React.ReactNode) => act(() => root.render(node));
const click = (el: Element | null | undefined) => act(() => (el as HTMLElement).click());
const press = (key: string) => act(() => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
});
const type = (input: HTMLInputElement, value: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
const byText = (text: string) => Array.from(document.querySelectorAll('button')).find((b) => b.textContent === text);

beforeEach(() => {
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe('RepoDropdown', () => {
  const dropdown = (props: Partial<React.ComponentProps<typeof RepoDropdown>> = {}) => (
    <RepoDropdown
      repositories={repos}
      selectedRepo={null}
      isLoading={false}
      onSelectRepo={() => {}}
      activeTheme={theme}
      {...props}
    />
  );

  it('filters by search text and selects the match', () => {
    const onSelectRepo = vi.fn();
    render(dropdown({ onSelectRepo }));
    click(host.querySelector('[aria-expanded]'));
    expect(host.querySelectorAll('[data-option]')).toHaveLength(12);

    type(host.querySelector('input')!, 'REPO-11');
    expect(host.querySelectorAll('[data-option]')).toHaveLength(1);

    click(host.querySelector('[data-option]'));
    expect(onSelectRepo).toHaveBeenCalledWith('octo/repo-11');
    expect(host.querySelector('[data-popover]')).toBeNull();
  });

  it('closes on Escape and moves through options with the arrow keys', () => {
    render(dropdown());
    const toggle = host.querySelector<HTMLElement>('[aria-expanded]')!;
    click(toggle);
    press('ArrowDown');
    expect(document.activeElement?.textContent).toBe('octo/repo-0');
    press('ArrowUp');
    expect(document.activeElement?.textContent).toBe('octo/repo-11');

    press('Escape');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it('does not claim there are no repositories while they are loading', () => {
    render(dropdown({ repositories: [], isLoading: true }));
    expect(host.textContent).toContain('Loading repositories');
    render(dropdown({ repositories: [], isLoading: false }));
    expect(host.textContent).toContain('No repositories found');
  });

  it('keeps showing a selected repository that is missing from the list', () => {
    render(dropdown({ repositories: [], selectedRepo: 'octo/archived' }));
    expect(host.textContent).toContain('octo/archived');
  });
});

describe('ConfirmModal', () => {
  const modal = (isOpen: boolean, onCancel = () => {}, onConfirm = () => {}) => (
    <>
      <button>opener</button>
      <ConfirmModal isOpen={isOpen} title="T" message="M" onCancel={onCancel} onConfirm={onConfirm} activeTheme={theme} />
    </>
  );

  it('focuses the safe button, cancels on Escape and restores focus', () => {
    const onCancel = vi.fn();
    render(modal(false, onCancel));
    byText('opener')!.focus();
    render(modal(true, onCancel));
    expect(host.querySelector('[role="alertdialog"]')?.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(byText('CANCEL'));

    press('Escape');
    expect(onCancel).toHaveBeenCalledOnce();
    render(modal(false, onCancel));
    expect(document.activeElement).toBe(byText('opener'));
  });

  it('runs the action once when confirm is clicked twice', () => {
    const onConfirm = vi.fn();
    render(modal(true, undefined, onConfirm));
    click(byText('CONFIRM'));
    click(byText('CONFIRM'));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});

describe('Toast', () => {
  const Harness: React.FC = () => {
    const { toast, showToast, dismissToast } = useToast();
    return (
      <>
        <button onClick={() => showToast('saved', 'success')}>ok</button>
        <button onClick={() => showToast('broken', 'error')}>fail</button>
        <Toast toast={toast} onClose={dismissToast} activeTheme={theme} className="" />
      </>
    );
  };

  it('does not close a new message with the timer of the previous one', () => {
    vi.useFakeTimers();
    render(<Harness />);
    click(byText('ok'));
    act(() => vi.advanceTimersByTime(3500));
    click(byText('fail'));
    act(() => vi.advanceTimersByTime(3500));
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('broken');
    act(() => vi.advanceTimersByTime(5000));
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });
});

describe('PatForm', () => {
  it('submits a trimmed token and ignores an empty one', () => {
    const onSubmit = vi.fn();
    render(<PatForm onSubmit={onSubmit} isBusy={false} activeTheme={theme} />);
    const input = host.querySelector('input')!;
    expect(host.querySelector('label')?.htmlFor).toBe(input.id);

    type(input, '   ');
    expect(byText('CONNECT_WITH_PAT')?.disabled).toBe(true);
    type(input, '  sample-token ');
    click(byText('CONNECT_WITH_PAT'));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith('sample-token');
  });
});

describe('themes', () => {
  it('lists every theme under a distinct name', () => {
    render(<ThemeList themeId="amoled" onSelect={() => {}} activeTheme={theme} />);
    const names = Array.from(host.querySelectorAll('[data-option]')).map((o) => o.textContent);
    expect(names).toHaveLength(Object.keys(THEMES).length);
    expect(new Set(names).size).toBe(names.length);
  });

  it('uses opaque surfaces and darker status colors on the light theme', () => {
    Object.values(THEMES).forEach((t) => expect(surfaceColor(t)).toMatch(/^#[0-9a-f]{6}$/i));
    expect(statusColor(THEMES['high-contrast-light'], 'info')).not.toBe(statusColor(theme, 'info'));
  });
});

describe('logoutWarning', () => {
  it('mentions unsynced solutions only when there are some', () => {
    expect(logoutWarning(0)).not.toContain('unsynced');
    expect(logoutWarning(1)).toContain('1 unsynced solution in');
    expect(logoutWarning(3)).toContain('3 unsynced solutions in');
  });
});
