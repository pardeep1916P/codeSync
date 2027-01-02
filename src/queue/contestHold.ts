import { ContestInfo, Submission } from '../parser/types';
import { fetchContestEnd, runningContestEnd } from '../platforms/contests';
import { getLocalStorage, setLocalStorage } from '../utils/chrome';

/**
 * Submission ID → time at which the contest ends, or `null` while that is not known. A time in the
 * past means that the platform has not confirmed the end yet.
 */
export type HeldSubmissions = Record<string, number | null>;

export const HELD_KEY = 'codesync_held';

/** An unreachable contest API must not keep a solution back forever */
const MAX_UNKNOWN_HOLD_MS = 10 * 24 * 60 * 60_000;
/** Contests can be extended, so wait this long for the platform to confirm an end that was announced */
const UNCONFIRMED_END_HOLD_MS = 2 * 60 * 60_000;

export async function readHeld(): Promise<HeldSubmissions> {
  return ((await getLocalStorage(HELD_KEY))[HELD_KEY] as HeldSubmissions | undefined) ?? {};
}

export function isHeld(held: HeldSubmissions, id: string): boolean {
  const until = held[id];
  return until === null || (until !== undefined && until > Date.now());
}

/**
 * Splits off solutions to contests that are still running. Publishing them earlier would reveal
 * them to other participants.
 */
export async function holdContestSubmissions(submissions: Submission[]): Promise<{ ready: Submission[]; held: HeldSubmissions }> {
  const previous = await readHeld();
  const lookups = new Map<string, Promise<number | null>>();

  const contestEnd = async (submission: Submission, contest: ContestInfo) => {
    const known = previous[submission.id];
    if (known && known > Date.now()) return known;
    // The page already knew that nothing has to be held back, or that the contest is running
    if (contest.endsAt === 0) return 0;
    if (contest.endsAt !== undefined && contest.endsAt > Date.now()) {
      return runningContestEnd(contest.startsAt ?? contest.endsAt, contest.endsAt);
    }

    // Looked up again once the end has passed, because contests can be extended
    const platform = (submission.platform || submission.problem.platform || '').toLowerCase();
    const key = `${platform}:${contest.origin ?? ''}:${contest.code}`;
    const lookup = lookups.get(key) ?? fetchContestEnd(platform, contest.code, contest.origin);
    lookups.set(key, lookup);
    const confirmed = await lookup;
    if (confirmed !== null) return confirmed;

    const announced = known ?? contest.endsAt;
    if (announced === undefined) return null;
    return Date.now() - announced < UNCONFIRMED_END_HOLD_MS ? announced : 0;
  };

  const held: HeldSubmissions = {};
  const ready: Submission[] = [];
  await Promise.all(submissions.map(async (submission) => {
    if (!submission.contest) return;
    const end = await contestEnd(submission, submission.contest);
    const gaveUp = end === null && Date.now() - submission.timestamp > MAX_UNKNOWN_HOLD_MS;
    if (end !== 0 && !gaveUp) held[submission.id] = end;
  }));
  for (const submission of submissions) {
    if (!(submission.id in held)) ready.push(submission);
  }

  if (Object.keys(held).length > 0 || Object.keys(previous).length > 0) {
    await setLocalStorage({ [HELD_KEY]: held });
  }
  return { ready, held };
}
