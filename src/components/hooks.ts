import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { THEMES, Theme, getSavedThemeId, saveThemeId } from '../styles/themes';

export type ToastType = 'success' | 'error';
export type ShowToast = (message: string, type: ToastType) => void;

export interface ToastState {
  message: string;
  type: ToastType;
}

const TOAST_MS: Record<ToastType, number> = { success: 4000, error: 8000 };

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const dismissToast = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);

  const showToast = useCallback<ShowToast>((message, type) => {
    // Without this the previous toast's timer would close the new one early
    clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast(null), TOAST_MS[type]);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { toast, showToast, dismissToast };
}

/** Theme shared by every extension page, applied to the document before the first paint. */
export function useTheme(): { theme: Theme; themeId: string; setThemeId: (id: string) => void } {
  const [themeId, setStateId] = useState(getSavedThemeId);
  const theme = THEMES[themeId] || THEMES.amoled;

  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;

    // chrome.storage is the source of truth, localStorage only avoids a flash on open
    const apply = (id: unknown) => {
      if (typeof id !== 'string' || !THEMES[id]) return;
      localStorage.setItem('codesync_theme', id);
      setStateId(id);
    };
    chrome.storage.local.get(['themeId'], (res) => apply(res?.themeId));

    const onChanged = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes.themeId) apply(changes.themeId.newValue);
    };
    chrome.storage.onChanged?.addListener(onChanged);
    return () => chrome.storage.onChanged?.removeListener(onChanged);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.backgroundColor = theme.bg;
    root.style.setProperty('--cs-focus', theme.accent);
    document.body.style.backgroundColor = theme.bg;
    document.body.style.color = theme.text;
  }, [theme]);

  const setThemeId = useCallback((id: string) => {
    setStateId(id);
    saveThemeId(id);
  }, []);

  return { theme, themeId: theme.id, setThemeId };
}

interface SyncMessage {
  action: string;
  payload?: { problemTitle?: string; error?: string; queueLength?: number; held?: boolean };
}

/** Counts and queue contents arrive through chrome.storage; these messages only drive toasts. */
export function useSyncToasts(showToast: ShowToast) {
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;

    const onMessage = ({ action, payload }: SyncMessage) => {
      if (action === 'SYNC_SUCCESS') {
        showToast(`Synced "${payload?.problemTitle}".`, 'success');
      } else if (action === 'SYNC_FAILED') {
        showToast(`Sync failed for "${payload?.problemTitle}": ${payload?.error}`, 'error');
      } else if (action === 'SUBMISSION_QUEUED') {
        showToast(payload?.held
          ? `"${payload.problemTitle}" will sync after the contest has ended.`
          : `"${payload?.problemTitle}" queued (${payload?.queueLength} pending)`, 'success');
      }
    };
    chrome.runtime.onMessage.addListener(onMessage);
    return () => chrome.runtime.onMessage.removeListener(onMessage);
  }, [showToast]);
}

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
}

export function useConfirm() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const cancel = useCallback(() => setRequest(null), []);

  return {
    requestConfirm: setRequest,
    confirmProps: {
      isOpen: request !== null,
      title: request?.title ?? '',
      message: request?.message ?? '',
      confirmLabel: request?.confirmLabel,
      onCancel: cancel,
      onConfirm: async () => {
        try {
          await request?.onConfirm();
        } finally {
          setRequest(null);
        }
      },
    },
  };
}

/**
 * Open state for a button with a panel of options. Closes on an outside click, on Escape and when
 * focus leaves. Mark the panel with `data-popover` and its items with `data-option`.
 */
export function usePopover() {
  const ref = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const container = ref.current;
    container?.querySelector('[data-option][aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest' });
    // The popup scrolls inside a fixed height, so a panel can open below the visible area
    container?.querySelector('[data-popover]')?.scrollIntoView?.({ block: 'nearest' });

    const onLeave = (e: Event) => {
      if (!container?.contains(e.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Otherwise Chrome closes the whole extension popup
        e.preventDefault();
        setIsOpen(false);
        container?.querySelector<HTMLElement>('[aria-expanded]')?.focus();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const options = Array.from(container?.querySelectorAll<HTMLElement>('[data-option]') ?? []);
      if (options.length === 0) return;
      e.preventDefault();
      const current = options.indexOf(document.activeElement as HTMLElement);
      const next = e.key === 'ArrowDown' ? current + 1 : (current < 0 ? options.length : current) - 1;
      options[(next + options.length) % options.length].focus();
    };

    document.addEventListener('mousedown', onLeave);
    document.addEventListener('focusin', onLeave);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onLeave);
      document.removeEventListener('focusin', onLeave);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return {
    ref,
    isOpen,
    toggle: () => setIsOpen((open) => !open),
    close: () => {
      setIsOpen(false);
      ref.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus();
    },
  };
}
