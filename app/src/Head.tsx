/* The redesign's header for the public pages (Will, Nov 26): white page, the Hickey logo big at the top, the day and
   the course under it, then the two pages as pill buttons. Exec screens have their own slim header (Org.tsx). */
import { courseText, ninesOf } from './lib/courses';
import { dayPhase } from './lib/time';
import type { EventDoc } from './lib/types';
import { E, S } from './state';
import { HICKEY_LOGO, SecHead, SiteNav, ViewSwitch, logoOf } from './ui';
import clearLogo from './logo-clear.png';

/** On the white page the Hickey logo is drawn without its cream square (an uploaded picture shows as it is). */
export const pageLogo = (src: string) => (src === HICKEY_LOGO ? clearLogo : src);

/** "Saturday, June 12" (no year: the logo carries it). */
export const longDate = (d: string) => (d ? new Date(d + 'T12:00').toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) : '');

/** "Crosswinds, Jones and Ouimet nines" once the nines are picked, else the course as typed. */
export function courseLine(e: Pick<EventDoc, 'course'>) {
  const [a, b] = ninesOf(e.course);
  if (a && b) return `Crosswinds, ${a} and ${b} nines`;
  if (a) return `Crosswinds, ${a} nine`;
  if (b) return `Crosswinds, ${b} nine`;
  return courseText(e.course);
}

/** On the day of the tournament phones get a short header, so the leaderboard starts higher (redesign.css, .hh.day). */
const onDay = () => !!E().date && dayPhase(E()) === 'today';
/* The date is remembered, so the loading page has the same header as the page it turns into. */
const DAY_KEY = 'hickey:date';
export const noteDate = () => { try { localStorage.setItem(DAY_KEY, E().date || ''); } catch (_) { /* private mode */ } };
const dayLoading = () => { try { const date = localStorage.getItem(DAY_KEY); return !!date && dayPhase({ date }) === 'today'; } catch (_) { return false; } };

export function HomeHead() {
  const e = E(), logo = pageLogo(logoOf(e));
  return (
    <header class={'hh' + (onDay() ? ' day' : '')}><div class="wrap">
      {S.canOrg ? <div class="hh-exec"><ViewSwitch /></div> : null}
      {logo ? <img class="hh-logo" src={logo} alt="" /> : null}
      <div class="hh-facts"><h1 class={'hh-name' + (logo ? ' sr' : '')}>{e.name}</h1>
      {e.date ? <p class="hh-date">{longDate(e.date)}</p> : null}
      {courseLine(e) ? <p class="hh-course">{courseLine(e)}</p> : null}
      {e.tagline ? <p class="hh-course">{e.tagline}</p> : null}</div>
      <SiteNav pills />
    </div></header>
  );
}

export function HistoryHead({ years, first }: { years: number; first: number }) {
  const logo = pageLogo(logoOf(E()));
  return (
    <header class="hh hh-hist"><div class="wrap">
      {S.canOrg ? <div class="hh-exec"><ViewSwitch /></div> : null}
      <div class="hh-row">
        {logo ? <img class="hh-logo sm" src={logo} alt="" /> : null}
        <div><h1 class="hh-title">History</h1>
          <p class="hh-course">{years ? `${years} ${years === 1 ? 'tournament' : 'tournaments'} since ${first}` : 'Every champion, every year'}</p></div>
      </div>
      <SiteNav pills />
    </div></header>
  );
}

/* How tall the team card part was the last time this phone showed the page (0 = no card at the top), so the placeholder
   leaves the same room. First visit: the "Playing today?" card. */
const CARD_KEY = 'hickey:cardHeight';
export const noteCard = () => { try { localStorage.setItem(CARD_KEY, String(Math.round(document.querySelector<HTMLElement>('.pl-card')?.offsetHeight || 0))); } catch (_) { /* private mode */ } };
const cardHeight = () => { try { const v = localStorage.getItem(CARD_KEY); return v == null ? 128 : +v || 0; } catch (_) { return 128; } };

/** First load (see pageReady in state.ts): the live page's own shape, with the same grid, logo, card and rows, so nothing
    moves when the real thing arrives. The grey bars hold still with reduced motion on (polish.css). */
export const LoadingBody = () => {
  const h = cardHeight();
  return <>
    {h ? <div class="pl-card sk-top" style={`height:${h}px`}><span class="sk sk-card" />{h > 240 ? <span class="sk sk-rest" /> : null}</div> : null}
    <div class="pl-board"><SecHead title="Leaderboard" />
      <div class="lb">{[0, 1, 2, 3, 4].map(i => <div class={'lbrow sk-row' + (i ? '' : ' head')}><span class="sk" /></div>)}</div></div>
  </>;
};
export function Loading() {
  return (
    <div class="pl-grid" role="status" aria-label="Loading">
      <div class="pl-head"><header class={'hh' + (dayLoading() ? ' day' : '')}><div class="wrap">
        <img class="hh-logo" src={clearLogo} alt="" /><div class="hh-facts"><span class="sk sk-date" /><span class="sk sk-course" /></div><SiteNav pills />
      </div></header></div>
      <main class="pl-main"><div class="wrap event-results"><LoadingBody /></div></main>
    </div>
  );
}
