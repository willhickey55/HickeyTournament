import { beforeEach, describe, expect, it, vi } from 'vitest';
/* Dec 29 fixes: failed saves counted per card, clearing a stray score, and the checks before a year goes to History. */
vi.stubGlobal('window', { addEventListener: vi.fn(), scrollTo: vi.fn() });
vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' });
vi.stubGlobal('navigator', { onLine: true });
const { S } = await import('../src/state');
const { DEFAULT_EVENT, PARS18 } = await import('../src/lib/event');
const { sends, submitScores, submission, setHole, flushScores, failedFor, stillPlaying, boardEntry, historyState, saveYearToHistory } = await import('../src/actions');
const tick = () => new Promise(r => setTimeout(r, 0));
const card = (offs: number[]) => Object.fromEntries(offs.map((d, i) => ['h' + (i + 1), PARS18[i] + d]));
const even = Array(18).fill(0);

beforeEach(() => {
  try { sends.reset(); } catch (_) { /* nothing pending */ }
  submission.busy = false; submission.error = '';
  S.uid = 'me'; S.myGroup = 'g2'; S.online = true; S.view = 'score'; S.history = [];
  S.ev = { ...DEFAULT_EVENT, format: 'scramble', holes: 18, date: '2027-06-12', locked: false, hold: false };
  S.groups = [1, 2, 3].map(k => ({ id: 'g' + k, name: 'Group ' + k, scorers: ['me'], order: k }));
  S.teams = [1, 2, 3].map(k => ({ id: 't' + k, name: 'Team ' + k, groupId: 'g' + k, order: k }));
  S.players = [['Alex', 't1'], ['Jake', 't1'], ['Sam', 't2'], ['Ben', 't2'], ['Chris', 't3']].map(([name, teamId], i) => ({ id: 'p' + i, name, teamId, groupId: 'g' + teamId[1], order: i }));
  S.scores = { t1: { groupId: 'g1', holes: card(even) }, t2: { groupId: 'g2', holes: card(even) }, t3: { groupId: 'g3', holes: card(even) } };
  S.api = { mode: 'demo', set: vi.fn().mockResolvedValue(undefined), update: vi.fn().mockResolvedValue(undefined), submitCard: vi.fn().mockResolvedValue('ok') } as any;
});

describe('a failed save belongs to its own card', () => {
  it('does not switch Submit off for another team this phone scores', async () => {
    // two saves for team 1 were refused (another phone had already submitted that card)
    sends.track(2, Promise.reject(new Error('denied')), ['t1:h11', 't1:h12']); await tick();
    expect(failedFor('g1')).toEqual(['11', '12']);
    expect(failedFor('g2')).toEqual([]);
    submitScores(); // this phone is now on team 2's card, which is complete
    for (let i = 0; i < 5; i++) await tick(); // the check (Dec 30) runs once this phone's saves have settled
    expect(S.api!.submitCard).toHaveBeenCalledTimes(1); expect(S.groups[1].submitted).toBe(true); expect(submission.error).toBe('');
  });
  it('still blocks Submit on the card whose own score failed', async () => {
    sends.track(1, Promise.reject(new Error('denied')), ['t2:h7']); await tick();
    submitScores();
    expect(S.api!.submitCard).not.toHaveBeenCalled(); expect(submission.error).not.toBe(''); expect(failedFor('g2')).toEqual(['7']);
  });
});

describe('clearing a stray score', () => {
  it('saves an empty hole, which stops counting in the total and thru', async () => {
    S.scores.t2 = { groupId: 'g2', holes: { h1: 4, h12: 4 } }; // hole 12 was tapped by mistake
    setHole('t2', 12, null); flushScores(); await tick();
    expect(S.api!.set).toHaveBeenCalledWith('events/current/scores/t2', expect.objectContaining({ holes: { h12: null } }), true);
    const row = boardEntry()!; const t2 = [row.champ, ...(row.co || []), ...(row.field || [])].find(t => t.players.includes('Sam'))!;
    expect(t2.score).toBe(4); // one hole, not two
  });
});

describe('before a year is saved to History', () => {
  it('lists the teams that have not finished or started', () => {
    S.scores.t2 = { groupId: 'g2', holes: { h1: 3, h2: 4, h3: 2 } }; delete S.scores.t3;
    expect(stillPlaying()).toEqual([{ name: expect.any(String), thru: 3 }, { name: expect.any(String), thru: 0 }]);
    S.scores.t2 = { groupId: 'g2', holes: card(even) }; S.scores.t3 = { groupId: 'g3', holes: card(even) };
    expect(stillPlaying()).toEqual([]);
  });
  it('saves a tie for first as co-champions and notices a later fix', async () => {
    S.scores.t1 = { groupId: 'g1', holes: card([-1, -1, ...even.slice(2)]) }; S.scores.t2 = { groupId: 'g2', holes: card([...even.slice(2), -1, -1]) };
    expect(historyState()).toBe('none');
    await saveYearToHistory();
    const saved = S.history.find(h => h.year === 2027)!;
    expect(saved.champ.players).toEqual(['Alex', 'Jake']); expect(saved.co!.map(t => t.players)).toEqual([['Sam', 'Ben']]); expect(saved.field!.map(t => t.players)).toEqual([['Chris']]);
    expect(historyState()).toBe('same');
    S.scores.t3 = { groupId: 'g3', holes: card([-1, -1, -1, ...even.slice(3)]) }; // the exec fixes a card afterwards
    expect(historyState()).toBe('changed');
    await saveYearToHistory();
    expect(S.history.find(h => h.year === 2027)!.champ.players).toEqual(['Chris']); expect(historyState()).toBe('same');
  });
});
