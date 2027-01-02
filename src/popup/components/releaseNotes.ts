export interface ReleaseHighlight {
  tag: string;
  title: string;
  description: string;
}

/** Shown when a release ships without its own notes. */
export const DEFAULT_NOTES: ReleaseHighlight[] = [
  {
    tag: 'RELEASE',
    title: 'Fixes and Improvements',
    description: 'CodeSync was updated. See the GitHub releases page for the full list of changes.',
  },
];

export const RELEASE_NOTES: Record<string, ReleaseHighlight[]> = {
  '2.0.0': [
    {
      tag: 'PLATFORMS',
      title: 'Five Platforms',
      description: 'Accepted solutions now sync from LeetCode, Codeforces, CodeChef, HackerRank and GeeksforGeeks.',
    },
    {
      tag: 'CONTESTS',
      title: 'Contest-Safe Sync',
      description: 'Solutions to a running LeetCode, Codeforces, CodeChef or HackerRank contest sync once it has finished.',
    },
    {
      tag: 'DASHBOARD',
      title: 'Clearer Popup and Settings',
      description: 'The sync button appears only when it is needed, and the repository list shows only repositories you own.',
    },
  ],
  '1.3.0': [
    {
      tag: 'PLATFORMS',
      title: 'Multi-Platform Sync Expansion',
      description: 'Live submission detection for Codeforces and CodeChef with automated rating and difficulty normalization.',
    },
    {
      tag: 'METRICS',
      title: 'Unified Stats Aggregator',
      description: 'Integrated multi-platform statistics breakdown tracking solved problems across all supported competitive coding sites.',
    },
    {
      tag: 'PERMISSIONS',
      title: 'Expanded Platform Access',
      description: 'Added secure host permissions and content script bridges for HackerRank, GeeksforGeeks, and Codeforces.',
    },
  ],
  '1.2.2': [
    {
      tag: 'STABILITY',
      title: 'Storage Schema Migrations',
      description: 'Automated sequential migrations ensuring your settings and tokens stay safe across updates.',
    },
    {
      tag: 'EXPERIENCE',
      title: "What's New Release Notes",
      description: 'Instant visibility into new features and improvements after an extension upgrade.',
    },
    {
      tag: 'RELIABILITY',
      title: 'Dynamic Version Alignment',
      description: 'Synchronized manifest version detection across Chrome, Edge, and Brave browsers.',
    },
  ],
  '1.2.1': [
    {
      tag: 'SYNC',
      title: 'In-Repository Preference Sync',
      description: 'Cross-browser settings restoration via encoded codesync_state in stats.json.',
    },
    {
      tag: 'PLATFORM',
      title: 'CodeChef Support',
      description: 'Support for codechef.com with rating tiers and difficulty normalization.',
    },
  ],
};
