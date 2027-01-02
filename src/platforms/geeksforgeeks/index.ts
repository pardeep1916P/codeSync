import { PlatformAdapter, PlatformId } from '../types';

const GFG_SUBMIT_API_REGEX = /\/api\/latest\/problems\/([^/?#]+)\/submit\/compile(?:\/)?(?:[?#]|$)/i;
const GFG_RESULT_API_REGEX = /\/api\/latest\/problems\/submission\/submit\/result(?:\/)?(?:[?#]|$)/i;
const GFG_META_API_REGEX = /\/api\/latest\/problems\/([^/?#]+)\/metainfo(?:\/)?(?:[?#]|$)/i;
const GFG_PROBLEM_PAGE_REGEX = /\/problems\/([^/?#]+)/i;

export function parseGfgSubmitUrl(url: string): { slug: string } | null {
  if (!url) return null;
  const match = url.match(GFG_SUBMIT_API_REGEX);
  if (!match) return null;
  return { slug: decodeURIComponent(match[1]) };
}

export function parseGfgResultUrl(url: string): boolean {
  if (!url) return false;
  return GFG_RESULT_API_REGEX.test(url);
}

export function parseGfgMetaUrl(url: string): { slug: string } | null {
  if (!url) return null;
  const match = url.match(GFG_META_API_REGEX);
  if (!match) return null;
  return { slug: decodeURIComponent(match[1]) };
}

export function parseGfgProblemPageUrl(url: string): { slug: string } | null {
  if (!url) return null;
  const match = url.match(GFG_PROBLEM_PAGE_REGEX);
  if (!match) return null;
  return { slug: decodeURIComponent(match[1]) };
}

export interface GfgRequestPayload {
  code: string;
  lang: string;
  submissionId: string;
}

export function extractGfgRequestPayload(body: unknown): GfgRequestPayload {
  const empty: GfgRequestPayload = { code: '', lang: '', submissionId: '' };
  if (!body) return empty;

  const pick = (obj: Record<string, unknown>): GfgRequestPayload => ({
    code: String(obj.user_code ?? obj.code ?? obj.source_code ?? ''),
    lang: String(obj.language ?? obj.lang ?? obj.language_code ?? ''),
    submissionId: String(obj.submission_id ?? obj.submissionId ?? ''),
  });

  if (typeof body === 'string') {
    const trimmed = body.trim();
    if (!trimmed) return empty;
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') {
          return pick(parsed as Record<string, unknown>);
        }
      } catch {
        return empty;
      }
    }
    try {
      const params = new URLSearchParams(trimmed);
      return {
        code: params.get('user_code') || params.get('code') || params.get('source_code') || '',
        lang: params.get('language') || params.get('lang') || params.get('language_code') || '',
        submissionId: params.get('submission_id') || params.get('submissionId') || '',
      };
    } catch {
      return empty;
    }
  }

  if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
    return {
      code: body.get('user_code') || body.get('code') || body.get('source_code') || '',
      lang: body.get('language') || body.get('lang') || body.get('language_code') || '',
      submissionId: body.get('submission_id') || body.get('submissionId') || '',
    };
  }

  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    return {
      code: String(body.get('user_code') ?? body.get('code') ?? body.get('source_code') ?? ''),
      lang: String(body.get('language') ?? body.get('lang') ?? body.get('language_code') ?? ''),
      submissionId: String(body.get('submission_id') ?? body.get('submissionId') ?? ''),
    };
  }

  if (typeof body === 'object') {
    return pick(body as Record<string, unknown>);
  }

  return empty;
}

export class GeeksforGeeksAdapter implements PlatformAdapter {
  readonly id: PlatformId = 'geeksforgeeks';
  readonly name = 'GeeksforGeeks';
  readonly domainPatterns = [
    /geeksforgeeks\.org/i,
  ];

  matchesUrl(url: string): boolean {
    if (!url) return false;
    return this.domainPatterns.some(pattern => pattern.test(url));
  }

  getFileExtension(language: string): string {
    const lang = (language || '').toLowerCase().trim();
    if (lang.includes('cpp') || lang.includes('c++')) return 'cpp';
    if (lang.includes('csharp') || lang.includes('c#')) return 'cs';
    if (lang === 'c' || lang.startsWith('c ') || lang.includes('gcc') || lang.includes('clang')) return 'c';
    if (lang.includes('java') && !lang.includes('javascript')) return 'java';
    if (lang.includes('python') || lang.includes('pypy') || lang === 'py') return 'py';
    if (lang.includes('javascript') || lang.includes('node') || lang === 'js') return 'js';
    if (lang.includes('typescript') || lang === 'ts') return 'ts';
    if (lang.includes('rust') || lang === 'rs') return 'rs';
    if (lang.includes('golang') || lang === 'go') return 'go';
    if (lang.includes('kotlin') || lang === 'kt') return 'kt';
    if (lang.includes('swift')) return 'swift';
    if (lang.includes('ruby') || lang === 'rb') return 'rb';
    if (lang.includes('php')) return 'php';
    if (lang.includes('scala')) return 'scala';
    if (lang.includes('sql') || lang.includes('mysql') || lang.includes('oracle')) return 'sql';
    if (lang.includes('bash') || lang === 'sh') return 'sh';
    if (lang === 'r') return 'r';
    if (lang.includes('dart')) return 'dart';
    return 'txt';
  }

  /**
   * Maps GeeksforGeeks language identifiers to canonical names understood
   * by src/utils/languages.ts without modifying shared core utilities.
   */
  normalizeLanguage(language: string): string {
    const lang = (language || '').toLowerCase().trim();
    if (!lang) return 'txt';
    if (lang.includes('cpp') || lang.includes('c++')) return 'cpp';
    if (lang.includes('csharp') || lang.includes('c#')) return 'csharp';
    if (lang === 'c' || lang.startsWith('c ') || lang.includes('gcc')) return 'c';
    if (lang.includes('javascript') || lang.includes('node') || lang === 'js') return 'javascript';
    if (lang.includes('typescript') || lang === 'ts') return 'typescript';
    if (lang.includes('java')) return 'java';
    if (lang.includes('python3') || lang.includes('pypy3')) return 'python3';
    if (lang.includes('python') || lang.includes('pypy') || lang === 'py') return 'python';
    if (lang.includes('golang') || lang === 'go') return 'go';
    if (lang.includes('rust') || lang === 'rs') return 'rust';
    if (lang.includes('kotlin') || lang === 'kt') return 'kotlin';
    return lang;
  }

  normalizeDifficulty(rawDifficulty?: string): string {
    const raw = (rawDifficulty || '').toLowerCase().trim();
    if (raw.includes('school') || raw.includes('basic') || raw.includes('easy')) return 'Easy';
    if (raw.includes('medium')) return 'Medium';
    if (raw.includes('hard')) return 'Hard';
    return 'Medium';
  }
}
