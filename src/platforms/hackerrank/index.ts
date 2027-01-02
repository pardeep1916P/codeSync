import { PlatformAdapter, PlatformId } from '../types';

export interface HackerRankSubmissionUrlParts {
  contest: string;
  slug: string;
  submissionId?: string;
}

const SUBMISSION_API_REGEX = /\/rest\/contests\/([^/?#]+)\/challenges\/([^/?#]+)\/submissions(?:\/(\d+))?(?:[?#]|$)/i;
const CHALLENGE_PAGE_REGEX = /\/(?:contests\/([^/?#]+)\/)?challenges\/([^/?#]+)/i;

export function parseHackerRankSubmissionUrl(url: string): HackerRankSubmissionUrlParts | null {
  if (!url) return null;
  const match = url.match(SUBMISSION_API_REGEX);
  if (!match) return null;
  return {
    contest: decodeURIComponent(match[1]),
    slug: decodeURIComponent(match[2]),
    submissionId: match[3] || undefined,
  };
}

export function parseHackerRankChallengePageUrl(url: string): { contest: string; slug: string } | null {
  if (!url) return null;
  const match = url.match(CHALLENGE_PAGE_REGEX);
  if (!match) return null;
  return {
    contest: match[1] ? decodeURIComponent(match[1]) : 'master',
    slug: decodeURIComponent(match[2]),
  };
}

export class HackerRankAdapter implements PlatformAdapter {
  readonly id: PlatformId = 'hackerrank';
  readonly name = 'HackerRank';
  readonly domainPatterns = [
    /hackerrank\.com/i,
  ];

  matchesUrl(url: string): boolean {
    if (!url) return false;
    return this.domainPatterns.some(pattern => pattern.test(url));
  }

  getFileExtension(language: string): string {
    const lang = (language || '').toLowerCase().trim();
    const map: Record<string, string> = {
      'cpp': 'cpp',
      'cpp11': 'cpp',
      'cpp14': 'cpp',
      'cpp17': 'cpp',
      'cpp20': 'cpp',
      'c': 'c',
      'csharp': 'cs',
      'java': 'java',
      'java8': 'java',
      'java15': 'java',
      'java17': 'java',
      'java21': 'java',
      'python': 'py',
      'python3': 'py',
      'pypy': 'py',
      'pypy3': 'py',
      'javascript': 'js',
      'nodejs': 'js',
      'typescript': 'ts',
      'golang': 'go',
      'go': 'go',
      'ruby': 'rb',
      'swift': 'swift',
      'kotlin': 'kt',
      'rust': 'rs',
      'scala': 'scala',
      'php': 'php',
      'sql': 'sql',
      'mysql': 'sql',
      'oracle': 'sql',
      'tsql': 'sql',
      'db2': 'sql',
      'bash': 'sh',
      'r': 'r',
      'dart': 'dart',
      'haskell': 'hs',
      'clojure': 'clj',
      'elixir': 'ex',
      'erlang': 'erl',
    };
    return map[lang] || 'txt';
  }

  /**
   * Maps HackerRank language IDs (e.g. java15, cpp20, pypy3) to canonical names
   * recognized cleanly by shared language helpers in src/utils/languages.ts.
   */
  normalizeLanguage(language: string): string {
    const lang = (language || '').toLowerCase().trim();
    if (!lang) return 'txt';
    if (/^cpp\d*$/.test(lang)) return 'cpp';
    if (/^java\d*$/.test(lang)) return 'java';
    if (lang === 'pypy' || lang === 'pypy3' || lang === 'python3') return 'python3';
    if (lang === 'python') return 'python';
    if (lang === 'nodejs' || lang === 'javascript') return 'javascript';
    if (lang === 'golang' || lang === 'go') return 'go';
    if (lang === 'mysql' || lang === 'oracle' || lang === 'tsql' || lang === 'db2' || lang === 'sql') return 'sql';
    return lang;
  }

  normalizeDifficulty(rawDifficulty?: string): string {
    const raw = (rawDifficulty || '').toLowerCase().trim();
    if (raw === 'easy' || raw === 'basic') return 'Easy';
    if (raw === 'medium' || raw === 'intermediate') return 'Medium';
    if (raw === 'hard' || raw === 'advanced' || raw === 'expert') return 'Hard';
    return 'Medium';
  }
}
