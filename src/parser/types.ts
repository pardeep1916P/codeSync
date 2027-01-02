export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface Problem {
  id: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  description: string; // Markdown or HTML description
  tags: string[];
  url: string;
  platform?: string;
}

export interface ContestInfo {
  code: string;
  /** Set when the contest is not on the platform's main site (leetcode.cn) */
  origin?: string;
  /** Local times in ms, when the page could look them up. `endsAt` is 0 when nothing ends. */
  startsAt?: number;
  endsAt?: number;
}

export interface Submission {
  id: string;
  problem: Problem;
  language: string;
  code: string;
  timestamp: number;
  status: 'ACCEPTED' | 'FAILED' | 'PENDING';
  platform?: string;
  /** Contest it was submitted to. The queue holds it back while that contest is running. */
  contest?: ContestInfo;
}

export interface PlatformAdapter {
  platformName: string;
  domainPattern: RegExp;
  
  // Scrapes/detects if the current submission is accepted
  detectSubmission(): Promise<Submission | null>;
}
