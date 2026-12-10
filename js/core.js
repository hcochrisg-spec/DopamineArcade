/* Dopamine Arcade core: save data, XP, achievements, sessions and the screen shell.
   Zone files register their activities with DA.register; main.js calls DA.start(). */
(function () {
  'use strict';

  const DA = (window.DA = window.DA || {});
  const STORE_KEY = 'dopamineArcade.v1';
  const SESSION_MIN_LEFT_SEC = 20;
  const ENERGY_LABEL = { 1: 'Chill', 2: 'Focus', 3: 'Wired' };

  const $ = (selector) => document.querySelector(selector);

  const util = {
    rand: (n) => Math.floor(Math.random() * n),
    pick: (list) => list[Math.floor(Math.random() * list.length)],
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    // Wrong positive integers close to `answer`, all distinct.
    distractors(answer, count = 3) {
      const out = [];
      for (const off of util.shuffle([-1, 1, -2, 2, -3, 3, 4, -4, 5, -5, 6, 7, 10, -10])) {
        const v = answer + off;
        if (v > 0 && v !== answer && !out.includes(v)) out.push(v);
        if (out.length === count) break;
      }
      return out;
    },
    el(tag, attrs, ...kids) {
      const node = document.createElement(tag);
      for (const key in attrs || {}) {
        const value = attrs[key];
        if (value === null || value === undefined || value === false) continue;
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key === 'style') Object.assign(node.style, value);
        else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
        else node.setAttribute(key, value === true ? '' : String(value));
      }
      for (const kid of kids.flat()) {
        if (kid === null || kid === undefined || kid === false) continue;
        node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
      }
      return node;
    },
  };
  const el = util.el;

  // Pure game logic, kept free of the DOM so it can be tested.
  const logic = {
    xpForLevel: (level) => 50 * (level - 1) * (level - 1),
    levelFromXp: (xp) => Math.floor(Math.sqrt(xp / 50)) + 1,

    normalizeAnswer: (text) =>
      String(text).toLowerCase().trim().replace(/^(a|an|the)\s+/, '').replace(/[^a-z0-9]/g, ''),

    caesar: (text, shift) =>
      text.replace(/[A-Z]/g, (ch) => String.fromCharCode((((ch.charCodeAt(0) - 65 + shift) % 26) + 26) % 26 + 65)),

    lightsPress(board, size, index) {
      const next = board.slice();
      const r = Math.floor(index / size);
      const c = index % size;
      const flip = (rr, cc) => {
        if (rr >= 0 && rr < size && cc >= 0 && cc < size) next[rr * size + cc] = !next[rr * size + cc];
      };
      flip(r, c);
      flip(r - 1, c);
      flip(r + 1, c);
      flip(r, c - 1);
      flip(r, c + 1);
      return next;
    },
    // Built by pressing random cells from the solved board, so it is always solvable.
    lightsScramble(size, presses) {
      let board = new Array(size * size).fill(false);
      for (let i = 0; i < presses; i++) board = logic.lightsPress(board, size, util.rand(size * size));
      return board.some(Boolean) ? board : logic.lightsScramble(size, presses);
    },

    tttWinner(b) {
      const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      for (const [a, c, d] of lines) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
      return b.every(Boolean) ? 'draw' : null;
    },
    // Perfect play by minimax, preferring the centre, then corners, when scores tie.
    tttBestMove(board, bot = 'O', human = 'X') {
      const score = (b, turn, depth) => {
        const w = logic.tttWinner(b);
        if (w === bot) return 10 - depth;
        if (w === human) return depth - 10;
        if (w === 'draw') return 0;
        const scores = [];
        for (let i = 0; i < 9; i++) {
          if (b[i]) continue;
          const next = b.slice();
          next[i] = turn;
          scores.push(score(next, turn === bot ? human : bot, depth + 1));
        }
        return turn === bot ? Math.max(...scores) : Math.min(...scores);
      };
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (board[i]) continue;
        const next = board.slice();
        next[i] = bot;
        best = Math.max(best, score(next, human, 1));
      }
      const preference = [4, 0, 2, 6, 8, 1, 3, 5, 7];
      for (const i of preference) {
        if (board[i]) continue;
        const next = board.slice();
        next[i] = bot;
        if (score(next, human, 1) === best) return i;
      }
      return board.findIndex((cell) => !cell);
    },

    // pegs: three stacks of disk sizes, bottom first. Returns false when the move is illegal.
    hanoiMove(pegs, from, to) {
      if (from === to || pegs[from].length === 0) return false;
      const disk = pegs[from][pegs[from].length - 1];
      const top = pegs[to][pegs[to].length - 1];
      if (top !== undefined && top < disk) return false;
      pegs[to].push(pegs[from].pop());
      return true;
    },
  };

  const ZONES = [
    { id: 'brain', name: 'Brain Games', blurb: 'Logic, riddles, memory and trivia.' },
    { id: 'build', name: 'Build Something', blurb: 'Invention challenges and ridiculous startups.' },
    { id: 'rabbit', name: 'Rabbit Hole', blurb: 'Facts, mysteries, strange history and tech.' },
    { id: 'arcade', name: 'Mini Arcade', blurb: 'Reactions, patterns, number puzzles and strategy.' },
    { id: 'hacker', name: 'Hacker Mode', blurb: 'Terminal, debugging and cipher puzzles.' },
    { id: 'whatif', name: 'What If?', blurb: 'Hypotheticals and choose-your-own stories.' },
  ];

  const THEMES = [
    { id: 'neon', name: 'Neon Purple', level: 1, a: '#b026ff', b: '#2d7bff', c: '#00f0ff' },
    { id: 'ice', name: 'Ice Cyan', level: 3, a: '#00f0ff', b: '#6fb4ff', c: '#e8fbff' },
    { id: 'magenta', name: 'Magenta Storm', level: 5, a: '#ff2bd6', b: '#7b2cff', c: '#00e5ff' },
    { id: 'matrix', name: 'Green Signal', level: 7, a: '#39ff14', b: '#00ff9c', c: '#c6ff00' },
    { id: 'sunset', name: 'Sunset Pop', level: 10, a: '#ff7a00', b: '#ff2d75', c: '#ffd400' },
  ];

  function defaults() {
    return {
      xp: 0,
      done: {},
      achievements: {},
      stats: { surprises: 0, sessions: 0 },
      settings: { haptics: true, theme: 'neon', minutes: 5, energy: 2 },
      inventions: [],
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        const base = defaults();
        return Object.assign(base, saved, { settings: Object.assign(base.settings, saved.settings || {}) });
      }
    } catch (err) {
      /* unreadable save: start fresh */
    }
    return defaults();
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (err) {
      /* storage blocked or full: keep playing */
    }
  }

  const state = load();
  const activities = [];

  function total(s) {
    return Object.values(s.done).reduce((n, v) => n + v, 0);
  }
  function zoneDone(s, zoneId) {
    return activities.some((a) => a.zone === zoneId && s.done[a.id]);
  }

  const ACHIEVEMENTS = [
    { id: 'first-play', title: 'First Spark', desc: 'Finish an activity', test: (s) => total(s) >= 1 },
    { id: 'ten-games', title: 'Hooked', desc: 'Finish 10 activities', test: (s) => total(s) >= 10 },
    { id: 'fifty-games', title: 'Dopamine Addict', desc: 'Finish 50 activities', test: (s) => total(s) >= 50 },
    { id: 'all-zones', title: 'Full Tour', desc: 'Play in all six zones', test: (s) => ZONES.every((z) => zoneDone(s, z.id)) },
    { id: 'lucky-5', title: 'Lucky Dip', desc: 'Press Surprise Me 5 times', test: (s) => s.stats.surprises >= 5 },
    { id: 'level-5', title: 'Arcade Veteran', desc: 'Reach level 5', test: (s) => logic.levelFromXp(s.xp) >= 5 },
    { id: 'marathon', title: 'Marathon Brain', desc: 'Finish a full 30 minute session' },
    { id: 'reaction-fast', title: 'Lightning Thumbs', desc: 'React in under 250 ms' },
    { id: 'memory-perfect', title: 'Photographic', desc: 'Clear every Memory Grid round' },
    { id: 'lights-solved', title: 'Light Bringer', desc: 'Solve Lights Out' },
    { id: 'beat-bot', title: 'Bot Breaker', desc: 'Beat the tic-tac-toe bot' },
    { id: 'flag-found', title: 'Root Access', desc: 'Capture the flag in Terminal Quest' },
    { id: 'hanoi-master', title: 'Tower Master', desc: 'Solve Tower Protocol in the minimum moves' },
  ];

  let toastTimer = null;
  function toast(message) {
    const node = $('#toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 2400);
  }

  function haptic(kind) {
    if (!state.settings.haptics || typeof navigator.vibrate !== 'function') return;
    const patterns = { tap: 8, good: 18, bad: [60, 40, 60], win: [25, 40, 25, 40, 70] };
    navigator.vibrate(patterns[kind] || 8);
  }

  function achieve(id) {
    if (state.achievements[id]) return;
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return;
    state.achievements[id] = Date.now();
    save();
    toast(`Achievement unlocked: ${a.title}`);
    haptic('win');
  }

  function checkAchievements() {
    for (const a of ACHIEVEMENTS) {
      if (a.test && !state.achievements[a.id] && a.test(state)) achieve(a.id);
    }
  }

  function button(label, onclick, kind = 'ghost') {
    return el('button', { class: `btn ${kind}`, onclick }, label);
  }

  const ui = {
    button,
    options(labels, onPick) {
      return el(
        'div',
        { class: 'options' },
        labels.map((label, k) => el('button', { class: 'opt', onclick: (event) => onPick(k, event.currentTarget) }, label))
      );
    },
  };

  // ---------- sessions ----------

  let session = null; // { minutes, energy, endsAt, ticker, warned }

  function sessionSeconds() {
    return session ? Math.max(0, Math.ceil((session.endsAt - Date.now()) / 1000)) : 0;
  }

  function startSession(minutes, energy) {
    endSession();
    session = { minutes, energy, endsAt: Date.now() + minutes * 60000, ticker: null, warned: false };
    session.ticker = setInterval(tickSession, 1000);
    state.stats.sessions += 1;
    save();
    renderSessionBar();
  }

  // A session finished on time pays a bonus; one ended early pays nothing.
  function endSession() {
    if (!session) return;
    const expired = sessionSeconds() === 0;
    const minutes = session.minutes;
    clearInterval(session.ticker);
    session = null;
    if (expired) {
      const bonus = minutes * 5;
      state.xp += bonus;
      save();
      if (minutes >= 30) achieve('marathon');
      toast(`Session complete: +${bonus} XP`);
    }
    checkAchievements();
    renderHeader();
    renderSessionBar();
  }

  function stopSession() {
    leaveActivity();
    endSession();
    renderHome();
  }

  function tickSession() {
    renderSessionBar();
    if (!session || sessionSeconds() > 0) return;
    if (!current || current.done) return endSession();
    if (!session.warned) {
      session.warned = true;
      toast("Time's up. Finish this round to wrap the session.");
    }
  }

  function renderSessionBar() {
    const bar = $('#session-bar');
    bar.hidden = !session;
    if (!session) return;
    const s = sessionSeconds();
    $('#session-time').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  // Random activity that fits the minutes left and the energy level, avoiding a repeat.
  function pickActivity(maxMins, energy, exclude) {
    const tiers = [
      (a) => a.mins <= maxMins && a.energy <= energy,
      (a) => a.mins <= maxMins,
      () => true,
    ];
    for (const fits of tiers) {
      const pool = activities.filter((a) => fits(a) && a.id !== exclude);
      if (pool.length) return util.pick(pool);
    }
    return util.pick(activities);
  }

  function launchNext(exclude) {
    const minsLeft = Math.max(1, Math.ceil(sessionSeconds() / 60));
    launch(pickActivity(minsLeft, session.energy, exclude), renderHome);
  }

  function surpriseMe() {
    leaveActivity();
    if (session && sessionSeconds() === 0) endSession();
    if (!session) startSession(state.settings.minutes, state.settings.energy);
    state.stats.surprises += 1;
    save();
    checkAchievements();
    launchNext(null);
  }

  // ---------- activity lifecycle ----------

  let current = null; // the running activity's api

  function leaveActivity() {
    if (current) {
      current.cleanup();
      current = null;
    }
  }

  // The api a game receives: timers that stop when the round ends, and finish().
  function makeRun(activity, root) {
    const cleanups = [];
    const run = {
      root,
      done: false,
      later(fn, ms) {
        const id = setTimeout(() => {
          if (!run.done) fn();
        }, ms);
        cleanups.push(() => clearTimeout(id));
        return id;
      },
      every(fn, ms) {
        const id = setInterval(() => {
          if (!run.done) fn();
        }, ms);
        cleanups.push(() => clearInterval(id));
        return id;
      },
      onExit(fn) {
        cleanups.push(fn);
      },
      haptic,
      cleanup() {
        run.done = true;
        cleanups.splice(0).forEach((fn) => fn());
      },
      finish(result = {}) {
        if (run.done) return;
        run.cleanup();
        finishRound(activity, root, result);
      },
    };
    return run;
  }

  function finishRound(activity, root, result) {
    const win = result.win !== false;
    const gained = Math.round(result.xp ?? activity.xp) + (state.done[activity.id] ? 0 : 10);
    const before = logic.levelFromXp(state.xp);
    state.done[activity.id] = (state.done[activity.id] || 0) + 1;
    state.xp += gained;
    save();
    const after = logic.levelFromXp(state.xp);
    if (after > before) toast(`Level ${after} reached. New unlocks in the Vault.`);
    checkAchievements();
    renderHeader();
    haptic(win ? 'win' : 'bad');
    root.replaceChildren(resultCard(activity, result, win, gained));
  }

  function resultCard(activity, result, win, gained) {
    const actions = [];
    if (session) {
      const left = sessionSeconds();
      if (left >= SESSION_MIN_LEFT_SEC) actions.push(button('Next round', () => launchNext(activity.id), 'primary'));
      actions.push(
        button(left > 0 ? 'End session' : 'Finish session', () => {
          leaveActivity();
          endSession();
          renderHome();
        }, actions.length ? 'ghost' : 'primary')
      );
    } else {
      actions.push(button('Play again', () => launch(activity), 'primary'));
      actions.push(button('Surprise me', surpriseMe));
    }
    actions.push(button('Arcade', renderHome));
    return el(
      'div',
      { class: 'result' },
      el('div', { class: 'result-kicker', text: win ? 'Cleared' : 'Round over' }),
      el('h2', { text: activity.title }),
      el('p', { class: 'result-score', text: result.score || '' }),
      el('div', { class: 'xp-gain', text: `+${gained} XP` }),
      el('div', { class: 'result-actions' }, actions)
    );
  }

  function launch(activity, back = () => renderZone(activity.zone)) {
    leaveActivity();
    const root = el('div', { class: 'game' });
    const run = makeRun(activity, root);
    current = run;
    const zone = ZONES.find((z) => z.id === activity.zone);
    const head = el(
      'div',
      { class: 'game-head' },
      el('button', { class: 'btn ghost small', onclick: () => { leaveActivity(); back(); } }, '‹ Back'),
      el('div', { class: 'game-title' }, el('small', { text: zone.name }), el('h2', { text: activity.title }))
    );
    mount(el('section', { class: 'screen enter' }, head, root));
    try {
      activity.play(root, run);
    } catch (err) {
      console.error(err);
      root.textContent = 'This round hit a snag. Go back and pick another.';
    }
  }

  // ---------- screens ----------

  let currentTab = 'home';

  function mount(node) {
    $('#view').replaceChildren(node);
    window.scrollTo(0, 0);
  }

  function setTabs() {
    document.querySelectorAll('[data-tab]').forEach((btn) => btn.classList.toggle('on', btn.dataset.tab === currentTab));
  }

  function renderHeader() {
    const level = logic.levelFromXp(state.xp);
    const floor = logic.xpForLevel(level);
    const ceil = logic.xpForLevel(level + 1);
    $('#level').textContent = `LV ${level}`;
    $('#xp-fill').style.width = `${Math.round(((state.xp - floor) / (ceil - floor)) * 100)}%`;
    $('#xp-text').textContent = `${state.xp} XP`;
  }

  function applyTheme() {
    const t = THEMES.find((x) => x.id === state.settings.theme) || THEMES[0];
    const style = document.documentElement.style;
    style.setProperty('--a', t.a);
    style.setProperty('--b', t.b);
    style.setProperty('--c', t.c);
  }

  function segmented(options, current, onPick) {
    return el(
      'div',
      { class: 'seg' },
      options.map(([value, label]) =>
        el('button', { class: 'seg-btn', 'aria-pressed': value === current ? 'true' : 'false', onclick: () => onPick(value) }, label))
    );
  }

  function renderHome() {
    leaveActivity();
    currentTab = 'home';
    setTabs();
    const s = state.settings;
    const surprise = el(
      'button',
      { class: 'surprise', onclick: surpriseMe },
      el('small', { text: 'Launch something random now' }),
      el('strong', { text: 'SURPRISE ME' })
    );
    const panel = el(
      'div',
      { class: 'panel' },
      el('div', { class: 'label', text: 'How long?' }),
      segmented([[1, '1 min'], [5, '5 min'], [15, '15 min'], [30, '30 min']], s.minutes, (v) => {
        s.minutes = v;
        save();
        renderHome();
      }),
      el('div', { class: 'label', text: 'Energy?' }),
      segmented([[1, 'Chill'], [2, 'Focus'], [3, 'Wired']], s.energy, (v) => {
        s.energy = v;
        save();
        renderHome();
      })
    );
    const zones = el('div', { class: 'zones' }, ZONES.map(zoneCard));
    mount(el('section', { class: 'screen enter' }, surprise, panel, el('h3', { class: 'section-title', text: 'ZONES' }), zones));
  }

  function zoneCard(zone) {
    const list = activities.filter((a) => a.zone === zone.id);
    const played = list.filter((a) => state.done[a.id]).length;
    return el(
      'button',
      { class: 'zone-card', onclick: () => renderZone(zone.id) },
      el('span', { class: 'zone-num', text: String(ZONES.indexOf(zone) + 1).padStart(2, '0') }),
      el('strong', { text: zone.name }),
      el('small', { text: zone.blurb }),
      el('em', { text: `${played} / ${list.length} played` })
    );
  }

  function renderZone(zoneId) {
    leaveActivity();
    currentTab = 'home';
    setTabs();
    const zone = ZONES.find((z) => z.id === zoneId);
    const list = activities.filter((a) => a.zone === zoneId);
    mount(
      el(
        'section',
        { class: 'screen enter' },
        el(
          'div',
          { class: 'game-head' },
          el('button', { class: 'btn ghost small', onclick: renderHome }, '‹ Arcade'),
          el('div', { class: 'game-title' }, el('h2', { text: zone.name }), el('small', { text: zone.blurb }))
        ),
        el('div', { class: 'list' }, list.map(activityCard))
      )
    );
  }

  function activityCard(a) {
    const plays = state.done[a.id] || 0;
    return el(
      'button',
      { class: 'activity', onclick: () => launch(a) },
      el(
        'div',
        { class: 'activity-top' },
        el('strong', { text: a.title }),
        el('span', { class: 'tag', text: plays ? `x${plays}` : 'NEW' })
      ),
      el('small', { text: a.blurb }),
      el('em', { text: `~${a.mins} min · ${ENERGY_LABEL[a.energy]}` })
    );
  }

  function renderVault() {
    leaveActivity();
    currentTab = 'vault';
    setTabs();
    const level = logic.levelFromXp(state.xp);
    const floor = logic.xpForLevel(level);
    const ceil = logic.xpForLevel(level + 1);
    const pct = Math.round(((state.xp - floor) / (ceil - floor)) * 100);
    const levelPanel = el(
      'div',
      { class: 'panel level-panel' },
      el('div', { class: 'big-level', text: String(level) }),
      el(
        'div',
        { class: 'level-meta' },
        el('strong', { text: `${state.xp} XP total` }),
        el('div', { class: 'bar' }, el('i', { style: { width: `${pct}%` } })),
        el('small', { text: `${ceil - state.xp} XP to level ${level + 1}` })
      )
    );
    const stats = el(
      'div',
      { class: 'stats' },
      statBox('Played', total(state)),
      statBox('Sessions', state.stats.sessions),
      statBox('Surprises', state.stats.surprises),
      statBox('Ideas', state.inventions.length)
    );
    const achievements = el(
      'div',
      { class: 'ach-grid' },
      ACHIEVEMENTS.map((a) => {
        const got = !!state.achievements[a.id];
        return el(
          'div',
          { class: `ach${got ? ' got' : ''}` },
          el('strong', { text: got ? a.title : 'Locked' }),
          el('small', { text: a.desc })
        );
      })
    );
    const themes = el(
      'div',
      { class: 'themes' },
      THEMES.map((t) => {
        const unlocked = level >= t.level;
        const active = state.settings.theme === t.id;
        return el(
          'button',
          {
            class: `theme${active ? ' active' : ''}`,
            disabled: !unlocked,
            onclick: () => {
              state.settings.theme = t.id;
              save();
              applyTheme();
              renderVault();
            },
          },
          el('span', { class: 'swatch', style: { background: `linear-gradient(90deg, ${t.a}, ${t.b}, ${t.c})` } }),
          el('strong', { text: t.name }),
          el('small', { text: unlocked ? (active ? 'Equipped' : 'Tap to equip') : `Unlocks at level ${t.level}` })
        );
      })
    );
    const settings = el(
      'div',
      { class: 'panel' },
      el('button', {
        class: 'btn ghost wide',
        text: `Haptics: ${state.settings.haptics ? 'On' : 'Off'}`,
        onclick: () => {
          state.settings.haptics = !state.settings.haptics;
          save();
          renderVault();
        },
      }),
      el('div', { class: 'spacer' }),
      el('button', { class: 'btn danger wide', onclick: resetProgress }, 'Reset all progress')
    );
    mount(
      el(
        'section',
        { class: 'screen enter' },
        levelPanel,
        stats,
        el('h3', { class: 'section-title', text: 'ACHIEVEMENTS' }),
        achievements,
        el('h3', { class: 'section-title', text: 'UNLOCKABLE THEMES' }),
        themes,
        el('h3', { class: 'section-title', text: 'SETTINGS' }),
        settings
      )
    );
  }

  function statBox(label, value) {
    return el('div', { class: 'stat' }, el('strong', { text: String(value) }), el('small', { text: label }));
  }

  function resetProgress() {
    if (!window.confirm('Erase XP, achievements and unlocks on this device?')) return;
    leaveActivity();
    if (session) {
      clearInterval(session.ticker);
      session = null;
    }
    Object.assign(state, defaults());
    save();
    applyTheme();
    renderHeader();
    renderSessionBar();
    renderVault();
    toast('Progress reset');
  }

  // ---------- registration and start ----------

  DA.state = state;
  DA.save = save;
  DA.util = util;
  DA.logic = logic;
  DA.ui = ui;
  DA.data = {};
  DA.zones = ZONES;
  DA.themes = THEMES;
  DA.achievements = ACHIEVEMENTS;
  DA.activities = activities;
  DA.haptic = haptic;
  DA.achieve = achieve;
  DA.toast = toast;

  DA.register = function (activity) {
    const valid =
      activity &&
      activity.id &&
      activity.title &&
      activity.blurb &&
      ZONES.some((z) => z.id === activity.zone) &&
      [1, 5, 15, 30].includes(activity.mins) &&
      [1, 2, 3].includes(activity.energy) &&
      typeof activity.play === 'function';
    if (!valid) throw new Error(`Invalid activity: ${activity && activity.id}`);
    if (activities.some((a) => a.id === activity.id)) throw new Error(`Duplicate activity: ${activity.id}`);
    activities.push(Object.assign({ xp: 10 }, activity));
  };

  DA.start = function () {
    applyTheme();
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => (btn.dataset.tab === 'vault' ? renderVault() : renderHome()));
    });
    $('#session-stop').addEventListener('click', stopSession);
    renderHeader();
    renderHome();
  };
})();
