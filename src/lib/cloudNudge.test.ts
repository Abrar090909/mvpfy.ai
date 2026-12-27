import { describe, expect, it } from 'vitest';
import {
  BOARD_NUDGE_STORIES,
  CLOUD_CALL_URL,
  cloudCallUrl,
  shouldShowBoardNudge,
  shouldShowShippedNudge,
} from './cloudNudge';

const lanes = (...l: string[]) => l.map((lane) => ({ lane }));
const fresh = { off: false, dismissed: false };

describe('suggesting mvpfy Cloud', () => {
  it('links to the call with where it was shown, and nothing about who saw it', () => {
    expect(cloudCallUrl('board')).toBe(`${CLOUD_CALL_URL}?metadata[source]=mvpfy-ide-board`);
    expect(cloudCallUrl('settings')).toMatch(
      /^https:\/\/cal\.com\/[^?]+\?metadata\[source\]=mvpfy-ide-settings$/
    );
  });

  it('shows on a board with enough stories left to build, never while one runs', () => {
    const many = lanes(...Array(BOARD_NUDGE_STORIES).fill('todo'));
    expect(shouldShowBoardNudge(many, false, fresh)).toBe(true);
    expect(shouldShowBoardNudge(many, true, fresh)).toBe(false);
    expect(
      shouldShowBoardNudge(lanes('todo', 'todo', 'coding', 'done', 'done'), false, fresh)
    ).toBe(false);
    expect(shouldShowBoardNudge(lanes('todo', 'todo', 'coding', 'coding'), false, fresh)).toBe(
      true
    );
  });

  it('stays away once dismissed or turned off', () => {
    const many = lanes('todo', 'todo', 'todo', 'todo', 'todo');
    expect(shouldShowBoardNudge(many, false, { off: false, dismissed: true })).toBe(false);
    expect(shouldShowBoardNudge(many, false, { off: true, dismissed: false })).toBe(false);
    expect(shouldShowShippedNudge(1, { off: false, dismissed: true })).toBe(false);
    expect(shouldShowShippedNudge(2, { off: true, dismissed: false })).toBe(false);
  });

  it('shows after a pull request is raised, not before', () => {
    expect(shouldShowShippedNudge(0, fresh)).toBe(false);
    expect(shouldShowShippedNudge(1, fresh)).toBe(true);
  });
});
