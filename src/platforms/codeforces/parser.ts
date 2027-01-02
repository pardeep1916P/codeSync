/**
 * Pure Codeforces parsing helpers.
 *
 * Everything here works on URLs, FormData or an already loaded Document, so it can be
 * unit tested without a browser. Network access lives in `client.ts`.
 */

export interface CodeforcesProblemRef {
  contestId: string;
  index: string;
}

export interface CodeforcesSubmissionRef {
  contestId: string;
  submissionId: string;
}

/** A row of a Codeforces status table ("My submissions", "Status", ...). */
export interface CodeforcesStatusRow extends CodeforcesProblemRef {
  submissionId: string;
  problemName: string;
  language: string;
  accepted: boolean;
  handles: string[];
  timestampMs: number | null;
  problemPath: string;
}

export interface CodeforcesProblemPage {
  title: string;
  description: string;
  tags: string[];
  rating: number | null;
  contestName: string;
  /** Read from the sidebar, which also covers private groups that the API does not know */
  isContestRunning: boolean;
}

/** Source captured from the submit form at the moment the user submits it. */
export interface CodeforcesSubmitForm {
  code: string;
  file: File | null;
  problem: CodeforcesProblemRef | null;
}

// /contest/1/problem/A, /gym/1/problem/A, /group/x/contest/1/problem/A
const CONTEST_PROBLEM_REGEX = /\/(?:contest|gym)\/(\d+)\/problem\/([A-Za-z0-9]+)/i;
// /problemset/problem/1/A, /problemsets/acmsguru/problem/99999/100
const PROBLEMSET_PROBLEM_REGEX = /\/problemsets?\/(?:[a-z]+\/)?problem\/(\d+)\/([A-Za-z0-9]+)/i;
// /contest/1/submission/2, /gym/1/submission/2, /problemset/submission/1/2
const SUBMISSION_REGEX = /\/(?:(?:contest|gym)\/(\d+)\/submission|problemset\/submission\/(\d+))\/(\d+)/i;
const CONTEST_REGEX = /\/(?:contest|gym)\/(\d+)/i;
const PROFILE_REGEX = /\/profile\/([^/?#]+)/i;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function parseCodeforcesProblemUrl(url: string): CodeforcesProblemRef | null {
  const match = (url || '').match(CONTEST_PROBLEM_REGEX) || (url || '').match(PROBLEMSET_PROBLEM_REGEX);
  return match ? { contestId: match[1], index: match[2].toUpperCase() } : null;
}

export function parseCodeforcesSubmissionUrl(url: string): CodeforcesSubmissionRef | null {
  const match = (url || '').match(SUBMISSION_REGEX);
  return match ? { contestId: match[1] || match[2], submissionId: match[3] } : null;
}

/**
 * Codeforces prints the viewer's UTC offset next to every time, e.g.
 * `Jan/02/2027 00:39` + `UTC+5.5` (or `02.01.2027 00:39` in the Russian locale).
 */
export function parseCodeforcesTime(text: string, offset = ''): number | null {
  const en = text.match(/([A-Za-z]{3})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/);
  const ru = text.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})/);

  let utc: number;
  if (en) {
    const month = MONTHS.indexOf(en[1].toLowerCase());
    if (month < 0) return null;
    utc = Date.UTC(+en[3], month, +en[2], +en[4], +en[5]);
  } else if (ru) {
    utc = Date.UTC(+ru[3], +ru[2] - 1, +ru[1], +ru[4], +ru[5]);
  } else {
    return null;
  }

  const offsetMatch = (offset || text).match(/UTC\s*([+-]\d+(?:\.\d+)?)?/i);
  if (!offsetMatch) return null; // Without an offset the time is ambiguous
  return utc - parseFloat(offsetMatch[1] || '0') * 3_600_000;
}

/** Handle of the logged-in user, read from the page header. Null when signed out. */
export function getCodeforcesHandle(doc: Document): string | null {
  const link = doc.querySelector('.lang-chooser a[href*="/profile/"]');
  const match = link?.getAttribute('href')?.match(PROFILE_REGEX);
  return match ? decodeURIComponent(match[1]) : null;
}

export function getCodeforcesCsrfToken(doc: Document): string {
  return doc.querySelector('meta[name="X-Csrf-Token"]')?.getAttribute('content')
    || doc.querySelector('.csrf-token[data-csrf]')?.getAttribute('data-csrf')
    || '';
}

function textOf(el: Element | null | undefined): string {
  return (el?.textContent || '').replace(/\s+/g, ' ').trim();
}

export function parseCodeforcesStatusRows(doc: Document): CodeforcesStatusRow[] {
  const rows: CodeforcesStatusRow[] = [];

  doc.querySelectorAll('tr[data-submission-id]').forEach((row) => {
    const submissionId = row.getAttribute('data-submission-id') || '';
    const problemLink = row.querySelector('a[href*="/problem/"]');
    const problemPath = problemLink?.getAttribute('href') || '';
    const ref = parseCodeforcesProblemUrl(problemPath);
    if (!/^\d+$/.test(submissionId) || !ref) return;

    // The verdict text is unreliable (localized, and replaced by greetings on holidays), so
    // rely on the verdict attribute and only fall back to the CSS class.
    const verdictCell = row.querySelector('.status-verdict-cell');
    const verdict = verdictCell?.querySelector('[submissionverdict]')?.getAttribute('submissionverdict');
    const accepted = verdict ? verdict === 'OK' : Boolean(verdictCell?.querySelector('.verdict-accepted'));

    const handles = Array.from(row.querySelectorAll('.status-party-cell a[href*="/profile/"]'))
      .map((a) => a.getAttribute('href')?.match(PROFILE_REGEX)?.[1] || '')
      .filter(Boolean)
      .map((handle) => decodeURIComponent(handle));

    const offsetEl = row.querySelector('sup[title="timezone offset"], .tz-superscript');

    rows.push({
      ...ref,
      submissionId,
      problemPath,
      problemName: textOf(problemLink).replace(/^\d*[A-Z]\d*\s+-\s+/, ''),
      language: textOf(problemLink?.closest('td')?.nextElementSibling),
      accepted,
      handles,
      timestampMs: parseCodeforcesTime(textOf(offsetEl?.closest('td')), textOf(offsetEl)),
    });
  });

  return rows;
}

/** Source shown on a submission page. */
export function parseCodeforcesSourceElement(doc: Document): string {
  return doc.querySelector('#program-source-text')?.textContent || '';
}

/** Reads the fields Codeforces sends when a solution is submitted. Null for unrelated forms. */
export function parseCodeforcesSubmitForm(data: FormData, pageUrl: string): CodeforcesSubmitForm | null {
  if (!data.has('programTypeId')) return null;

  const source = data.get('source');
  const upload = data.get('sourceFile');
  const code = typeof source === 'string' ? source : '';
  const file = upload && typeof upload !== 'string' && upload.size > 0 ? upload : null;
  if (!code.trim() && !file) return null;

  const problemCode = String(data.get('submittedProblemCode') || '').trim().match(/^(\d+)([A-Za-z]\d*)$/);
  const index = String(data.get('submittedProblemIndex') || '').trim();
  const contestId = String(data.get('contestId') || '').trim() || pageUrl.match(CONTEST_REGEX)?.[1] || '';

  let problem: CodeforcesProblemRef | null = null;
  if (problemCode) {
    problem = { contestId: problemCode[1], index: problemCode[2].toUpperCase() };
  } else if (contestId && index) {
    problem = { contestId, index: index.toUpperCase() };
  } else {
    problem = parseCodeforcesProblemUrl(pageUrl);
  }

  return { code, file, problem };
}

// ── Problem statement → Markdown ─────────────────────────────────────────────

/** Codeforces delimits inline math with `$$$` and display math with `$$$$$$`. */
function convertText(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .split(/(\${6}.*?\${6}|\${3}.*?\${3})/)
    .map((part) => {
      if (part.startsWith('$$$$$$') && part.length >= 12) return `\n\n$$${part.slice(6, -6).trim()}$$\n\n`;
      if (part.startsWith('$$$') && part.length >= 6) return `$${part.slice(3, -3).trim()}$`;
      return part.replace(/<(?=[a-z/!])/gi, '\\<');
    })
    .join('');
}

function preformattedText(pre: Element): string {
  const lines = pre.querySelectorAll('.test-example-line');
  if (lines.length > 0) {
    return Array.from(lines).map((line) => line.textContent || '').join('\n');
  }
  const read = (node: Node): string => {
    if (node.nodeType === 3) return node.nodeValue || '';
    if (node.nodeName.toUpperCase() === 'BR') return '\n';
    return Array.from(node.childNodes).map(read).join('');
  };
  return read(pre);
}

function wrap(content: string, marker: string): string {
  const inner = content.trim();
  if (!inner) return content;
  const lead = content.startsWith(' ') ? ' ' : '';
  const trail = content.endsWith(' ') ? ' ' : '';
  return `${lead}${marker}${inner}${marker}${trail}`;
}

function toMarkdown(node: Node, baseUrl: string): string {
  if (node.nodeType === 3) return convertText(node.nodeValue || '');
  if (node.nodeType !== 1) return '';

  const el = node as Element;
  const children = () => Array.from(el.childNodes).map((child) => toMarkdown(child, baseUrl)).join('');
  const has = (name: string) => el.classList.contains(name);

  if (has('header')) {
    const limits = Array.from(el.children)
      .filter((child) => !child.classList.contains('title'))
      .map((child) => {
        const label = textOf(child.querySelector('.property-title'));
        const value = textOf(child).slice(label.length).trim();
        return label && value ? `- **${label.charAt(0).toUpperCase()}${label.slice(1)}:** ${value}` : '';
      })
      .filter(Boolean);
    return `${limits.join('\n')}\n\n`;
  }
  if (has('section-title')) return `\n\n### ${textOf(el)}\n\n`;
  if (has('title')) return `\n\n**${textOf(el)}**\n`;
  if (has('tex-font-style-tt')) return wrap(textOf(el), '`');
  if (has('tex-font-style-bf')) return wrap(children(), '**');
  if (has('tex-font-style-it')) return wrap(children(), '_');

  switch (el.tagName.toUpperCase()) {
    case 'SCRIPT':
    case 'STYLE':
      return '';
    case 'BR':
      return '\n';
    case 'PRE':
      return `\n\`\`\`\n${preformattedText(el).replace(/\n+$/, '')}\n\`\`\`\n\n`;
    case 'CODE':
      return wrap(textOf(el), '`');
    case 'B':
    case 'STRONG':
      return wrap(children(), '**');
    case 'I':
    case 'EM':
      return wrap(children(), '_');
    case 'SUP':
      return `<sup>${children()}</sup>`;
    case 'SUB':
      return `<sub>${children()}</sub>`;
    case 'IMG': {
      const src = el.getAttribute('src');
      return src ? `![${el.getAttribute('alt') || 'image'}](${new URL(src, baseUrl).href})` : '';
    }
    case 'A': {
      const href = el.getAttribute('href');
      const label = children().trim();
      return href && label ? `[${label}](${new URL(href, baseUrl).href})` : label;
    }
    case 'UL':
    case 'OL': {
      const ordered = el.tagName.toUpperCase() === 'OL';
      const items = Array.from(el.children).map((item, i) =>
        `${ordered ? `${i + 1}.` : '-'} ${toMarkdown(item, baseUrl).trim().replace(/\n+/g, '\n  ')}`);
      return `\n\n${items.join('\n')}\n\n`;
    }
    case 'P':
    case 'DIV':
    case 'CENTER':
      return `\n\n${children()}\n\n`;
    default:
      return children();
  }
}

export function codeforcesStatementToMarkdown(statement: Element, baseUrl = 'https://codeforces.com'): string {
  // Keep code blocks byte-exact: only tidy whitespace outside of them
  return toMarkdown(statement, baseUrl)
    .split(/(```\n[\s\S]*?\n```)/)
    .map((part) => part.startsWith('```')
      ? part
      : part.replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+(?![-\d ])/g, '\n').replace(/\n{3,}/g, '\n\n'))
    .join('')
    .trim();
}

export function parseCodeforcesProblemPage(doc: Document, baseUrl?: string): CodeforcesProblemPage | null {
  const statement = doc.querySelector('.problem-statement');
  if (!statement) return null;

  const tags: string[] = [];
  let rating: number | null = null;
  doc.querySelectorAll('.tag-box').forEach((el) => {
    const tag = textOf(el);
    const ratingMatch = tag.match(/^\*(\d+)$/);
    if (ratingMatch) {
      rating = parseInt(ratingMatch[1], 10);
    } else if (tag && !tag.startsWith('*')) {
      tags.push(tag);
    }
  });

  return {
    title: textOf(statement.querySelector('.header .title')).replace(/^[A-Za-z0-9]+\.\s*/, ''),
    description: codeforcesStatementToMarkdown(statement, baseUrl),
    tags,
    rating,
    contestName: textOf(doc.querySelector('#sidebar .rtable th a')),
    isContestRunning: /running|testing|ид[её]т|тестиров/i.test(textOf(doc.querySelector('#sidebar .contest-state-phase'))),
  };
}
