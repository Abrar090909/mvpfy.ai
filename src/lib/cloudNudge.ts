/**
 * When the desktop app mentions mvpfy Cloud, and how.
 *
 * The desktop app is free, open source and has no server, and that stays true
 * here: a suggestion is only a link. It opens the mvpfy Cloud call on cal.com
 * in the browser, tagged with which suggestion it was (`metadata[source]`) and
 * nothing else — no email, no project, no workspace, no request from the app.
 *
 * Three places, each shown at the moment Cloud would actually help, each
 * dismissed for good with "Not now", and all of them turned off in Settings:
 *
 * - **board**: a feature with several stories still to build. That is hours on
 *   one laptop, which is what Cloud is for. Never while a story is running.
 * - **shipped**: once a pull request has been raised. The loop works; Cloud is
 *   the same loop for the whole team.
 * - **settings**: a card that is always there and never pushed.
 */

export type CloudNudgePlace = 'board' | 'shipped' | 'settings';

export const CLOUD_CALL_URL = 'https://cal.com/abdul-rahman-kadharshah-l83d5i/mvpfy-cloud';

/** A feature with at least this many stories still to build gets the board suggestion. */
export const BOARD_NUDGE_STORIES = 4;

const OFF_KEY = 'mvpfy.cloudNudge.off';
const dismissedKey = (place: CloudNudgePlace) => `mvpfy.cloudNudge.${place}.dismissed`;

/** The booking link for one suggestion: where it was shown, and nothing about who saw it. */
export function cloudCallUrl(place: CloudNudgePlace): string {
  return `${CLOUD_CALL_URL}?metadata[source]=mvpfy-ide-${place}`;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private mode or a full store: the suggestion may come back next launch.
  }
}

/** Whether Cloud suggestions are turned off in Settings. */
export function cloudNudgesOff(): boolean {
  return read(OFF_KEY) === '1';
}

export function setCloudNudgesOff(off: boolean): void {
  write(OFF_KEY, off ? '1' : null);
}

export function cloudNudgeDismissed(place: CloudNudgePlace): boolean {
  return read(dismissedKey(place)) !== null;
}

export function dismissCloudNudge(place: CloudNudgePlace, when: Date = new Date()): void {
  write(dismissedKey(place), when.toISOString());
}

/** The board suggestion: enough stories left to build, and nothing running now. */
export function shouldShowBoardNudge(
  stories: Array<{ lane: string }>,
  running: boolean,
  seen: { off: boolean; dismissed: boolean } = {
    off: cloudNudgesOff(),
    dismissed: cloudNudgeDismissed('board'),
  }
): boolean {
  if (seen.off || seen.dismissed || running) return false;
  const left = stories.filter((s) => s.lane === 'todo' || s.lane === 'coding').length;
  return left >= BOARD_NUDGE_STORIES;
}

/** The shipped suggestion: a pull request has been raised. */
export function shouldShowShippedNudge(
  pullRequests: number,
  seen: { off: boolean; dismissed: boolean } = {
    off: cloudNudgesOff(),
    dismissed: cloudNudgeDismissed('shipped'),
  }
): boolean {
  return !seen.off && !seen.dismissed && pullRequests > 0;
}
