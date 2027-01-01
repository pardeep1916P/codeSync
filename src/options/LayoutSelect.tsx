import React from 'react';
import { Theme, tint } from '../styles/themes';
import { FolderLayout } from '../storage';
import { ChevronIcon } from '../components/Icons';
import { usePopover } from '../components/hooks';

interface LayoutOption {
  id: FolderLayout;
  name: string;
  template: string;
  description: string;
}

const LAYOUT_OPTIONS: LayoutOption[] = [
  {
    id: 'flat',
    name: 'Flat Root',
    template: '{problem_slug}/',
    description: 'Saves problems directly in the repository root (e.g. two-sum/)',
  },
  {
    id: 'platform',
    name: 'Platform Namespaced',
    template: '{platform}/{problem_slug}/',
    description: 'Organizes solutions under platform folders (e.g. leetcode/two-sum/)',
  },
  {
    id: 'difficulty',
    name: 'Difficulty Grouped',
    template: '{platform}/{difficulty}/{problem_slug}/',
    description: 'Groups solutions by platform and difficulty (e.g. leetcode/Easy/two-sum/)',
  },
];

interface LayoutSelectProps {
  value: FolderLayout;
  onSelect: (id: FolderLayout, name: string) => void;
  activeTheme: Theme;
}

export const LayoutSelect: React.FC<LayoutSelectProps> = ({ value, onSelect, activeTheme }) => {
  const { ref, isOpen, toggle, close } = usePopover();
  const selected = LAYOUT_OPTIONS.find((o) => o.id === value) ?? LAYOUT_OPTIONS[2];

  const template = (option: LayoutOption) => (
    <code
      className="text-[10px] px-1.5 py-0.5 rounded border font-mono break-all"
      style={{ borderColor: activeTheme.border, color: activeTheme.accent }}
    >
      {option.template}
    </code>
  );

  return (
    <div className="relative w-full max-w-md" ref={ref}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={`Repository layout: ${selected.name}`}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 border rounded-xl text-xs font-semibold text-left hover-tint"
        style={{ backgroundColor: activeTheme.inputBg, borderColor: activeTheme.border, color: activeTheme.textHighlight }}
      >
        <span className="font-bold flex flex-wrap items-center gap-2 min-w-0">
          {selected.name}
          {template(selected)}
        </span>
        <ChevronIcon isOpen={isOpen} />
      </button>

      {isOpen && (
        <div
          data-popover
          className="absolute left-0 right-0 mt-1.5 border rounded-xl shadow-2xl z-50 py-1"
          style={{ backgroundColor: activeTheme.bg, borderColor: activeTheme.border }}
        >
          {LAYOUT_OPTIONS.map((option) => {
            const isSelected = option.id === selected.id;
            return (
              <button
                key={option.id}
                type="button"
                data-option
                aria-pressed={isSelected}
                onClick={() => {
                  close();
                  if (!isSelected) onSelect(option.id, option.name);
                }}
                className="w-full flex flex-col items-start gap-1 px-3.5 py-2.5 text-left text-xs font-semibold border-b last:border-b-0 hover-tint focus-inset"
                style={{
                  borderColor: tint(12),
                  color: isSelected ? activeTheme.textHighlight : activeTheme.text,
                  backgroundColor: isSelected ? tint(8) : 'transparent',
                }}
              >
                <span className="flex flex-wrap items-center justify-between gap-2 w-full">
                  <span className="font-bold">{option.name}</span>
                  {template(option)}
                </span>
                <span className="text-[10px] font-normal leading-relaxed opacity-80">{option.description}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
