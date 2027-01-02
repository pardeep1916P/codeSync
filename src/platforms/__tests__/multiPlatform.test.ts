import { describe, it, expect } from 'vitest';
import { CodeforcesAdapter } from '../codeforces';
import {
  CodeChefAdapter,
  parseCodeChefPageUrl,
  extractCodeChefSubmitPayload,
} from '../codechef';
import {
  HackerRankAdapter,
  parseHackerRankSubmissionUrl,
  parseHackerRankChallengePageUrl,
} from '../hackerrank';
import {
  GeeksforGeeksAdapter,
  parseGfgSubmitUrl,
  parseGfgResultUrl,
  parseGfgMetaUrl,
  parseGfgProblemPageUrl,
  extractGfgRequestPayload,
} from '../geeksforgeeks';
import { getPlatformForUrl, getAllPlatforms } from '../registry';

describe('Multi-Platform Integration & Normalization', () => {
  const codeforces = new CodeforcesAdapter();
  const codechef = new CodeChefAdapter();
  const hackerrank = new HackerRankAdapter();
  const gfg = new GeeksforGeeksAdapter();

  describe('CodeforcesAdapter', () => {
    it('matches Codeforces domains correctly', () => {
      expect(codeforces.matchesUrl('https://codeforces.com/contest/1234/problem/A')).toBe(true);
      expect(codeforces.matchesUrl('https://codeforces.net/problemset/problem/1234/B')).toBe(true);
      expect(codeforces.matchesUrl('https://leetcode.com/problems/two-sum')).toBe(false);
    });

    it('normalizes ratings and division strings to standardized difficulties', () => {
      expect(codeforces.normalizeDifficulty(800)).toBe('Easy');
      expect(codeforces.normalizeDifficulty(1350)).toBe('Easy');
      expect(codeforces.normalizeDifficulty(1400)).toBe('Medium');
      expect(codeforces.normalizeDifficulty(1750)).toBe('Medium');
      expect(codeforces.normalizeDifficulty(1900)).toBe('Hard');
      expect(codeforces.normalizeDifficulty(2400)).toBe('Hard');

      // String division tests
      expect(codeforces.normalizeDifficulty('Div. 3')).toBe('Easy');
      expect(codeforces.normalizeDifficulty('Div. 4')).toBe('Easy');
      expect(codeforces.normalizeDifficulty('Div. 2')).toBe('Medium');
      expect(codeforces.normalizeDifficulty('Div. 1')).toBe('Hard');
    });

    it('maps programming language names to proper file extensions', () => {
      expect(codeforces.getFileExtension('GNU C++20 (64)')).toBe('cpp');
      expect(codeforces.getFileExtension('Python 3.8.10')).toBe('py');
      expect(codeforces.getFileExtension('PyPy 3')).toBe('py');
      expect(codeforces.getFileExtension('Java 17 64bit')).toBe('java');
      expect(codeforces.getFileExtension('Rust 2021')).toBe('rs');
      expect(codeforces.getFileExtension('Go 1.19')).toBe('go');
      expect(codeforces.getFileExtension('Kotlin 1.7')).toBe('kt');
    });
  });

  describe('CodeChefAdapter', () => {
    it('matches CodeChef URLs correctly', () => {
      expect(codechef.matchesUrl('https://www.codechef.com/problems/FLOW001')).toBe(true);
      expect(codechef.matchesUrl('https://codechef.com/submit/FLOW001')).toBe(true);
      expect(codeforces.matchesUrl('https://codeforces.com')).toBe(true);
    });

    it('normalizes CodeChef difficulty levels accurately', () => {
      expect(codechef.normalizeDifficulty('Beginner')).toBe('Easy');
      expect(codechef.normalizeDifficulty('School')).toBe('Easy');
      expect(codechef.normalizeDifficulty('Easy')).toBe('Easy');
      expect(codechef.normalizeDifficulty('Medium')).toBe('Medium');
      expect(codechef.normalizeDifficulty('Hard')).toBe('Hard');
      expect(codechef.normalizeDifficulty('Challenge')).toBe('Hard');
    });

    it('maps CodeChef languages to proper extensions', () => {
      expect(codechef.getFileExtension('C++17')).toBe('cpp');
      expect(codechef.getFileExtension('PYTH 3')).toBe('py');
      expect(codechef.getFileExtension('JAVA')).toBe('java');
      expect(codechef.getFileExtension('C')).toBe('c');
      expect(codechef.getFileExtension('JS')).toBe('js');
    });

    it('parses CodeChef practice course, contest, and classic URLs', () => {
      expect(
        parseCodeChefPageUrl('https://www.codechef.com/practice/course/linked-lists-new/LINKEDP04/problems/PREP55')
      ).toEqual({ contestCode: 'LINKEDP04', problemCode: 'PREP55' });

      expect(
        parseCodeChefPageUrl('https://www.codechef.com/START120D/problems/NEWPIECE')
      ).toEqual({ contestCode: 'START120D', problemCode: 'NEWPIECE' });

      expect(
        parseCodeChefPageUrl('https://www.codechef.com/problems/FLOW001')
      ).toEqual({ contestCode: 'PRACTICE', problemCode: 'FLOW001' });

      expect(
        parseCodeChefPageUrl('https://www.codechef.com/submit/FLOW001')
      ).toEqual({ contestCode: 'PRACTICE', problemCode: 'FLOW001' });
    });

    it('extracts CodeChef submit payload from JSON and form-encoded bodies', () => {
      expect(
        extractCodeChefSubmitPayload(JSON.stringify({
          sourceCode: 'print(1)',
          language: '116',
          problemCode: 'PREP55',
          contestCode: 'LINKEDP04',
        }))
      ).toEqual({
        code: 'print(1)',
        lang: '116',
        problemCode: 'PREP55',
        contestCode: 'LINKEDP04',
      });

      expect(
        extractCodeChefSubmitPayload('sourceCode=int+main()%7B%7D&language=44&problemCode=FLOW001&contestCode=PRACTICE')
      ).toEqual({
        code: 'int main(){}',
        lang: '44',
        problemCode: 'FLOW001',
        contestCode: 'PRACTICE',
      });
    });

    it('normalizes CodeChef languages and embedded difficulty ratings', () => {
      expect(codechef.normalizeLanguage('PYTH 3')).toBe('python3');
      expect(codechef.normalizeLanguage('C++17')).toBe('cpp');
      expect(codechef.normalizeLanguage('JAVA')).toBe('java');
      expect(codechef.normalizeLanguage('C#')).toBe('csharp');
      expect(codechef.normalizeLanguage('JS')).toBe('javascript');
      expect(codechef.normalizeDifficulty('Difficulty: 1120')).toBe('Easy');
      expect(codechef.normalizeDifficulty('Difficulty: 1550')).toBe('Medium');
      expect(codechef.normalizeDifficulty('Difficulty: 2050')).toBe('Hard');
    });
  });

  describe('HackerRankAdapter', () => {
    it('matches HackerRank URLs correctly', () => {
      expect(hackerrank.matchesUrl('https://www.hackerrank.com/challenges/welcome-to-java/problem?isFullScreen=true')).toBe(true);
      expect(hackerrank.matchesUrl('https://www.hackerrank.com/contests/projecteuler/challenges/euler001/problem')).toBe(true);
      expect(hackerrank.matchesUrl('https://leetcode.com/problems/two-sum')).toBe(false);
    });

    it('parses HackerRank submission REST API URLs', () => {
      expect(
        parseHackerRankSubmissionUrl('https://www.hackerrank.com/rest/contests/master/challenges/welcome-to-java/submissions')
      ).toEqual({
        contest: 'master',
        slug: 'welcome-to-java',
        submissionId: undefined,
      });

      expect(
        parseHackerRankSubmissionUrl('https://www.hackerrank.com/rest/contests/master/challenges/welcome-to-java/submissions/489511623')
      ).toEqual({
        contest: 'master',
        slug: 'welcome-to-java',
        submissionId: '489511623',
      });

      expect(
        parseHackerRankSubmissionUrl('https://www.hackerrank.com/rest/contests/master/notifications?offset=0')
      ).toBeNull();
    });

    it('parses HackerRank challenge page URLs', () => {
      expect(
        parseHackerRankChallengePageUrl('https://www.hackerrank.com/challenges/welcome-to-java/problem?isFullScreen=true')
      ).toEqual({ contest: 'master', slug: 'welcome-to-java' });

      expect(
        parseHackerRankChallengePageUrl('https://www.hackerrank.com/contests/my-contest/challenges/solve-it/problem')
      ).toEqual({ contest: 'my-contest', slug: 'solve-it' });
    });

    it('normalizes HackerRank difficulties and languages', () => {
      expect(hackerrank.normalizeDifficulty('Easy')).toBe('Easy');
      expect(hackerrank.normalizeDifficulty('Medium')).toBe('Medium');
      expect(hackerrank.normalizeDifficulty('Hard')).toBe('Hard');
      expect(hackerrank.normalizeDifficulty('Advanced')).toBe('Hard');
      expect(hackerrank.normalizeDifficulty(undefined)).toBe('Medium');

      expect(hackerrank.normalizeLanguage('java15')).toBe('java');
      expect(hackerrank.normalizeLanguage('cpp20')).toBe('cpp');
      expect(hackerrank.normalizeLanguage('pypy3')).toBe('python3');
      expect(hackerrank.normalizeLanguage('nodejs')).toBe('javascript');
      expect(hackerrank.normalizeLanguage('mysql')).toBe('sql');

      expect(hackerrank.getFileExtension('cpp20')).toBe('cpp');
      expect(hackerrank.getFileExtension('java21')).toBe('java');
      expect(hackerrank.getFileExtension('pypy3')).toBe('py');
      expect(hackerrank.getFileExtension('mysql')).toBe('sql');
    });
  });

  describe('GeeksforGeeksAdapter', () => {
    it('matches GeeksforGeeks URLs correctly', () => {
      expect(gfg.matchesUrl('https://www.geeksforgeeks.org/problems/missing-number-in-array1416/1')).toBe(true);
      expect(gfg.matchesUrl('https://practiceapi.geeksforgeeks.org/api/latest/problems/missing-number-in-array1416/metainfo/?slim=1')).toBe(true);
      expect(gfg.matchesUrl('https://leetcode.com/problems/two-sum')).toBe(false);
    });

    it('parses GFG live API and problem page URLs', () => {
      expect(
        parseGfgSubmitUrl('https://practiceapiorigin.geeksforgeeks.org/api/latest/problems/missing-number-in-array1416/submit/compile/?')
      ).toEqual({ slug: 'missing-number-in-array1416' });

      expect(
        parseGfgResultUrl('https://practiceapiorigin.geeksforgeeks.org/api/latest/problems/submission/submit/result/?')
      ).toBe(true);
      expect(parseGfgResultUrl('https://practiceapi.geeksforgeeks.org/api/latest/sprint/user/all-sprints')).toBe(false);

      expect(
        parseGfgMetaUrl('https://practiceapi.geeksforgeeks.org/api/latest/problems/missing-number-in-array1416/metainfo/?slim=1')
      ).toEqual({ slug: 'missing-number-in-array1416' });

      expect(
        parseGfgProblemPageUrl('https://www.geeksforgeeks.org/problems/missing-number-in-array1416/1')
      ).toEqual({ slug: 'missing-number-in-array1416' });
    });

    it('extracts GFG submission code, language, and submission_id from JSON and form bodies', () => {
      expect(
        extractGfgRequestPayload(JSON.stringify({ user_code: 'class Solution {}', language: 'java', submission_id: 'abc-123' }))
      ).toEqual({ code: 'class Solution {}', lang: 'java', submissionId: 'abc-123' });

      expect(
        extractGfgRequestPayload('user_code=int+main()%7B%7D&language=cpp14&submission_id=xyz-789')
      ).toEqual({ code: 'int main(){}', lang: 'cpp14', submissionId: 'xyz-789' });

      expect(extractGfgRequestPayload(undefined)).toEqual({ code: '', lang: '', submissionId: '' });
    });

    it('normalizes GFG difficulties, languages, and extensions', () => {
      expect(gfg.normalizeDifficulty('School')).toBe('Easy');
      expect(gfg.normalizeDifficulty('Basic')).toBe('Easy');
      expect(gfg.normalizeDifficulty('Easy')).toBe('Easy');
      expect(gfg.normalizeDifficulty('Medium')).toBe('Medium');
      expect(gfg.normalizeDifficulty('Hard')).toBe('Hard');
      expect(gfg.normalizeDifficulty(undefined)).toBe('Medium');

      expect(gfg.normalizeLanguage('cpp14')).toBe('cpp');
      expect(gfg.normalizeLanguage('C#')).toBe('csharp');
      expect(gfg.normalizeLanguage('python3')).toBe('python3');
      expect(gfg.normalizeLanguage('Java')).toBe('java');
      expect(gfg.normalizeLanguage('golang')).toBe('go');

      expect(gfg.getFileExtension('javascript')).toBe('js');
      expect(gfg.getFileExtension('typescript')).toBe('ts');
      expect(gfg.getFileExtension('rust')).toBe('rs');
      expect(gfg.getFileExtension('kotlin')).toBe('kt');
      expect(gfg.getFileExtension('java')).toBe('java');
    });
  });

  describe('GeeksforGeeksAdapter', () => {
    const gfg = new GeeksforGeeksAdapter();

    it('does not misclassify languages containing the letter c as C', () => {
      expect(gfg.getFileExtension('C')).toBe('c');
      expect(gfg.getFileExtension('C (gcc 9.2)')).toBe('c');
      expect(gfg.getFileExtension('C++17')).toBe('cpp');
      expect(gfg.getFileExtension('C#')).toBe('cs');
      expect(gfg.getFileExtension('Scala')).toBe('scala');
      expect(gfg.getFileExtension('Clojure')).toBe('txt');
      expect(gfg.getFileExtension('Racket')).toBe('txt');
    });
  });

  describe('Platform Registry Detection', () => {
    it('finds appropriate adapters by platform URL', () => {
      const all = getAllPlatforms();
      expect(all.length).toBeGreaterThanOrEqual(5);

      const detectedCf = getPlatformForUrl('https://codeforces.com/contest/1800/problem/A');
      expect(detectedCf?.id).toBe('codeforces');

      const detectedCc = getPlatformForUrl('https://www.codechef.com/problems/START01');
      expect(detectedCc?.id).toBe('codechef');

      const detectedLc = getPlatformForUrl('https://leetcode.com/problems/two-sum');
      expect(detectedLc?.id).toBe('leetcode');
    });
  });
});
