import { beforeEach, describe, expect, it, vi } from 'vitest';
/* The newest score for a hole wins (Dec 30): saves carry when each hole was entered, and a save the rules turn away
   because a newer score is already there is explained once, not kept as a failed save. */
vi.stubGlobal('window', { addEventListener: vi.fn(), scrollTo: vi.fn() });
vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' });
vi.stubGlobal('navigator', { onLine: true });
const { S } = await import('../src/state');
const { DEFAULT_EVENT } = await import('../src/lib/event');
const { sends, setHole, flushScores, failedFor, submission, TURNED_AWAY_MS } = await import('../src/actions');
const denied = () => Promise.reject(Object.assign(new Error('denied'), { code: 'permission-denied' }));
const later = (ms: number) => new Promise(r => setTimeout(r, ms));

beforeEach(() => {
  try { sends.reset(); } catch (_) { /* nothing pending */ }
  submission.busy = false; submission.error = ''; S.toast = '';
  S.uid = 'me'; S.myGroup = 'g1'; S.online = true; S.view = 'score';
  S.ev = { ...DEFAULT_EVENT, format: 'scramble', holes: 18, locked: false, hold: false };
  S.groups = [{ id: 'g1', name: 'Group 1', scorers: ['me', 'other'], order: 1 }];
  S.teams = [{ id: 't1', name: 'Team 1', groupId: 'g1', order: 1 }]; S.players = [{ id: 'p1', name: 'Alex', teamId: 't1', groupId: 'g1', order: 1 }];
  S.serverScores = { t1: { groupId: 'g1', holes: { h6: 4 } } }; S.scores = { t1: { groupId: 'g1', holes: { h6: 4 } } };
  S.api = { mode: 'demo', set: vi.fn().mockResolvedValue(undefined), update: vi.fn().mockResolvedValue(undefined) } as any;
});

describe('the newest score for a hole wins', () => {
  it('saves when each hole was entered', async () => {
    const t0 = Date.now(); setHole('t1', 7, 4); flushScores(); await later(0);
    const doc = (S.api!.set as any).mock.calls[0][1];
    expect(doc.holes).toEqual({ h7: 4 }); expect(Object.keys(doc.at)).toEqual(['h7']);
    expect(doc.at.h7).toBeGreaterThanOrEqual(t0); expect(doc.at.h7).toBe(doc.updatedAt);
  });
  it('an old score that arrives after a newer one is dropped, said once, and is not a failed save', async () => {
    // this phone entered a 4 on hole 7 with no signal; meanwhile the other phone saved a 5; now the 4 is turned away
    S.api!.set = vi.fn().mockImplementation(denied);
    setHole('t1', 7, 4); flushScores(); await later(0);
    S.serverScores = { t1: { groupId: 'g1', holes: { h6: 4, h7: 5 } } };
    await later(0);
    expect(failedFor('g1')).toEqual(['7']);                 // for a moment it is a failed save
    await later(TURNED_AWAY_MS + 50);
    expect(failedFor('g1')).toEqual([]);                    // then it is recognised as beaten by the newer 5
    expect(S.scores.t1.holes!.h7).toBe(5);                  // this phone shows the newer score, not its own 4
    expect(S.toast).toContain('Hole 7 was changed on another phone');
  });
  it('a refused save with nothing newer in the database stays a failed save', async () => {
    S.api!.set = vi.fn().mockImplementation(denied);
    setHole('t1', 7, 4); flushScores(); await later(TURNED_AWAY_MS + 80);
    expect(failedFor('g1')).toEqual(['7']); expect(S.toast).toContain('did not save');
    expect(S.scores.t1.holes!.h7 ?? null).toBeNull();       // and the hole is shown as the database has it: empty
  });
  it('a refused save on a card another phone has submitted stays a failed save', async () => {
    S.api!.set = vi.fn().mockImplementation(denied);
    setHole('t1', 7, 4); flushScores(); await later(0);
    S.serverScores = { t1: { groupId: 'g1', holes: { h6: 4, h7: 5 } } }; S.groups[0].submitted = true;
    await later(TURNED_AWAY_MS + 80);
    expect(failedFor('g1')).toEqual(['7']);
  });
});
