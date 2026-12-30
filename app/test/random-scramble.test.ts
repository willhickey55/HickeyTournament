/* 500 random scramble rounds, totals compared with a separate plain calculation. */
import { describe, expect, it } from 'vitest';
import { teamRows, groupDone, type Ctx } from '../src/lib/scoring';
import { DEFAULT_EVENT } from '../src/lib/event';

let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));

describe('random scramble rounds', () => {
  it('500 rounds match a separate calculation', () => {
    let rounds = 0, rowsChecked = 0, ties = 0;
    for (let r = 0; r < 500; r++) {
      const holes = rnd() < 0.15 ? 9 : 18;
      const pars = Array.from({ length: 18 }, () => ri(3, 5));
      const nT = ri(3, 4);
      const teams = Array.from({ length: nT }, (_, i) => ({ id: 't' + i, name: 'Team ' + String.fromCharCode(68 - i), groupId: 'g' + i, order: i }));
      const groups = teams.map((_t, i) => ({ id: 'g' + i, name: 'Group ' + (i + 1), start: rnd() < 0.3 ? 10 : 1, order: i, scorers: [], submitted: false }));
      const players = teams.flatMap((t, i) => [0, 1, 2].map(k => ({ id: `p${i}${k}`, name: `P${i}${k}`, teamId: t.id, groupId: 'g' + i, order: k, status: '' })));
      const scores: Record<string, any> = {};
      const mine: Record<string, { strokes: number; rel: number; thru: number }> = {};
      teams.forEach((t, i) => {
        // how many holes this team has played, in its own play order; sometimes none, sometimes all, sometimes a gap
        const start = holes === 18 ? groups[i].start : 1;
        const seq = Array.from({ length: holes }, (_, k) => ((start - 1 + k) % holes) + 1);
        const played = rnd() < 0.5 ? holes : ri(0, holes);
        const hs: Record<string, number> = {}; let strokes = 0, rel = 0, thru = 0;
        seq.slice(0, played).forEach(h => { if (rnd() < 0.03) return; const v = Math.max(1, pars[h - 1] + ri(-2, 2)); hs['h' + h] = v; strokes += v; rel += v - pars[h - 1]; thru++; });
        if (holes === 9 && rnd() < 0.3) hs['h12'] = 4; // a stray back-nine score left over on a 9-hole day must not count
        scores[t.id] = { groupId: 'g' + i, holes: hs };
        mine[t.id] = { strokes, rel, thru };
      });
      const c = { ev: { ...DEFAULT_EVENT, format: 'scramble', holes, pars }, players, teams, groups, scores } as unknown as Ctx;
      const rows = teamRows(c);
      // every team with a score is on the board, with my numbers
      const want = teams.filter(t => mine[t.id].thru > 0);
      expect(rows.map(x => x.u.id).sort()).toEqual(want.map(t => t.id).sort());
      rows.forEach(row => {
        const m = mine[row.u.id];
        expect([row.strokes, row.rel, row.thru, row.done]).toEqual([m.strokes, m.rel, m.thru, m.thru === holes]);
        // position = 1 + number of teams with a strictly better score to par
        const better = want.filter(t => mine[t.id].rel < m.rel).length, same = want.filter(t => mine[t.id].rel === m.rel).length;
        expect([row.pos, row.tie]).toEqual([better + 1, same > 1]);
        if (same > 1) ties++;
        rowsChecked++;
      });
      // order on the board never puts a worse score above a better one
      for (let i = 1; i < rows.length; i++) expect(rows[i].rel).toBeGreaterThanOrEqual(rows[i - 1].rel);
      // a card counts as finished only when every hole has a score
      teams.forEach((t, i) => expect(groupDone(c, groups[i] as any)).toBe(mine[t.id].thru === holes));
      rounds++;
    }
    console.log(`rounds ${rounds}, board rows checked ${rowsChecked}, rows in a tie ${ties}`);
  });
});
