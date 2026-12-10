# Dopamine Arcade

A playground for the brain. Six zones, 36 playable activities, a Surprise Me button that launches
something at random, and a session clock for people who choose 1, 5, 15 or 30 minutes.

Source: <https://github.com/hcochrisg-spec/DopamineArcade>

Built as an installable mobile PWA: plain HTML, CSS and JavaScript, no build step, no dependencies,
no accounts, no ads, no subscriptions. Progress lives in `localStorage` on the device.

## Run it

There is nothing to install or compile.

```bash
# any static server works; the app only needs the files as they are
python3 -m http.server 8080
# then open http://localhost:8080
```

Opening `index.html` straight from the file system mostly works too, but the service worker (offline
play) and the manifest only load over `http`/`https`.

Deploying is copying the folder to any static host (GitHub Pages, Netlify, Cloudflare Pages, S3).
No environment variables, no server, no API keys.

### Install on a phone

- **iOS / iPadOS (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** menu → *Install app* / *Add to Home screen*.

It then opens full screen with the dark theme and works offline after the first visit.

## Test it

Open `tests.html` in a browser (for example `http://localhost:8080/tests.html`, or
`/tests.html` on the deployed site). It runs ~50 checks and mounts every activity once:

- the whole catalogue: 30+ activities, unique ids, every zone has at least four, every duration and
  energy level present;
- the XP curve and level round trip;
- answer matching (case, spaces, articles);
- the Caesar cipher forwards and back;
- Lights Out press rules and that a scramble is never already solved;
- tic-tac-toe win detection and that the bot takes wins and blocks losses;
- Tower of Hanoi move legality and that 2ⁿ − 1 moves solves n disks;
- answer-option generation (unique, positive, never the answer);
- a smoke test that mounts each of the 36 activities without throwing.

The page reports a pass/fail summary and puts the same data on `window.__daSelfTest`.

## What is in it

| Zone | Activities |
| --- | --- |
| **Brain Games** | Lights Out, Tower Protocol (Hanoi), Memory Grid, Riddle Desk, Riddle Rush, Brain Trivia, Sequence Lab, Equation Rush (15 min), The Long Haul (30 min) |
| **Build Something** | Invention Roulette, Startup Factory, Constraint Sprint, Invention Marathon (15 min) |
| **Rabbit Hole** | Did You Know?, Science Mysteries, Strange History, Tech Discoveries, Mystery Recall, Fact or Fiction |
| **Mini Arcade** | Reaction Test, Whack-a-Pixel, Colour Clash (Stroop), Odd Tile Out, Sum Target, Grid Duel (tic-tac-toe bot), Stick Nim, Lights Marathon (30 min) |
| **Hacker Mode** | Terminal Quest, Bug Hunt, Cipher Lab, Password Audit, Binary Basics |
| **What If?** | What If Machine, Quick Hypotheticals, You Wake Up in 1994 (story), The One-Press Button (story) |

All of them are real, playable rounds: they generate their content, take input, score it and pay XP.
Nothing is a placeholder screen.

## The loop

- **Surprise Me** starts a session at the chosen length and energy and opens a random activity that
  fits both. Wrong-level guesses are technically paid for: it matches the allotted minutes first, then
  falls back to anything.
- **Sessions** (1, 5, 15, 30 min) show a floating countdown. Finish on time and you get a small
  bonus; end early and you keep the XP you already earned but get no bonus. A finished round can
  continue with *Next round* while the clock runs.
- **XP and levels** come from finishes, with a +10 first-time bonus per activity. Levels unlock
  themes in the Vault.
- **Achievements** (13 of them) are granted by finishing things, playing in all six zones, using
  Surprise Me, and by in-game feats like a sub-250 ms reaction or a perfect Memory Grid.
- **Unlockable content:** five colour themes and the *Ideas* you keep from the Build Something zone.

## Layout

```
index.html              app shell: header, view, session bar, tab bar
styles.css              the whole visual system (dark, neon, arcade)
manifest.webmanifest    PWA metadata
sw.js                   offline cache (bump CACHE when files change)
icons/                  app icon (SVG, plus a maskable variant)
js/core.js              save data, XP, achievements, sessions, screens, activity API
js/quiz.js              shared multiple-choice and typed-answer round helpers
js/games-brain.js       Brain Games zone
js/games-build.js       Build Something zone
js/games-rabbit.js      Rabbit Hole zone
js/games-arcade.js      Mini Arcade zone
js/games-hacker.js      Hacker Mode zone
js/games-whatif.js      What If? zone and the story engine
js/games-long.js        the long-form 15 and 30 minute tiers
js/main.js              boot: service worker, then DA.start()
tests.html              self-test page
```

### Adding an activity

An activity is a plain object handed to `DA.register` from any zone file:

```js
DA.register({
  id: 'my-game',
  zone: 'arcade',           // brain | build | rabbit | arcade | hacker | whatif
  mins: 5,                   // 1 | 5 | 15 | 30
  energy: 2,                 // 1 chill | 2 focus | 3 wired
  xp: 30,
  title: 'My Game',
  blurb: 'One line, no more.',
  play(root, run) {
    root.append(myNode);
    // run.finish({ score: 'text', xp: 30, win: true }) ends the round;
    // everything scheduled with run.later / run.every is cleared automatically.
  },
});
```

Registration runs before `DA.start()` and rejects a missing blurb, duration, energy or `play`, and
duplicate ids, so a broken activity fails loudly instead of showing an empty screen. `DA.quiz` and
`DA.typed` in `js/quiz.js` build a whole round from a question list when a game does not need custom
interaction.

## Data and privacy

One `localStorage` key, `dopamineArcade.v1`: XP, plays per activity, achievements, kept ideas,
settings and theme. No network requests at runtime, no analytics, no accounts. *Reset all progress* in
the Vault erases it.

## Platform notes

- **PWA rather than a native build.** This project is tagged as a web app, so the app is an installable
  PWA (the fallback the brief allows). It is fully touch sized: 48–58 px targets, safe-area padding,
  no hover-only affordances, portrait-first layout.
- **Haptics.** The *Haptics* switch in the Vault gates every buzz, implemented with
  `navigator.vibrate`. iOS browsers do not expose the Vibration API, so on an iPhone it is a silent
  no-op; on Android the taps and win patterns play. A native wrapper could swap `haptic()` in
  `js/core.js` for `UINotificationFeedbackGenerator` / `UIImpactFeedbackGenerator` without touching
  the games.
- **Reduced motion** is respected through `prefers-reduced-motion`.
