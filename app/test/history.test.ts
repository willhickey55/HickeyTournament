import { describe, expect, it } from 'vitest';
import { champsOf, champsUp, cleanNames, entryFromBoard, entryToForm, formToEntry, records, sameResults, scoreText, type HistoryEntry } from '../src/lib/history';

const T = (name: string, players: string[], score: number | null, toPar: number | null) => ({ name, players, score, toPar });
const E = (year: number, champ: ReturnType<typeof T>, field: ReturnType<typeof T>[] = []): HistoryEntry => ({ id: 'y' + year, year, champ, field });

describe('history', () => {
  it('splits player names on commas, ampersands and "and"', () => {
    expect(cleanNames('Will Hickey, Dad & Uncle  Mike and Jack')).toEqual(['Will Hickey', 'Dad', 'Uncle Mike', 'Jack']);
  });
  it('shows a score both ways, one way or not at all', () => {
    expect(scoreText({ score: 64, toPar: -8 })).toBe('64 (−8)');
    expect(scoreText({ score: null, toPar: 0 })).toBe('E');
    expect(scoreText({ score: 70, toPar: null })).toBe('70');
    expect(scoreText({ score: null, toPar: null })).toBe('');
  });
  it('counts titles per player, ignoring case and spaces', () => {
    const r = records([E(2024, T('A', ['Will', 'Dad'], 64, -8)), E(2025, T('B', ['will ', 'Mom'], 62, -10)), E(2023, T('C', ['Dad'], 66, -6))]);
    expect(r.titles.find(t => t.name === 'Will')).toMatchObject({ n: 2, years: [2024, 2025] });
    expect(r.titles.map(t => t.n)).toEqual([2, 2, 1]);
    expect(r.lowest?.e.year).toBe(2025);
  });
  it('uses to par for the lowest score when any year has it', () => {
    const r = records([E(2020, T('Old', ['X'], 60, null)), E(2021, T('New', ['Y'], 66, -6))]);
    expect(r.lowest?.e.year).toBe(2021);
  });
  it('finds the biggest win and the closest finish from the field', () => {
    const r = records([
      E(2024, T('A', ['a'], 64, -8), [T('B', ['b'], 68, -4)]),
      E(2025, T('C', ['c'], 62, -10), [T('D', ['d'], 63, -9)]),
      E(2023, T('E', ['e'], 65, -7), []),
    ]);
    expect(r.biggest).toMatchObject({ by: 4 }); expect(r.biggest?.e.year).toBe(2024);
    expect(r.closest).toMatchObject({ by: 1 }); expect(r.closest?.e.year).toBe(2025);
  });
  it('team titles only list repeat winners', () => {
    const r = records([E(2024, T('Hickey Boys', ['a'], 64, -8)), E(2025, T('hickey boys', ['b'], 62, -10)), E(2023, T('Other', ['c'], 65, -7))]);
    expect(r.teamTitles).toEqual([{ name: 'Hickey Boys', n: 2, years: [2024, 2025] }]);
  });
  it('builds a year from the final leaderboard', () => {
    const e = entryFromBoard(2027, '2027-06-12', 'Home CC', [
      { pos: 1, name: 'Team 2', players: ['a', 'b'], strokes: 62, rel: -10 },
      { pos: 2, name: 'Team 1', players: ['c'], strokes: 65, rel: -7 },
    ]);
    expect(e?.champ).toMatchObject({ name: 'Team 2', toPar: -10, score: 62 });
    expect(e?.field).toHaveLength(1);
    expect(entryFromBoard(2027, '', '', [])).toBeNull();
  });
  it('checks the form and round-trips an entry', () => {
    const blank = entryToForm(null);
    expect(formToEntry({ ...blank, year: '' })).toMatch(/year/);
    expect(formToEntry({ ...blank, year: '2019' })).toMatch(/winning/);
    const out = formToEntry({ ...blank, year: '2019', players: 'Will, Dad', toPar: 'E', score: '72', field: [{ name: 'Mom team', players: 'Mom', score: '', toPar: '+2' }, { name: '', players: '', score: '', toPar: '' }] });
    expect(out).toMatchObject({ year: 2019, champ: { players: ['Will', 'Dad'], toPar: 0, score: 72 }, field: [{ name: '', players: ['Mom'], toPar: 2, score: null }] });
    const f = entryToForm({ id: 'x', ...(out as any) });
    expect(f).toMatchObject({ year: '2019', players: 'Will, Dad', toPar: 'E', score: '72' });
  });
});

describe('champions on the live page', () => {
  it('stay up through December 31 of the year they won, then move to History only', () => {
    expect(champsUp({ year: 2027 }, new Date(2027, 5, 13))).toBe(true);
    expect(champsUp({ year: 2027 }, new Date(2027, 11, 31, 23, 59))).toBe(true);
    expect(champsUp({ year: 2027 }, new Date(2028, 0, 1))).toBe(false);
    expect(champsUp(undefined)).toBe(false);
  });
});

describe('co-champions (Will, Dec 29: a tie for first is shared)', () => {
  const rows = [
    { pos: 1, name: '', players: ['Alex', 'Jake'], strokes: 68, rel: -4 },
    { pos: 1, name: '', players: ['Sam', 'Ben'], strokes: 68, rel: -4 },
    { pos: 3, name: '', players: ['Chris'], strokes: 72, rel: 0 },
  ];
  it('saves every team tied for first as a champion, not the first one in the alphabet', () => {
    const e = entryFromBoard(2027, '2027-06-12', 'Crosswinds', rows)!;
    expect(champsOf(e).map(t => t.players)).toEqual([['Alex', 'Jake'], ['Sam', 'Ben']]);
    expect(e.co).toHaveLength(1);
    expect(e.field!.map(t => [t.players, t.pos])).toEqual([[['Chris'], 3]]);
    // an outright win has no co-champions at all
    expect('co' in entryFromBoard(2027, '', '', [rows[0], rows[2]])!).toBe(false);
  });
  it('gives each co-champion the title, and keeps a shared title out of the margin records', () => {
    const tie: HistoryEntry = { id: 'a', ...entryFromBoard(2027, '', '', rows)! };
    const r = records([tie, E(2026, T('', ['Alex', 'Jake'], 66, -6), [T('', ['Sam', 'Ben'], 70, -2)])]);
    expect(r.titles.find(t => t.name === 'Sam')).toMatchObject({ n: 1, years: [2027] });
    expect(r.titles.find(t => t.name === 'Alex')).toMatchObject({ n: 2, years: [2026, 2027] });
    expect(r.biggest?.e.year).toBe(2026); expect(r.closest?.e.year).toBe(2026);
  });
  it('keeps co-champions through the editor form', () => {
    const tie: HistoryEntry = { id: 'a', ...entryFromBoard(2027, '2027-06-12', 'Crosswinds', rows)! };
    const f = entryToForm(tie);
    expect(f.field.map(r => [r.players, !!r.tied])).toEqual([['Sam, Ben', true], ['Chris', false]]);
    const out = formToEntry(f) as Exclude<ReturnType<typeof formToEntry>, string>;
    expect(out.co).toMatchObject([{ players: ['Sam', 'Ben'], score: 68, toPar: -4, pos: 1 }]);
    expect(out.field).toMatchObject([{ players: ['Chris'] }]);
    // ticking "Tied for first" on a row with blank score boxes takes the champions' score
    const typed = formToEntry({ ...entryToForm(null), year: '2019', players: 'Will, Dad', score: '64', toPar: '-8', field: [{ name: '', players: 'Mom, Owen', score: '', toPar: '', tied: true }] }) as any;
    expect(typed.co).toMatchObject([{ players: ['Mom', 'Owen'], score: 64, toPar: -8 }]);
  });
  it('tells a saved year from a leaderboard that has changed since', () => {
    const saved = entryFromBoard(2027, '', '', rows)!;
    expect(sameResults(saved, entryFromBoard(2027, 'other date', 'other course', [rows[1], rows[0], rows[2]])!)).toBe(true);
    // a score fixed after saving: the third team is now the outright winner
    const fixed = [{ ...rows[2], pos: 1, strokes: 66, rel: -6 }, { ...rows[0], pos: 2 }, { ...rows[1], pos: 2 }];
    expect(sameResults(saved, entryFromBoard(2027, '', '', fixed)!)).toBe(false);
    // the same scores, but one team is no longer a champion
    expect(sameResults(saved, { champ: saved.champ, field: [...saved.co!, ...saved.field!] })).toBe(false);
  });
});
