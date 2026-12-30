/* Submit locks a card only if the saved card is the one the scorer saw (Will, Dec 30). `server` plays the database and
   the other phone; `submitCard` here does what the real transaction does (read the saved card, compare, lock). */
import { beforeEach, describe, expect, it, vi } from 'vitest';
const store = new Map<string, string>();
const nav = { onLine: true };
const stubs = () => {
  vi.stubGlobal('window', { addEventListener: vi.fn(), scrollTo: vi.fn() });
  vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' });
  vi.stubGlobal('navigator', nav);
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
};
stubs();
const { cardSeen, holesSeen, sameCard } = await import('../src/lib/submit');
const { DEFAULT_EVENT } = await import('../src/lib/event');
let A = await import('../src/actions'), { S } = await import('../src/state');

const full = (v = 4) => Object.fromEntries(Array.from({ length: 18 }, (_, i) => ['h' + (i + 1), v]));
type Server = { group: { submitted?: boolean; submittedAt?: number }; scores: Record<string, { holes: Record<string, unknown> }> };
let server: Server;
const tick = () => new Promise(r => setTimeout(r, 0));
const settle = async () => { for (let i = 0; i < 6; i++) await tick(); };
function setup() {
  server = { group: { submitted: false }, scores: { t1: { holes: full() } } };
  S.uid = 'me'; S.eid = 'current'; S.myGroup = 'g1'; S.online = true; nav.onLine = true; S.view = 'score'; S.review = true; S.toast = '';
  S.ev = { ...DEFAULT_EVENT, format: 'scramble', holes: 18, locked: false, hold: false } as any;
  S.groups = [{ id: 'g1', name: 'Group 1', scorers: ['me'], start: 1 }] as any;
  S.players = []; S.teams = [{ id: 't1', name: 'A', groupId: 'g1' }] as any;
  S.scores = { t1: { groupId: 'g1', holes: full() } } as any; S.serverScores = {};
  S.api = { mode: 'demo', set: vi.fn().mockResolvedValue(undefined), update: vi.fn().mockResolvedValue(undefined),
    submitCard: vi.fn(async (_g: string, _c: string, ids: string[], seen: any, at: number) => {
      if (!nav.onLine) throw Object.assign(new Error('offline'), { code: 'unavailable' });
      const same = sameCard(seen, Object.fromEntries(ids.map(id => [id, server.scores[id]?.holes || {}])));
      if (server.group.submitted) return same ? 'same' : 'other';
      if (!same) return 'changed';
      server.group = { submitted: true, submittedAt: at }; return 'ok';
    }) } as any;
}
beforeEach(() => { store.clear(); A.sends.reset(); A.submission.error = ''; setup(); });

describe('what counts as the same card', () => {
  it('an empty hole and a missing hole are the same; a 4 and a "4" are the same; any other difference is not', () => {
    expect(holesSeen({ h2: 5, h1: 4, h3: null, h4: '' })).toEqual({ h1: '4', h2: '5' });
    const seen = cardSeen(['g1', 't1', 't2'], { t1: { holes: { h1: 4, h2: null } } });
    expect(seen).toEqual({ t1: { h1: '4' } });
    expect(sameCard(seen, { t1: { h1: '4' } })).toBe(true);
    expect(sameCard(seen, { t1: { h1: 5 } })).toBe(false);
    expect(sameCard(seen, { t1: { h1: 4, h2: 3 } })).toBe(false);
    expect(sameCard(seen, { t1: {} })).toBe(false);
    expect(sameCard(seen, { t1: { h1: 4 }, t2: { h1: 6 } })).toBe(false); // a score for someone the scorer saw none for
    expect(sameCard(seen, { t1: { h1: 4 }, t2: {} })).toBe(true);
  });
});

describe('Submit locks only the card the scorer saw', () => {
  it('the saved card is the one on the screen: locked, with exactly those scores sent for the check', async () => {
    A.submitScores(); await settle();
    expect(S.api!.submitCard).toHaveBeenCalledWith('events/current/groups/g1', 'events/current/scores', ['t1'], { t1: holesSeen(full()) }, expect.any(Number));
    expect(S.api!.update).not.toHaveBeenCalled(); // nothing but the checked submit touches the group
    expect(server.group.submitted).toBe(true); expect(S.groups[0].submitted).toBe(true);
    expect(A.submission.error).toBe(''); expect(A.submitWaiting()).toBe(false); expect(S.view).toBe('home');
  });
  it('a second phone changed a score while this one was on Review: not submitted, the card reopens with the message', async () => {
    server.scores.t1.holes.h7 = 6; // this phone still shows 4
    A.submitScores(); expect(S.view).toBe('home'); await settle();
    expect(server.group.submitted).toBe(false); expect(S.groups[0].submitted).toBe(false);
    expect(A.submission.error).toBe('Not submitted: a score changed on another phone. Check the card, then submit again.');
    expect(S.view).toBe('score'); expect(S.review).toBe(true); expect(A.submitWaiting()).toBe(false);
    // they look, the phone now shows the other phone's 6, and they submit again
    S.scores = { t1: { groupId: 'g1', holes: { ...full(), h7: 6 } } } as any;
    A.submitScores(); await settle();
    expect(server.group.submitted).toBe(true); expect(A.submission.error).toBe('');
  });
  it('a second phone cleared a hole: not submitted', async () => {
    server.scores.t1.holes.h3 = null;
    A.submitScores(); await settle();
    expect(server.group.submitted).toBe(false); expect(A.submission.error).toContain('Not submitted');
  });
  it('another phone already submitted the same scores: done, no message', async () => {
    server.group = { submitted: true, submittedAt: 5 };
    A.submitScores(); await settle();
    expect(S.groups[0].submitted).toBe(true); expect(A.submission.error).toBe(''); expect(A.submitWaiting()).toBe(false); expect(S.view).toBe('home');
  });
  it('another phone already submitted different scores: says so and points to the exec; the card stays locked', async () => {
    server.group = { submitted: true, submittedAt: 5 }; server.scores.t1.holes.h7 = 6;
    A.submitScores(); await settle();
    expect(A.submission.error).toBe('Another phone already submitted this card with different scores. Check with the exec.');
    expect(S.groups[0].submitted).toBe(true); expect(S.view).toBe('home'); expect(A.submitWaiting()).toBe(false);
  });
  it('waits for this phone’s own scores to be saved before it checks', async () => {
    let saved!: () => void; A.sends.track(1, new Promise<void>(r => { saved = r; }), ['t1:h18']);
    server.scores.t1.holes.h18 = null; // the server doesn't have this phone's last score yet
    A.submitScores(); await settle();
    expect(S.api!.submitCard).not.toHaveBeenCalled(); expect(S.groups[0].submitted).toBe(true); expect(A.submitWaiting()).toBe(true);
    server.scores.t1.holes.h18 = 4; saved(); await settle();
    expect(server.group.submitted).toBe(true); expect(A.submission.error).toBe('');
  });
  it('a card that is locked or gone: reopens with a message, and a failed score still blocks Submit at the tap', async () => {
    (S.api as any).submitCard = vi.fn().mockRejectedValue(Object.assign(new Error('denied'), { code: 'permission-denied' }));
    A.submitScores(); await settle();
    expect(S.groups[0].submitted).toBe(false); expect(A.submission.error).toContain('didn’t go through'); expect(A.submitWaiting()).toBe(false);
  });
});

describe('no signal: tap Submit and go', () => {
  it('goes through at the tap and sends when signal comes back; the check happens then', async () => {
    nav.onLine = false; S.online = false;
    A.submitScores(); await settle();
    expect(S.view).toBe('home'); expect(S.groups[0].submitted).toBe(true); expect(S.toast).toContain('when you have signal');
    expect(S.api!.submitCard).not.toHaveBeenCalled(); expect(server.group.submitted).toBe(false); expect(A.submitWaiting()).toBe(true);
    nav.onLine = true; S.online = true; await A.checkSubmit(); await settle();
    expect(server.group.submitted).toBe(true); expect(A.submitWaiting()).toBe(false); expect(A.submission.error).toBe('');
  });
  it('a dropped connection during the check is not a refusal: it stays waiting and goes through on the next try', async () => {
    const real = S.api!.submitCard;
    (S.api as any).submitCard = vi.fn().mockRejectedValue(Object.assign(new Error('offline'), { code: 'unavailable' }));
    A.submitScores(); await settle();
    expect(A.submitWaiting()).toBe(true); expect(S.groups[0].submitted).toBe(true); expect(A.submission.error).toBe('');
    (S.api as any).submitCard = real; await A.checkSubmit(); await settle();
    expect(server.group.submitted).toBe(true); expect(A.submitWaiting()).toBe(false);
  });
  it('signal comes back and another phone changed a score meanwhile: not submitted, card reopens', async () => {
    nav.onLine = false; S.online = false; A.submitScores(); await settle();
    server.scores.t1.holes.h2 = 7; nav.onLine = true; S.online = true; await A.checkSubmit(); await settle();
    expect(server.group.submitted).toBe(false); expect(S.groups[0].submitted).toBe(false);
    expect(A.submission.error).toContain('a score changed on another phone'); expect(S.view).toBe('score');
  });
  const reload = async () => { // a fresh page: new modules, same phone disk (localStorage)
    const api = S.api, kept = store.get('hickey:submit');
    vi.resetModules(); stubs();
    A = await import('../src/actions'); ({ S } = await import('../src/state'));
    setup(); S.api = api; return kept;
  };
  it('still sends after a reload', async () => {
    nav.onLine = false; S.online = false; A.submitScores(); await settle();
    const sv = server, kept = await reload(); server = sv; nav.onLine = false; S.online = false;
    expect(kept).toBeTruthy(); expect(S.groups[0].submitted).toBeFalsy(); // what the database says
    A.resumeSubmit(); await settle();
    expect(S.groups[0].submitted).toBe(true); expect(A.submitWaiting()).toBe(true); expect(sv.group.submitted).toBe(false); // shown as submitted, still waiting
    nav.onLine = true; S.online = true; await A.checkSubmit(); await settle();
    expect(sv.group.submitted).toBe(true); expect(A.submitWaiting()).toBe(false); expect(store.has('hickey:submit')).toBe(false);
  });
  it('after a reload the check still compares against what was on the screen at the tap', async () => {
    nav.onLine = false; S.online = false; A.submitScores(); await settle();
    const sv = server; await reload(); server = sv; server.scores.t1.holes.h9 = 3;
    A.resumeSubmit(); await settle();
    expect(sv.group.submitted).toBe(false); expect(S.groups[0].submitted).toBe(false);
    expect(A.submission.error).toBe('Not submitted: a score changed on another phone. Check the card, then submit again.');
    expect(store.has('hickey:submit')).toBe(false);
  });
  it('a submit kept by a different sign-in on this phone is left alone', async () => {
    nav.onLine = false; S.online = false; A.submitScores(); await settle();
    const sv = server; await reload(); server = sv; S.uid = 'someone-else';
    A.resumeSubmit(); await settle();
    expect(S.api!.submitCard).not.toHaveBeenCalled(); expect(S.groups[0].submitted).toBeFalsy();
  });
});
