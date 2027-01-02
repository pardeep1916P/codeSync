// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import {
  CodeforcesAdapter,
  getCodeforcesHandle,
  parseCodeforcesProblemPage,
  parseCodeforcesProblemUrl,
  parseCodeforcesStatusRows,
  parseCodeforcesSubmissionUrl,
  parseCodeforcesSubmitForm,
  parseCodeforcesTime,
} from '../codeforces';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

describe('Codeforces URL parsing', () => {
  it.each([
    ['https://codeforces.com/contest/2301/problem/F', '2301', 'F'],
    ['https://codeforces.com/problemset/problem/4/a', '4', 'A'],
    ['https://codeforces.com/gym/104114/problem/B1?x=1', '104114', 'B1'],
    ['/group/abc/contest/99/problem/C', '99', 'C'],
    ['/problemsets/acmsguru/problem/99999/100', '99999', '100'],
  ])('reads the problem from %s', (url, contestId, index) => {
    expect(parseCodeforcesProblemUrl(url)).toEqual({ contestId, index });
  });

  it.each([
    ['https://codeforces.com/contest/2301/submission/404022943', '2301', '404022943'],
    ['https://codeforces.com/problemset/submission/4/404319267', '4', '404319267'],
    ['https://codeforces.com/gym/104114/submission/7', '104114', '7'],
  ])('reads the submission from %s', (url, contestId, submissionId) => {
    expect(parseCodeforcesSubmissionUrl(url)).toEqual({ contestId, submissionId });
  });

  it('returns null for unrelated pages', () => {
    expect(parseCodeforcesProblemUrl('https://codeforces.com/contests')).toBeNull();
    expect(parseCodeforcesSubmissionUrl('https://codeforces.com/problemset/status')).toBeNull();
  });
});

describe('parseCodeforcesTime', () => {
  it('applies the printed UTC offset', () => {
    expect(parseCodeforcesTime('Jan/02/2027 00:39', 'UTC+5.5')).toBe(Date.UTC(2027, 0, 1, 19, 9));
    expect(parseCodeforcesTime('02.01.2027 00:39', 'UTC-3')).toBe(Date.UTC(2027, 0, 2, 3, 39));
    expect(parseCodeforcesTime('Jan/02/2027 00:39UTC')).toBe(Date.UTC(2027, 0, 2, 0, 39));
  });

  it('refuses ambiguous or malformed times', () => {
    expect(parseCodeforcesTime('Jan/02/2027 00:39')).toBeNull();
    expect(parseCodeforcesTime('yesterday', 'UTC+3')).toBeNull();
  });
});

describe('parseCodeforcesStatusRows', () => {
  const row = (id: string, handle: string, verdictCell: string) => `
    <tr data-submission-id="${id}">
      <td class="id-cell left"><a class="view-source" href="/problemset/submission/2301/${id}" submissionid="${id}">${id}</a></td>
      <td class="status-small">Jan/02/2027 00:39<sup class="tz-superscript" title="timezone offset">UTC+5.5</sup></td>
      <td class="status-party-cell"><a href="/profile/${handle}" class="rated-user">${handle}</a></td>
      <td class="status-small" data-problemid="4607663"><a href="/problemset/problem/2301/B">
          2301B - Eating Contest
      </a></td>
      <td>
        C++17 (GCC 7-32)
      </td>
      <td class="status-cell status-small status-verdict-cell" submissionid="${id}">${verdictCell}</td>
    </tr>`;

  it('accepts by verdict attribute, whatever the site prints for it', () => {
    const doc = parse(`<table>
      ${row('1', 'alice', '<span class="submissionVerdictWrapper" submissionverdict="OK"><span class="verdict-accepted">Happy New Year!</span></span>')}
      ${row('2', 'alice', '<span class="submissionVerdictWrapper" submissionverdict="WRONG_ANSWER"><span class="verdict-rejected">Wrong answer on test 2</span></span>')}
      ${row('3', 'bob', 'In queue')}
      ${row('4', 'bob', '<span class="verdict-accepted">Accepted</span>')}
    </table>`);

    const rows = parseCodeforcesStatusRows(doc);
    expect(rows.map((r) => r.accepted)).toEqual([true, false, false, true]);
    expect(rows[0]).toMatchObject({
      submissionId: '1',
      contestId: '2301',
      index: 'B',
      problemName: 'Eating Contest',
      language: 'C++17 (GCC 7-32)',
      handles: ['alice'],
      timestampMs: Date.UTC(2027, 0, 1, 19, 9),
    });
  });
});

describe('getCodeforcesHandle', () => {
  it('reads the handle from the header and ignores other profile links', () => {
    expect(getCodeforcesHandle(parse('<div class="lang-chooser"><a href="/profile/alice">alice</a> | <a href="/x/logout">Logout</a></div>'))).toBe('alice');
    expect(getCodeforcesHandle(parse('<div class="lang-chooser"><a href="/enter">Enter</a></div><a href="/profile/bob">bob</a>'))).toBeNull();
  });
});

describe('parseCodeforcesSubmitForm', () => {
  const form = (fields: Record<string, string | File>) => {
    const data = new FormData();
    Object.entries(fields).forEach(([key, value]) => data.append(key, value));
    return data;
  };

  it('reads source and problem from each kind of submit page', () => {
    expect(parseCodeforcesSubmitForm(
      form({ programTypeId: '89', source: 'int main(){}', submittedProblemCode: '4a' }),
      'https://codeforces.com/problemset/submit'
    )).toEqual({ code: 'int main(){}', file: null, problem: { contestId: '4', index: 'A' } });

    expect(parseCodeforcesSubmitForm(
      form({ programTypeId: '89', source: 'x', submittedProblemIndex: 'C2' }),
      'https://codeforces.com/contest/2301/submit'
    )?.problem).toEqual({ contestId: '2301', index: 'C2' });

    expect(parseCodeforcesSubmitForm(
      form({ programTypeId: '89', source: 'x' }),
      'https://codeforces.com/contest/2301/problem/F'
    )?.problem).toEqual({ contestId: '2301', index: 'F' });
  });

  it('supports file uploads', () => {
    const file = new File(['print(1)'], 'a.py');
    expect(parseCodeforcesSubmitForm(
      form({ programTypeId: '31', source: '', sourceFile: file, submittedProblemCode: '4A' }),
      'https://codeforces.com/problemset/submit'
    )?.file?.size).toBe(8);
  });

  it('ignores other forms and empty submissions', () => {
    expect(parseCodeforcesSubmitForm(form({ query: 'dp' }), 'https://codeforces.com/')).toBeNull();
    expect(parseCodeforcesSubmitForm(form({ programTypeId: '89', source: ' ' }), 'https://codeforces.com/')).toBeNull();
  });
});

describe('parseCodeforcesProblemPage', () => {
  const page = parse(`
    <div id="sidebar"><table class="rtable"><tr><th><a href="/contest/2301">Codeforces Round 900 (Div. 3)</a></th></tr></table></div>
    <span class="tag-box"> dp </span><span class="tag-box" title="Difficulty"> *2200 </span>
    <div class="problem-statement"><div class="header"><div class="title">F. Prefix Pandemonium</div><div class="time-limit"><div class="property-title">time limit per test</div>2 seconds</div></div><div><p>Given $$$n$$$ and <span class="tex-font-style-bf">non-empty</span> arrays, <span class="tex-font-style-tt">YES</span> if a &lt;b&gt;.</p><p>$$$$$$a_i = b_i$$$$$$</p><ul> <li> first $$$k$$$. </li><li> second </li></ul></div><div class="input-specification"><div class="section-title">Input</div><p>One line.</p></div><div class="sample-tests"><div class="section-title">Example</div><div class="sample-test"><div class="input"><div class="title">Input</div><pre><div class="test-example-line">2</div><div class="test-example-line">  1 1</div></pre></div><div class="output"><div class="title">Output</div><pre>YES<br>NO<br></pre></div></div></div></div>`);

  it('extracts metadata', () => {
    expect(parseCodeforcesProblemPage(page)).toMatchObject({
      title: 'Prefix Pandemonium',
      tags: ['dp'],
      rating: 2200,
      contestName: 'Codeforces Round 900 (Div. 3)',
    });
  });

  it('converts the statement to GitHub Markdown', () => {
    expect(parseCodeforcesProblemPage(page)?.description).toBe([
      '- **Time limit per test:** 2 seconds',
      '',
      'Given $n$ and **non-empty** arrays, `YES` if a \\<b>.',
      '',
      '$$a_i = b_i$$',
      '',
      '- first $k$.',
      '- second',
      '',
      '### Input',
      '',
      'One line.',
      '',
      '### Example',
      '',
      '**Input**',
      '',
      '```',
      '2',
      '  1 1',
      '```',
      '',
      '**Output**',
      '',
      '```',
      'YES',
      'NO',
      '```',
    ].join('\n'));
  });

  it('returns null when there is no statement', () => {
    expect(parseCodeforcesProblemPage(parse('<title>Just a moment...</title>'))).toBeNull();
  });
});

describe('CodeforcesAdapter languages', () => {
  const adapter = new CodeforcesAdapter();
  it.each([
    ['C++23 (GCC 14-64, msys2)', 'cpp', 'cpp'],
    ['GNU G++17 7.3.2', 'cpp', 'cpp'],
    ['GNU C11', 'c', 'c'],
    ['C# 13', 'csharp', 'cs'],
    ['JavaScript V8 4.8.0', 'javascript', 'js'],
    ['Node.js 15.8.0 (64bit)', 'javascript', 'js'],
    ['Java 21', 'java', 'java'],
    ['PyPy 3-64', 'python3', 'py'],
    ['Python 2', 'python', 'py'],
    ['Rust 2021', 'rust', 'rs'],
    ['Go 1.22.2', 'go', 'go'],
    ['Kotlin 1.9', 'kotlin', 'kt'],
    ['PascalABC.NET', 'pascal', 'pas'],
    ['Haskell', 'haskell', 'hs'],
    ['D', 'd', 'd'],
  ])('%s', (label, language, extension) => {
    expect(adapter.normalizeLanguage(label)).toBe(language);
    expect(adapter.getFileExtension(label)).toBe(extension);
  });

  it('derives difficulty from the contest when the problem is unrated', () => {
    expect(adapter.normalizeDifficulty('Codeforces Round 900 (Div. 3)')).toBe('Easy');
    expect(adapter.normalizeDifficulty('Educational Codeforces Round 170 (Rated for Div. 2)')).toBe('Medium');
    expect(adapter.normalizeDifficulty('*2200')).toBe('Hard');
  });
});
