import { expect, test } from 'vitest';
import { groupDone } from '../src/lib/scoring';
import { DEFAULT_EVENT } from '../src/lib/event';

test('a team that withdrew does not keep the other team on the card from submitting', () => {
  const full = Object.fromEntries(Array.from({ length: 18 }, (_, i) => ['h' + (i + 1), 4]));
  const g = { id: 'g1', name: 'Group 1', tee: '', start: 1, scorers: [], submitted: false, order: 0 };
  const card = (status: string) => ({ ev: { ...DEFAULT_EVENT, format: 'scramble' }, players: [], groups: [g],
    teams: [{ id: 't1', name: 'A', groupId: 'g1', order: 0 }, { id: 't2', name: 'B', groupId: 'g1', order: 1, status }],
    scores: { t1: { groupId: 'g1', holes: full }, t2: { groupId: 'g1', holes: { h1: 4 } } } }) as any;
  expect(groupDone(card(''), g as any)).toBe(false);
  expect(groupDone(card('WD'), g as any)).toBe(true);
});
