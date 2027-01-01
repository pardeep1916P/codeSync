import { PlatformAdapter, PlatformId } from '../types';

export * from './parser';
export * from './client';

/** Ordered: more specific names first ("JavaScript" before "Java", "C++"/"C#" before "C"). */
const LANGUAGES: [pattern: RegExp, language: string, extension: string][] = [
  [/c\+\+|g\+\+|cpp/, 'cpp', 'cpp'],
  [/c#|csharp/, 'csharp', 'cs'],
  [/f#|fsharp/, 'fsharp', 'fs'],
  [/typescript|^ts$/, 'typescript', 'ts'],
  [/javascript|node|^js$/, 'javascript', 'js'],
  [/java/, 'java', 'java'],
  [/kotlin|^kt$/, 'kotlin', 'kt'],
  [/(python|pypy)\s*2/, 'python', 'py'],
  [/python|pypy|^py/, 'python3', 'py'],
  [/rust|^rs$/, 'rust', 'rs'],
  [/golang|^go\b/, 'go', 'go'],
  [/haskell|^hs$/, 'haskell', 'hs'],
  [/ruby|^rb$/, 'ruby', 'rb'],
  [/php/, 'php', 'php'],
  [/\bscala/, 'scala', 'scala'],
  [/ocaml/, 'ocaml', 'ml'],
  [/perl/, 'perl', 'pl'],
  [/delphi|pascal|fpc/, 'pascal', 'pas'],
  [/^d\b/, 'd', 'd'],
  [/^(gnu\s+)?c\d*\b|gcc/, 'c', 'c'],
];

export class CodeforcesAdapter implements PlatformAdapter {
  readonly id: PlatformId = 'codeforces';
  readonly name = 'Codeforces';
  readonly domainPatterns = [
    /codeforces\.com/i,
    /codeforces\.net/i,
  ];

  matchesUrl(url: string): boolean {
    if (!url) return false;
    return this.domainPatterns.some(pattern => pattern.test(url));
  }

  getFileExtension(language: string): string {
    const lang = (language || '').toLowerCase().trim();
    return LANGUAGES.find(([pattern]) => pattern.test(lang))?.[2] || 'txt';
  }

  /**
   * Maps Codeforces compiler labels (e.g. "C++23 (GCC 14-64, msys2)") to the canonical
   * identifiers understood by src/utils/languages.ts.
   */
  normalizeLanguage(language: string): string {
    const lang = (language || '').toLowerCase().trim();
    return LANGUAGES.find(([pattern]) => pattern.test(lang))?.[1] || lang || 'txt';
  }

  normalizeDifficulty(rating?: number | string): string {
    if (typeof rating === 'number') {
      if (rating < 1400) return 'Easy';
      if (rating <= 1800) return 'Medium';
      return 'Hard';
    }
    if (typeof rating === 'string') {
      const trimmed = rating.trim();
      if (/^\*?\d+$/.test(trimmed)) return this.normalizeDifficulty(parseInt(trimmed.replace('*', ''), 10));
      const lower = trimmed.toLowerCase();
      if (lower.includes('div. 3') || lower.includes('div. 4') || lower.includes('easy')) return 'Easy';
      if (lower.includes('div. 2') || lower.includes('medium')) return 'Medium';
      if (lower.includes('div. 1') || lower.includes('hard')) return 'Hard';
    }
    return 'Medium';
  }
}
