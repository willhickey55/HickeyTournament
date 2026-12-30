/* Two small motions (styles at the end of redesign.css, both off with reduced motion).
   RollNum: the score between − and +. A higher score rolls up, a lower one rolls down. Only the drawing moves: the score is
   saved and read out at once, so fast tapping never waits. Give it key={hole}, so changing holes doesn't roll.
   Fold: what's under a row opens and closes smoothly. Its contents stay drawn, out of reach, while it closes. */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

type Was = { n: number; up: boolean; k: number };
export function RollNum({ n, par }: { n: number; par: number }) {
  const r = useRef<{ n: number; was?: Was }>({ n }), c = r.current;
  // "Par" (nothing entered) counts as par, so − from there rolls down
  if (c.n !== n) r.current = { n, was: { n: c.n, up: n ? n >= (c.n || par) : false, k: (c.was?.k || 0) + 1 } };
  const w = r.current.was;
  if (!w) return <span class="num-c">{n || 'Par'}</span>;
  return <span class={'roll' + (w.up ? '' : ' dn')}><span key={'o' + w.k} class="num-c out" aria-hidden="true">{w.n || 'Par'}</span><span key={'i' + w.k} class="num-c in">{n || 'Par'}</span></span>;
}

const MS = 260; // a little over the .24s in redesign.css
export function Fold({ open, children }: { open: boolean; children?: ComponentChildren }) {
  const last = useRef<ComponentChildren>(null);
  const [settled, setSettled] = useState(open); // differs from `open` only while it moves
  if (open) last.current = children;
  useEffect(() => {
    if (settled === open) return;
    const t = setTimeout(() => { if (!open) last.current = null; setSettled(open); }, MS);
    return () => clearTimeout(t);
  }, [open]);
  return <div class={'fold' + (open ? ' on' : '') + (open && settled ? ' rest' : '')} inert={!open}><div>{last.current}</div></div>;
}
