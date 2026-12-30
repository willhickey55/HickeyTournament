# CLAUDE.md — working notes for Claude

Read this first, then README.md.

## Who and what
- Owner: Will Hickey. Wants direct, plain, conversational replies.
- Family golf tournament every June, usually 3-4 teams, scramble. Site = live scoring (`/`) + History (`/history`).
- Repo willhickey55/HickeyTournament, branch `main`. Vercel serves `site/` (rewrites in vercel.json), no build step.
- Firebase project `hickey-tournament` (made Nov 26, 2026 with Will's OK: Spark, no Gemini, no Analytics, Google +
  Anonymous sign-in, Firestore nam5 production mode). Rules: `firebase/firestore.rules`.
- Code came from unh-golf `events-app/` on Nov 26, 2026. Fixes to shared scoring there may be worth copying over.

## Rules Will set (from unh-golf; same here)
- Never type passwords or do Google sign-ins. Will signs in himself.
- Get Will's explicit OK before publishing Firestore rules or changing account/security settings.
- Big changes: branch + PR + a preview (artifact) Will looks at before it goes live. Small fixes straight to `main`.
- Wording: "Exec", never "Organizer". The site stays out of Google (noindex meta + X-Robots-Tag header).
- Design taste: no "AI slop" look (status pills with dots, mono small-caps labels). Exec screens plain.

## Build and check
- `cd app && npm test && npm run build` (commit `site/index.html`). `npm run build:demo` -> `.preview/index.html`.
- Browser tests: Playwright with the preinstalled Chromium; abort Google Fonts requests or pages hang.

## History page (Nov 26)
- `lib/history.ts` (tested in test/history.test.ts): types, `records()` (most titles by player name ignoring case,
  repeat team names, lowest winning score by to-par when any year has it else strokes, biggest win / closest finish
  from the field), form <-> entry, `entryFromBoard`.
- `History.tsx`: page (newest year as the hero card, past champions, Records aside on laptops), `LastChamps` on the
  live page, exec editor (`S.histEdit`). Photos in `histphotos/{id}`, loaded per card (`loadHistPhoto`).
- Settings → "Save this year to History" (`saveYearToHistory`): team leaderboard -> that year's doc (same year = update).
- Routing: `S.page` from the path (`/history`, or `#history` in previews), `goPage` uses pushState. `SiteNav` strip.
- Start a new event keeps name, look, format, holes, course and pars (Will's tournament is the same every year).

## Status
- LIVE Nov 26, 2026: https://hickeytournament.vercel.app (Vercel project `hickeytournament`, team wh-golf, preset Other,
  root ./, no build). `firebase/firestore.rules` published Nov 26 7:56 PM with Will's OK (read back, same length).
  hickeytournament.vercel.app added to Firebase Auth authorized domains.
- GitHub flagged the Firebase web API key as a secret: expected (it's public by design); Will closes the alert.
  Optional: restrict the key to the site's referrers in Google Cloud.
- Vercel Web Analytics isn't on for this project, so /_vercel/insights/script.js 404s (harmless). Turn it on in Vercel
  if Will wants visit counts.
- Still to do (Will): sign in as exec once (creates events/current with the defaults), add past years on /history.
- Logo (Nov 26): Will's Hickey Family Tournament logo (cream badge, navy + green #1f4d3a). site/img: icon-64/180/192,
  preview.jpg (link preview); app/src/logo.webp = header badge, Look tab "Hickey logo" (event logo 'hickey', the default).
- Preview (example data): https://claude.ai/artifact/1fgg4zd88MTeVmzN3BZw3g
- Crosswinds (Nov 26): the tournament is always at Crosswinds Golf Club (Plymouth, MA), 27 holes in three nines (Jones,
  Ouimet, Zaharias, par 36 each). `lib/courses.ts` (pars from Will's will-golf-stats course doc) + `CrosswindsPick` at the
  top of Settings → Round: pick the front and back nine on the day, course name ("Crosswinds, Jones / Ouimet"; see Plain words) and pars
  fill in. Default course "Crosswinds Golf Club" with nothing picked. Tapping a picked nine un-picks it (Will, Nov 26):
  its holes keep their pars; "Crosswinds, back nine X" when only the back is picked. History editor suggests the six routes.

## Redesign (Nov 26; LIVE: PR #1 merged Nov 26 ~9:06 PM with Will's OK, branch `redesign` can be deleted; draft canvas https://claude.ai/artifact/Qjt7MCWX4VHWeEJocyB3dG)
- Will's picks: white page, logo's navy (#13233f) for text/buttons/cards, light gray fills (#f4f4f4), NO green outside the
  logo, Archivo throughout (800 for names, scores, headings; Caslon + Source Sans was tried and dropped). Built with the Hallmark + Impeccable floors in
  mind: no tracked capitals, no eyebrows, no middle-dot meta strings, no hard offset shadows, no decorative status dots.
- `Head.tsx`: `HomeHead` (see-through logo `logo-clear.png` centered, "Saturday, June 12", "Crosswinds, Jones and Ouimet
  nines" from `courseLine`, Leaderboard/History pills = `SiteNav pills`) and `HistoryHead`. The exec strip nav only shows
  in the exec view of the live page. `redesign.css` (imported last) applies to every screen, exec too since Nov 26 (Will: the exec
  board hadn't been redone); it forces --band navy. Look tab (Nov 26): main colour and "small text above the name"
  settings removed and the old header preview gone; name, tagline, picture, tab title remain. The exec view
  uses `HomeHead` too (logo, date, pills, Player view button), then the exec tabs. Event link = the site root (EVENT_PATH '/'). Scoring screens: same fonts and navy (`--k-royal` -> navy), layout unchanged.
- No team names (Will, Nov 26): `nameTeams()` in state.ts (runs in every `emit()`) sets each team's `name` to its
  players' first names ("Alex, Jake & Tom"; a shared first name gets the last initial); the stored name ("Team 1") is kept as `base` and shows only while a team is empty. The exec's
  team-name boxes are gone. History: no team-name fields; `teamLabel` = the players; "Repeat team champions" removed.
- One team (3 or 4 players) per tee time (Will, Nov 26): MyCard says "Your team" and "Your scorecard" when the group holds
  exactly one team. Exec: Groups by tee time, then Field → "Make each group a team". Demo "Scramble" = 4 teams of 3.
- Scoring screen has a leaderboard under the hole grid (`MiniBoard` in Scoring.tsx; hidden while the board is hidden).
- Fixed: the player scorecard's `table.sc9.teams` picked up base.css `.teams{display:grid}` (laptop layout broke);
  the class is `tms` now. The same bug is likely in unh-golf events-app (not changed there).
- Laptop layout (Will, Nov 26): >=1024px the live page is a grid (`.pl-grid` in Player.tsx / redesign.css): header, your
  team card + scorecard and last year's champions on the left (360px), leaderboard on the right. `main` and its `.wrap`
  are display:contents there. Phones unchanged (one column).

## Plain words (Dec 26; LIVE: PR #2 merged Dec 26 ~10:47 PM with Will's OK; branch `plain-words` can be deleted)
Still to do (Will): on the live site, flip both Board switches as exec and enter a score from a second phone (only the demo was testable here).
Ported by hand from unh-golf events-app (4d3213d, bd37422, 94999e2), in this site's own look. No rules, saved-data or scoring changes.
- No middle dots anywhere people see text. New course names save as "Crosswinds, Jones / Ouimet". `ninesOf()` reads both that
  and the old "Crosswinds · Jones / Ouimet"; `courseText()` shows old names without the dot. Saved data is never rewritten
  (editing a History year keeps its old course string unless the course box changes). A typed "Crosswinds Golf Club, Plymouth" is not a pick.
- No colored stripes on the left of boxes: thin border or light gray fill, warnings in red text.
- Labels are normal words, 13px or bigger, exec too ("Plain words" block at the end of redesign.css). "Not started", never a dash.
  Headings say Total / Points / Strokes. A team's players aren't listed again under its name. Help text is one short line; keep real warnings.
- Find-your-group card = `FindCard` (title + one button). Claim button: "Keep score for this group".
- Loading (`Loading` in Head.tsx) uses the live page's grid, logo and rows. `noteCard()` remembers the team card's height on
  the phone (localStorage `hickey:cardHeight`) so the leaderboard doesn't move when the page loads.
- Exec: slim header in Org.tsx (name, History, Player view, tabs); `SubHead`, `Flip` (whole-row switch) and `Act` (tap row) in ui.tsx, styles `.xh` / `.x-*`.
  Board: scoring switch (or a "Scoring is locked" link to Settings), leaderboard switch, "Share and save" list. Turning the leaderboard on saves
  visibility 'live' up to and on the event day, 'published' after. The Scores tab stays (scramble fixes happen there).
  Ryder Cup screens got only the wording, dot and stripe fixes.
- Stroke boxes (`table.sc`, `.pars` number inputs) have no side padding: it hid the numbers on phones.
- `lightonly.ts`: preview builds ignore dark mode. The live build doesn't use it.
- Leaderboard numbers (position, to par, thru, total) and the team card's score are Inter 600, not Archivo 800 (Will, Dec 26: hard to
  read). `parText()` in words.ts shows a real minus sign; `fmtPar` (hyphen) stays for the CSV. Names and headings stay Archivo.
- Two fonts only (Will, Dec 26): Archivo for words, Inter for leaderboard numbers, pop-ups and share pictures included. Don't add a third.
- The champions card on the live page shows through Dec 31 of the year they won (`champsUp`, Will, Dec 26); after that, History only.
- Settings → Format is an even 3 x 3 (`Seg cls="thirds"`).
- Running text is Archivo and navy now (it was falling back to the phone's own font in black, because `body` can't see #app's variables).

## Scoring check fixes (Dec 29-30; LIVE: PR #3 merged Dec 30 ~12:05 AM with Will's OK; branch `scoring-fixes` can be deleted)
From a full check Will asked for after fixing the same bugs in unh-golf (report: https://claude.ai/artifact/CdTzESTkfL5qw69eEHzfiG). No rules or saved-data changes.
- Score marks: `scoresize.ts` sets `--sv/--svf` (the score between − and +) and `--sm/--smf` (Review marks) as whole even px, used for
  width AND height, so the birdie circle / bogey square are true (they were 48 x 44.25). Numbers sit in a `.num-c` span
  (`text-box: trim-both cap alphabetic`), so the digit itself is centred; older browsers keep the old placement. Measured within 0.7px
  at 8 phone sizes (a "1" sits about 1px right: its own shape).
- A tie for first = co-champions (Will, Dec 29): `HistoryEntry.co`, `champsOf()`, `entryFromBoard` puts every pos-1 team in. History
  page, live champions card, Records (each co-champion gets a title; shared years stay out of biggest win / closest finish) and the
  editor ("Tied for first" tick on a field row) all know it. Old years without `co` read as before.
- Settings → History (`HistorySave` in Org.tsx): lists teams not finished and needs a second tap to save anyway; says when a tie
  will save co-champions; says when the leaderboard has changed since the year was saved (`historyState`, `sameResults`).
- "Clear hole N" under the score on the stroke scoring screen (tap twice): saves an empty hole. − still stops at 1.
- Failed saves are counted per card (`failedFor(gid)`): a refused save on one team no longer blocks Submit for another team on the
  same phone. The home card says which holes didn't save (`NotSaved` in Player.tsx), also after the card is locked.
- Exec: Format, Holes and the Crosswinds nines need a second tap once any score is in (`twice` in Org.tsx); pars show a note.
- Tests: test/fixes-dec29.test.ts, co-champion cases in history.test.ts, test/random-scramble.test.ts (500 rounds vs a separate sum).
- Decided by Will, Dec 30: Submit keeps working with no signal (no change for item 5).
- NOT done: (1) an offline phone's old score can overwrite a newer one, and (10) rules don't check values / signer / empty submit.
  Both need new Firestore rules, which couldn't be tested here (emulator download blocked). Only matters with two phones scoring
  one team; one scorer per team avoids it, and the exec can fix any card in the Scores tab.
  Also small: Holes 18 -> 9 -> 18 drops the back nine's name from the course line.
- Still to do (Will): look at the score shapes on a real iPhone; the live exec test from Plain words is still open.

## Newest score wins (Dec 30; LIVE: rules published Dec 30 ~12:25 AM with Will's OK (read back, same checksum as the repo file), then PR #4 merged; branch `newest-score-wins` can be deleted)
Will: an old score beating a newer one "might actually happen" (two phones on one team, one out of signal). The malicious-scorer rules
(values, signer, empty submit) he does NOT want: family event.
- Each score save carries `at.{hole}` = when it was entered (actions.ts, `scoreQ` writer; Undo stamps it too). New rule on
  `scores/{id}` (`holesNotOlder`): a save that changes h1..h18 must not have an older `at` than the saved one. `at` added to the allowed
  keys. Saves with no `at` pass, and the exec is not held to it. Ryder-only keys (h1_2, s1_pid) are not checked.
- A save turned away that way isn't a failed save: `turnedAway()` drops this phone's copy, and 1.5 s later, if the card is still open and
  the database holds a different score for the hole, clears the failure and says "Hole 7 was changed on another phone...". Anything else
  refused stays "not saved". `S.serverScores` = the database's scores without this phone's overlay.
- Order used: rules first (they accept the old page), then the page. Keep that order for any future change to what a save carries.
- How the rule was checked (no emulator here): Firebase console Rules Playground, with a temporary copy of the two functions pointed at a
  history doc (draft only, removed before publishing). A save with an older stamp was denied; the draft compiled. NOT checked: the
  scorer's whole path with a real team (no groups/roster/scores exist yet), and nothing on real phones.
- Rules gotcha found: `a || b` is true when `a` errors and `b` is true, and events/current has `holes: 18` (a number), so never
  test score rules against the event doc.
- Live rule test, Dec 30 (Will asked Claude to run it): a temporary group `zztest` made in the Firebase console, then saves sent over
  Firestore's REST API as two anonymous scorers. 15 of 15 as expected: second score saved; an older score for the same hole refused
  (also when bundled with a newer one); a newer one saved; a clear saved; a save with no `at` saved; saves before joining / before
  keeping score / after submit refused. Test docs and the two anonymous accounts deleted afterwards with Will's OK.
  Not covered: a real phone going offline, and the "changed on another phone" message on the live site.
- Still to do (Will), optional now: the same thing on two real phones. As exec make a team and group, keep score from two phones, put one in airplane mode, enter a
  score on it, enter a different score for the same hole on the other, then turn airplane mode off: the later one should stay.
  Also check a plain second score saves (if every save after the first is refused, the new rule is wrong: put back the Nov 26 version
  from the console's rules history).

## Dec 30 catch-up (LIVE: PR #5 merged Dec 30 ~11:10 AM with Will's OK; branch `dec30-catchup` can be deleted; preview https://claude.ai/artifact/W7ojmBgxXY11Q6yzeYAysa)
Everything Will changed on the UNH sites Dec 29-30, from his patch (applied cleanly on 7a58143), plus the checked Submit. No rules,
saved-data or scoring changes.
- Scoring screen: the hole is in the navy band (`ScHead` + `HoleBar` in Scoring.tsx): "← Leaderboard" and the format, "Hole 12" / "Par 4",
  the holes either side as the arrows, in playing order. No white hole bar, logo row or "You're keeping score" chip. No word after the
  running score. Bottom button 60px in every state; all holes in = "Review scores" / "All 18 holes are in". Next hole's arrow is drawn (`.sc-arr`).
- After Next hole the score stays BIG for 5 seconds (`GoBackFloat`: back link, "Birdie", the number). Will turned down a one-line version.
  More than one team on the card keeps the small bar.
- `Roll.tsx`: `RollNum` (score rolls up on plus, down on minus; drawing only, the save never waits) and `Fold` (History's Full results).
  Reduced motion: the patch's `.roll>*{animation:none}` lost to `.roll>.out/.in`; fixed here, still wrong in unh-golf.
- Tournament day: phones get a short header (`.hh.day`, `onDay` in Head.tsx), leaderboard 233px higher at 375. `noteDate()` remembers the
  date (localStorage `hickey:date`) so Loading matches. Other days and laptops unchanged.
- A big button that's off is the same button faded. A withdrawn team (`status`) doesn't block its card (`groupDone`); exec sees
  "Submitted with holes missing".
- Submit locks a card only if the saved card is the one the scorer saw (`lib/submit.ts`, `submitCard` in api/*, `checkSubmit` in actions.ts).
  The screen's scores are remembered at the tap (localStorage `hickey:submit`); once this phone's saves have settled, one transaction reads
  the group and its score docs, compares, and writes only `submitted` + `submittedAt`. Differs: card reopens on Review with "Not submitted:
  a score changed on another phone...". Already submitted elsewhere: same scores = done, different = "check with the exec". No signal:
  goes through at the tap (shown submitted on this phone via `laySubmit`), checked when signal is back, also after a reload.
  The transaction only reads score docs it knows exist (a member can't read a missing one unless the board is shown).
- Checked: 170 tests (test/submit-check.test.ts, withdrawn.test.ts), Chrome at 320/375/390/430 + laptop on the demo. Known: at 320x568
  WITH the demo bar the big card overlaps the team row; without it (the real site) it doesn't.
- NOT checked: the transaction against live Firebase and its rules, a real offline reload, a real iPhone.
- Still to do (Will): two real phones on one team. On phone A go to Review; on phone B change a score; before A's screen shows it
  (or with A in airplane mode), submit on A. It should come back "Not submitted". Then a plain submit should lock the card.
