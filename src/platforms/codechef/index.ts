import { PlatformAdapter, PlatformId } from '../types';

export interface CodeChefPageUrlParts {
  contestCode: string;
  problemCode: string;
}

const CC_COURSE_REGEX = /\/practice\/course\/[^/?#]+\/([^/?#]+)\/problems\/([^/?#]+)/i;
const CC_CONTEST_PROBLEM_REGEX = /\/([A-Z0-9_]+)\/(?:problems|submit)\/([A-Z0-9_]+)/i;
const CC_PROBLEM_OR_SUBMIT_REGEX = /\/(?:problems|submit)\/([A-Z0-9_]+)/i;

export function parseCodeChefPageUrl(url: string): CodeChefPageUrlParts | null {
  if (!url) return null;

  const courseMatch = url.match(CC_COURSE_REGEX);
  if (courseMatch) {
    return {
      contestCode: decodeURIComponent(courseMatch[1]),
      problemCode: decodeURIComponent(courseMatch[2]),
    };
  }

  const contestProbMatch = url.match(CC_CONTEST_PROBLEM_REGEX);
  if (contestProbMatch && contestProbMatch[1].toLowerCase() !== 'practice') {
    return {
      contestCode: decodeURIComponent(contestProbMatch[1]),
      problemCode: decodeURIComponent(contestProbMatch[2]),
    };
  }

  const simpleMatch = url.match(CC_PROBLEM_OR_SUBMIT_REGEX);
  if (simpleMatch) {
    return {
      contestCode: 'PRACTICE',
      problemCode: decodeURIComponent(simpleMatch[1]),
    };
  }

  return null;
}

export interface CodeChefSubmitPayload {
  code: string;
  lang: string;
  problemCode: string;
  contestCode: string;
}

export function extractCodeChefSubmitPayload(body: unknown): CodeChefSubmitPayload {
  const empty: CodeChefSubmitPayload = { code: '', lang: '', problemCode: '', contestCode: '' };
  if (!body) return empty;

  const pick = (obj: Record<string, unknown>): CodeChefSubmitPayload => ({
    code: String(obj.sourceCode ?? obj.source_code ?? obj.code ?? obj.program ?? ''),
    lang: String(obj.language ?? obj.lang ?? obj.language_id ?? ''),
    problemCode: String(obj.problemCode ?? obj.problem_code ?? ''),
    contestCode: String(obj.contestCode ?? obj.contest_code ?? ''),
  });

  if (typeof body === 'string') {
    const trimmed = body.trim();
    if (!trimmed) return empty;
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') return pick(parsed as Record<string, unknown>);
      } catch {
        return empty;
      }
    }
    try {
      const params = new URLSearchParams(trimmed);
      return {
        code: params.get('sourceCode') || params.get('source_code') || params.get('code') || params.get('program') || '',
        lang: params.get('language') || params.get('lang') || params.get('language_id') || '',
        problemCode: params.get('problemCode') || params.get('problem_code') || '',
        contestCode: params.get('contestCode') || params.get('contest_code') || '',
      };
    } catch {
      return empty;
    }
  }

  if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
    return {
      code: body.get('sourceCode') || body.get('source_code') || body.get('code') || body.get('program') || '',
      lang: body.get('language') || body.get('lang') || body.get('language_id') || '',
      problemCode: body.get('problemCode') || body.get('problem_code') || '',
      contestCode: body.get('contestCode') || body.get('contest_code') || '',
    };
  }

  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    return {
      code: String(body.get('sourceCode') ?? body.get('source_code') ?? body.get('code') ?? body.get('program') ?? ''),
      lang: String(body.get('language') ?? body.get('lang') ?? body.get('language_id') ?? ''),
      problemCode: String(body.get('problemCode') ?? body.get('problem_code') ?? ''),
      contestCode: String(body.get('contestCode') ?? body.get('contest_code') ?? ''),
    };
  }

  if (typeof body === 'object') return pick(body as Record<string, unknown>);
  return empty;
}

export class CodeChefAdapter implements PlatformAdapter {
  readonly id: PlatformId = 'codechef';
  readonly name = 'CodeChef';
  readonly domainPatterns = [
    /codechef\.com/i,
  ];

  matchesUrl(url: string): boolean {
    if (!url) return false;
    return this.domainPatterns.some(pattern => pattern.test(url));
  }

  getFileExtension(language: string): string {
    const lang = (language || '').toLowerCase().trim();
    if (lang.includes('c++') || lang.includes('g++') || lang.includes('clang++') || lang.includes('cpp')) return 'cpp';
    if (lang.includes('c#') || lang.includes('csharp')) return 'cs';
    if (lang === 'c' || lang.startsWith('c ') || lang.includes('gcc')) return 'c';
    if (lang.includes('java') && !lang.includes('javascript')) return 'java';
    if (lang.includes('python') || lang.includes('pyth') || lang.includes('py3') || lang.includes('pypy') || lang === 'py') return 'py';
    if (lang.includes('javascript') || lang.includes('node') || lang === 'js') return 'js';
    if (lang.includes('typescript') || lang === 'ts') return 'ts';
    if (lang.includes('rust') || lang === 'rs') return 'rs';
    if (lang.includes('golang') || /\bgo\b/.test(lang)) return 'go';
    if (lang.includes('kotlin') || lang === 'kt') return 'kt';
    if (lang.includes('swift')) return 'swift';
    if (lang.includes('ruby') || lang === 'rb') return 'rb';
    if (lang.includes('php')) return 'php';
    if (lang.includes('sql')) return 'sql';
    return 'txt';
  }

  /**
   * Maps CodeChef language labels (e.g. "PYTH 3", "C++17", "JAVA") to canonical
   * identifiers understood by src/utils/languages.ts.
   */
  normalizeLanguage(language: string): string {
    const lang = (language || '').toLowerCase().trim();
    if (!lang) return 'txt';
    if (lang.includes('c++') || lang.includes('g++') || lang.includes('clang++') || lang.includes('cpp')) return 'cpp';
    if (lang.includes('c#') || lang.includes('csharp')) return 'csharp';
    if (lang === 'c' || lang.startsWith('c ') || lang.includes('gcc')) return 'c';
    if (lang.includes('javascript') || lang.includes('node') || lang === 'js') return 'javascript';
    if (lang.includes('typescript') || lang === 'ts') return 'typescript';
    if (lang.includes('java')) return 'java';
    if (lang.includes('pyth 3') || lang.includes('py3') || lang.includes('python3') || lang.includes('python 3') || lang.includes('pypy3') || lang.includes('pypy 3')) return 'python3';
    if (lang.includes('python') || lang.includes('pyth') || lang.includes('pypy') || lang === 'py') return 'python';
    if (lang.includes('rust') || lang === 'rs') return 'rust';
    if (lang.includes('golang') || /\bgo\b/.test(lang)) return 'go';
    if (lang.includes('kotlin') || lang === 'kt') return 'kotlin';
    if (lang.includes('swift')) return 'swift';
    if (lang.includes('ruby') || lang === 'rb') return 'ruby';
    if (lang.includes('php')) return 'php';
    if (lang.includes('sql')) return 'sql';
    return lang;
  }

  normalizeDifficulty(difficultyOrRating?: number | string): string {
    if (typeof difficultyOrRating === 'number') {
      if (difficultyOrRating < 1400) return 'Easy';
      if (difficultyOrRating <= 1800) return 'Medium';
      return 'Hard';
    }
    if (typeof difficultyOrRating === 'string') {
      const lower = difficultyOrRating.toLowerCase().trim();
      if (lower.includes('school') || lower.includes('beginner') || lower.includes('easy')) return 'Easy';
      if (lower.includes('medium')) return 'Medium';
      if (lower.includes('hard') || lower.includes('challenge')) return 'Hard';
      const numMatch = lower.match(/\d{3,4}/);
      if (numMatch) {
        const num = parseInt(numMatch[0], 10);
        if (!isNaN(num)) {
          if (num < 1400) return 'Easy';
          if (num <= 1800) return 'Medium';
          return 'Hard';
        }
      }
    }
    return 'Medium';
  }
}
