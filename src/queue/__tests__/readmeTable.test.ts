import { describe, it, expect } from 'vitest';
import { updateReadmeTable, computeGitSha, getPlatformName } from '../readmeTable';
import { Problem, Submission } from '../../parser/types';

describe('updateReadmeTable with topic categorization and Git SHA calculation', () => {
  const mockProblem: Problem = {
    id: '1',
    title: 'Two Sum',
    slug: 'two-sum',
    difficulty: 'Easy',
    description: 'Description',
    tags: ['Array', 'Hash Table'],
    url: 'https://leetcode.com/problems/two-sum/',
  };

  const mockSubmission: Submission = {
    id: 'sub_lc',
    problem: mockProblem,
    language: 'cpp',
    code: 'code',
    timestamp: 0,
    status: 'ACCEPTED',
  };

  it('should compute correct Git SHA-1', async () => {
    const content = 'hello world';
    const sha = await computeGitSha(content);
    // Git blob SHA-1 of "hello world" is 95d09f2b10159347eece71399a7e2e907ea3df4f
    expect(sha).toBe('95d09f2b10159347eece71399a7e2e907ea3df4f');
  });

  it('should initialize a README with tag headings and table sorted alphabetically', () => {
    const result = updateReadmeTable(null, mockProblem, mockSubmission);
    expect(result).toContain('# LeetCode Solutions');
    expect(result).toContain('*Synced automatically using [CodeSync]');
    
    // Verify alphabetical sorting of sections
    const arrayIndex = result.indexOf('## Array');
    const hashTableIndex = result.indexOf('## Hash Table');
    expect(arrayIndex).toBeGreaterThan(-1);
    expect(hashTableIndex).toBeGreaterThan(-1);
    expect(arrayIndex).toBeLessThan(hashTableIndex);

    // Verify correct headers and language link
    expect(result).toContain('| # | Problem | Platform | Language |');
    expect(result).toContain('| 1 | [Two Sum](https://leetcode.com/problems/two-sum/) | LeetCode #1 | [C++](./two-sum/two-sum.cpp) |');
  });

  it('should append solutions under the correct topic heading', () => {
    const initialContent = `# CodeSync Solutions\n\n## Array\n\n| # | Problem | Platform | Language |\n| :--- | :--- | :--- | :--- |\n| 1 | [Two Sum](https://leetcode.com/problems/two-sum/) | LeetCode #1 | [C++](./two-sum/two-sum.cpp) |\n`;
    
    const secondProblem: Problem = {
      id: '217',
      title: 'Contains Duplicate',
      slug: 'contains-duplicate',
      difficulty: 'Easy',
      description: 'Desc',
      tags: ['Array'],
      url: 'https://leetcode.com/problems/contains-duplicate/',
    };
    
    const secondSubmission: Submission = {
      id: 'sub_lc_2',
      problem: secondProblem,
      language: 'java',
      code: 'code',
      timestamp: 0,
      status: 'ACCEPTED',
    };

    const result = updateReadmeTable(initialContent, secondProblem, secondSubmission);
    expect(result).toContain('## Array');
    expect(result).toContain('| 1 | [Two Sum]');
    expect(result).toContain('| 2 | [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) | LeetCode #217 | [Java](./contains-duplicate/contains-duplicate.java) |');
  });

  it('should merge multi-language links alphabetically for the same problem', () => {
    const initialContent = `# CodeSync Solutions\n\n## Array\n\n| # | Problem | Platform | Language |\n| :--- | :--- | :--- | :--- |\n| 1 | [Two Sum](https://leetcode.com/problems/two-sum/) | LeetCode #1 | [C++](./two-sum/two-sum.cpp) |\n`;
    
    const javaSubmission: Submission = {
      id: 'sub_lc_java',
      problem: mockProblem,
      language: 'java',
      code: 'java code',
      timestamp: 0,
      status: 'ACCEPTED',
    };

    const result = updateReadmeTable(initialContent, mockProblem, javaSubmission);
    expect(result).toContain('| 1 | [Two Sum](https://leetcode.com/problems/two-sum/) | LeetCode #1 | [C++](./two-sum/two-sum.cpp), [Java](./two-sum/two-sum.java) |');
  });

  it('should sort multi-language links alphabetically even if added in reverse order', () => {
    const initialContent = `# CodeSync Solutions\n\n## Array\n\n| # | Problem | Platform | Language |\n| :--- | :--- | :--- | :--- |\n| 1 | [Two Sum](https://leetcode.com/problems/two-sum/) | LeetCode #1 | [Java](./two-sum/two-sum.java) |\n`;
    
    const cppSubmission: Submission = {
      id: 'sub_lc_cpp',
      problem: mockProblem,
      language: 'cpp',
      code: 'cpp code',
      timestamp: 0,
      status: 'ACCEPTED',
    };

    const result = updateReadmeTable(initialContent, mockProblem, cppSubmission);
    expect(result).toContain('| 1 | [Two Sum](https://leetcode.com/problems/two-sum/) | LeetCode #1 | [C++](./two-sum/two-sum.cpp), [Java](./two-sum/two-sum.java) |');
  });

  it('should use repository name as main heading when repoName is provided', () => {
    const result = updateReadmeTable(null, mockProblem, mockSubmission, 'pardeep1916P/DSA');
    expect(result).toContain('# DSA');
  });

  it('should generate correct link paths for all 3 folder layouts', () => {
    // 1. Flat Root Layout
    const flatResult = updateReadmeTable(null, mockProblem, mockSubmission, 'chaitanya-pvt/dummy', 'two-sum');
    expect(flatResult).toContain('[C++](./two-sum/two-sum.cpp)');

    // 2. Platform Namespaced Layout
    const platformResult = updateReadmeTable(null, mockProblem, mockSubmission, 'chaitanya-pvt/dummy', 'leetcode/two-sum');
    expect(platformResult).toContain('[C++](./leetcode/two-sum/two-sum.cpp)');

    // 3. Difficulty Grouped Layout
    const difficultyResult = updateReadmeTable(null, mockProblem, mockSubmission, 'chaitanya-pvt/dummy', 'leetcode/Easy/two-sum');
    expect(difficultyResult).toContain('[C++](./leetcode/Easy/two-sum/two-sum.cpp)');
  });

  it('labels each platform and keeps equally named problems apart', () => {
    const codeforces: Problem = {
      ...mockProblem,
      id: '4A',
      slug: 'codeforces-4-a',
      tags: ['Array'],
      url: 'https://codeforces.com/contest/4/problem/A',
    };
    const first = updateReadmeTable(null, { ...mockProblem, tags: ['Array'] }, mockSubmission);
    const result = updateReadmeTable(first, codeforces, { ...mockSubmission, problem: codeforces });
    expect(result).toContain('| LeetCode #1 | [C++](./two-sum/two-sum.cpp) |');
    expect(result).toContain('| 2 | [Two Sum](https://codeforces.com/contest/4/problem/A) | Codeforces #4A | [C++](./codeforces-4-a/codeforces-4-a.cpp) |');
  });

  it('corrects rows that older versions labelled "LeetCode"', () => {
    const problem: Problem = { ...mockProblem, id: 'FLOW001', tags: ['CodeChef'], url: 'https://www.codechef.com/problems/FLOW001' };
    const old = updateReadmeTable(null, problem, mockSubmission).replace('CodeChef #FLOW001', 'LeetCode #FLOW001');
    const result = updateReadmeTable(old, problem, { ...mockSubmission, language: 'java' });
    expect(result).toContain('| CodeChef #FLOW001 | [C++]');
    expect(result).not.toContain('LeetCode #FLOW001');
    expect(result.match(/FLOW001 \|/g)).toHaveLength(1);
  });

  it('escapes pipes in titles', () => {
    const problem: Problem = { ...mockProblem, title: 'A | B' };
    expect(updateReadmeTable(null, problem, mockSubmission)).toContain('[A &#124; B](');
  });

  it('should detect all supported platform names from problem URLs', () => {
    expect(getPlatformName('https://leetcode.com/problems/two-sum/')).toBe('LeetCode');
    expect(getPlatformName('https://leetcode.cn/problems/two-sum/')).toBe('LeetCode');
    expect(getPlatformName('https://codeforces.com/contest/1800/problem/A')).toBe('Codeforces');
    expect(getPlatformName('https://codeforces.net/problemset/problem/1800/B')).toBe('Codeforces');
    expect(getPlatformName('https://www.codechef.com/problems/FLOW001')).toBe('CodeChef');
    expect(getPlatformName('https://www.hackerrank.com/challenges/solve-me-first')).toBe('HackerRank');
    expect(getPlatformName('https://www.geeksforgeeks.org/problems/two-sum')).toBe('GeeksforGeeks');
  });

  it('should resolve platform-specific language extensions in README table links', () => {
    const cfProblem: Problem = {
      id: '1800A',
      title: 'Is It a Cat?',
      slug: 'codeforces-1800-a',
      difficulty: 'Easy',
      description: 'Desc',
      tags: ['Strings'],
      url: 'https://codeforces.com/contest/1800/problem/A',
      platform: 'codeforces',
    };
    const cfSubmission: Submission = {
      id: 'cf_1',
      problem: cfProblem,
      language: 'GNU C++20 (64)',
      code: 'int main() {}',
      timestamp: 0,
      status: 'ACCEPTED',
      platform: 'codeforces',
    };
    const cfResult = updateReadmeTable(null, cfProblem, cfSubmission, 'user/dsa', 'codeforces/Easy/codeforces-1800-a');
    expect(cfResult).toContain('| Codeforces #1800A | [GNU C++20 (64)](./codeforces/Easy/codeforces-1800-a/codeforces-1800-a.cpp) |');

    const ccProblem: Problem = {
      id: 'FLOW001',
      title: 'Add Two Numbers',
      slug: 'codechef-flow001',
      difficulty: 'Easy',
      description: 'Desc',
      tags: ['CodeChef'],
      url: 'https://www.codechef.com/problems/FLOW001',
      platform: 'codechef',
    };
    const ccSubmission: Submission = {
      id: 'cc_1',
      problem: ccProblem,
      language: 'PYTH 3',
      code: 'print(1)',
      timestamp: 0,
      status: 'ACCEPTED',
      platform: 'codechef',
    };
    const ccResult = updateReadmeTable(null, ccProblem, ccSubmission, 'user/dsa', 'codechef/Easy/codechef-flow001');
    expect(ccResult).toContain('| CodeChef #FLOW001 | [PYTH 3](./codechef/Easy/codechef-flow001/codechef-flow001.py) |');
  });
});
