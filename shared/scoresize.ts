/* Scoring screens (score.css): every size follows the phone. --H / --W on <html> = the window's height / width
   in px; score.css turns them into clamp() sizes with a floor and a ceiling (taps never under 44px).
   Plain function, no preact (src/shared can't import it). Call once at startup; safe to call again. */
let on = false;
export function scoreSizes(el: HTMLElement = document.documentElement) {
  const set = () => {
    const H = Math.round(innerHeight), W = Math.round(innerWidth);
    el.style.setProperty('--H', H + 'px'); el.style.setProperty('--W', W + 'px');
    // Score marks (Dec 29): the birdie circle and bogey square were ovals and rectangles (48 x 44.25 at 375 wide), because
    // their width and height came from two different clamp()s that land on fractions. Each mark's size is worked out
    // here instead, once, as a whole even number of pixels, and used for both width and height.
    const px = (lo: number, v: number, hi: number, even = false) => { const n = Math.round(Math.min(hi, Math.max(lo, v))); return (even ? n - (n % 2) : n) + 'px'; };
    el.style.setProperty('--sv', px(50, Math.min(H * .074, W * .16), 66, true));   // the score between − and +
    el.style.setProperty('--svf', px(30, H * .046, 42));                           // its number
    el.style.setProperty('--sm', px(28, H * .04, 36, true));                       // a mark on Review scores
    el.style.setProperty('--smf', px(17, H * .024, 21));
  };
  set();
  if (!on) { on = true; addEventListener('resize', set); addEventListener('orientationchange', set); }
}
