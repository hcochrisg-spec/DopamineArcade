/* Mini Arcade: reaction, whack, colour clash, odd one out, number target, tic-tac-toe and nim. */
(function () {
  'use strict';

  const DA = window.DA;
  const el = DA.util.el;
  const pick = DA.util.pick;

  const COLORS = [
    { name: 'RED', hex: '#ff3b5c' },
    { name: 'BLUE', hex: '#2d7bff' },
    { name: 'GREEN', hex: '#39ff14' },
    { name: 'YELLOW', hex: '#ffd400' },
  ];

  DA.register({
    id: 'reaction-test',
    zone: 'arcade',
    mins: 1,
    energy: 3,
    xp: 25,
    title: 'Reaction Test',
    blurb: 'Wait for the pad to flash, then tap the instant it does.',
    play(root, run) {
      const total = 5;
      const times = [];
      let phase = 'idle'; // 'wait' | 'go' | 'idle'
      let goAt = 0;
      let timer = null;
      const status = el('p', { class: 'note', text: 'Tap the pad to begin.' });
      const pad = el('button', { class: 'pad', onclick: tap }, 'START');

      function arm() {
        clearTimeout(timer);
        phase = 'wait';
        pad.className = 'pad';
        pad.textContent = 'Wait…';
        status.textContent = 'Wait for it…';
        timer = run.later(go, 1200 + DA.util.rand(2600));
      }

      function go() {
        phase = 'go';
        goAt = performance.now();
        pad.className = 'pad go';
        pad.textContent = 'TAP!';
      }

      function tap() {
        if (run.done) return;
        if (phase === 'idle') {
          arm();
          return;
        }
        if (phase === 'wait') {
          clearTimeout(timer);
          DA.haptic('bad');
          status.textContent = 'Too early. Again.';
          arm();
          return;
        }
        const ms = Math.round(performance.now() - goAt);
        times.push(ms);
        phase = 'idle';
        DA.haptic('tap');
        if (ms < 250) DA.achieve('reaction-fast');
        status.textContent = `${ms} ms`;
        if (times.length === total) {
          const avg = Math.round(times.reduce((a, b) => a + b, 0) / total);
          run.finish({ score: `Average ${avg} ms`, xp: Math.max(15, 60 - Math.round(avg / 10)) });
          return;
        }
        pad.className = 'pad';
        pad.textContent = times.length < total ? 'Tap for next' : 'Done';
        status.textContent = `${times.length} of ${total} · tap to continue`;
      }

      root.append(pad, status);
    },
  });

  DA.register({
    id: 'whack-a-pixel',
    zone: 'arcade',
    mins: 1,
    energy: 3,
    xp: 25,
    title: 'Whack-a-Pixel',
    blurb: 'Hit the glowing square before it goes dark. Thirty seconds.',
    play(root, run) {
      let score = 0;
      let left = 30;
      let lit = -1;
      let gen = 0;
      const cells = Array.from({ length: 9 }, (_, i) => el('button', { class: 'cell', onclick: () => hit(i) }));
      const clock = el('div', { class: 'clock', text: '30' });

      function finish() {
        run.finish({ score: `${score} hit${score === 1 ? '' : 's'}`, xp: 10 + score * 3 });
      }

      function light() {
        const mine = ++gen;
        cells.forEach((c) => c.classList.remove('lit'));
        lit = DA.util.rand(9);
        cells[lit].classList.add('lit');
        const window = Math.max(420, 800 - score * 15);
        run.later(() => {
          if (mine !== gen) return;
          cells[lit].classList.remove('lit');
          lit = -1;
          light();
        }, window);
      }

      function hit(i) {
        if (run.done || i !== lit) return;
        score += 1;
        DA.haptic('good');
        light();
      }

      run.every(() => {
        left -= 1;
        clock.textContent = String(left);
        if (left <= 0) finish();
      }, 1000);

      light();
      root.append(clock, el('div', { class: 'grid3' }, cells));
    },
  });

  DA.register({
    id: 'stroop-blitz',
    zone: 'arcade',
    mins: 1,
    energy: 3,
    xp: 25,
    title: 'Colour Clash',
    blurb: 'Name the ink colour, not the word. Twelve rounds.',
    play(root, run) {
      const total = 12;
      let round = 0;
      let right = 0;
      let expected = null;
      const word = el('div', { class: 'stroop' });
      const opts = el('div', { class: 'options' });
      const counter = el('p', { class: 'note' });

      function ask() {
        const ink = pick(COLORS);
        const shown = Math.random() < 0.7 ? pick(COLORS.filter((c) => c !== ink)) : ink;
        expected = ink;
        word.textContent = shown.name;
        word.style.color = ink.hex;
        opts.replaceChildren(
          ...DA.util.shuffle(COLORS).map((c) => el('button', { class: 'opt', onclick: () => answer(c) }, c.name))
        );
        counter.textContent = `${round + 1} / ${total}`;
      }

      function answer(choice) {
        if (run.done) return;
        if (choice === expected) {
          right += 1;
          DA.haptic('good');
        } else {
          DA.haptic('bad');
        }
        round += 1;
        if (round === total) {
          run.finish({ score: `${right} of ${total} right`, xp: 5 + right * 3 });
          return;
        }
        ask();
      }

      ask();
      root.append(word, opts, counter);
    },
  });

  DA.register({
    id: 'odd-one-out',
    zone: 'arcade',
    mins: 5,
    energy: 2,
    xp: 30,
    title: 'Odd Tile Out',
    blurb: 'Find the one tile that is a shade off. It gets subtler each round.',
    play(root, run) {
      const rounds = 5;
      let round = 0;
      let right = 0;
      const grid = el('div', { class: 'odd-grid' });
      const note = el('p', { class: 'note' });

      function build() {
        const hue = DA.util.rand(360);
        const light = 45 + DA.util.rand(20);
        const diff = Math.max(3, 22 - round * 4);
        const odd = DA.util.rand(16);
        grid.replaceChildren(
          ...Array.from({ length: 16 }, (_, k) =>
            el('button', {
              class: 'odd-cell',
              style: { background: `hsl(${hue} 85% ${k === odd ? light + diff : light}%)` },
              onclick: () => choose(k === odd),
            })
          )
        );
        note.textContent = `Round ${round + 1} of ${rounds}`;
      }

      function choose(correct) {
        if (run.done) return;
        if (correct) {
          right += 1;
          DA.haptic('good');
        } else {
          DA.haptic('bad');
        }
        round += 1;
        if (round === rounds) {
          run.finish({ score: `${right} of ${rounds} spotted`, xp: 10 + right * 8 });
          return;
        }
        build();
      }

      build();
      root.append(grid, note);
    },
  });

  DA.register({
    id: 'sum-target',
    zone: 'arcade',
    mins: 5,
    energy: 2,
    xp: 35,
    title: 'Sum Target',
    blurb: 'Tap numbers to hit the target exactly. Overshoot and it resets.',
    play(root, run) {
      const rounds = 3;
      let round = 0;
      let solved = 0;
      let nums = [];
      let used = [];
      let target = 0;
      let total = 0;
      const head = el('div', { class: 'sum-head' });
      const pool = el('div', { class: 'sum-nums' });
      const note = el('p', { class: 'note' });

      function makePuzzle() {
        nums = Array.from({ length: 6 }, () => 1 + DA.util.rand(9));
        const subset = DA.util.shuffle(nums).slice(0, 2 + DA.util.rand(2));
        target = subset.reduce((a, b) => a + b, 0);
        used = nums.map(() => false);
        total = 0;
        draw();
        note.textContent = `Puzzle ${round + 1} of ${rounds}`;
      }

      function draw() {
        head.replaceChildren(
          el('span', { class: 'sum-target', text: `Target ${target}` }),
          el('span', { class: 'sum-total', text: `Total ${total}` })
        );
        pool.replaceChildren(
          ...nums.map((n, k) =>
            el('button', { class: 'sum-num', disabled: used[k], onclick: () => add(k) }, String(n))
          )
        );
      }

      function add(k) {
        if (run.done || used[k]) return;
        used[k] = true;
        total += nums[k];
        DA.haptic('tap');
        if (total === target) {
          solved += 1;
          DA.haptic('good');
          round += 1;
          if (round === rounds) {
            run.finish({ score: `${solved} of ${rounds} hit`, xp: 10 + solved * 10 });
            return;
          }
          makePuzzle();
          return;
        }
        if (total > target) {
          DA.haptic('bad');
          note.textContent = 'Overshot. Resetting.';
          makePuzzle();
          return;
        }
        draw();
      }

      makePuzzle();
      root.append(head, pool, note);
    },
  });

  DA.register({
    id: 'tictactoe-bot',
    zone: 'arcade',
    mins: 5,
    energy: 2,
    xp: 35,
    title: 'Grid Duel',
    blurb: 'Tic-tac-toe against a bot that sometimes blunders.',
    play(root, run) {
      const board = Array(9).fill('');
      let over = false;
      const status = el('p', { class: 'note', text: 'You are X. Your move.' });
      const cells = Array.from({ length: 9 }, (_, i) => el('button', { class: 'ttt', onclick: () => human(i) }));

      function paint() {
        cells.forEach((c, i) => {
          c.textContent = board[i];
          c.disabled = over || !!board[i];
        });
      }

      function human(i) {
        if (run.done || over || board[i]) return;
        board[i] = 'X';
        DA.haptic('tap');
        paint();
        if (finishIfOver()) return;
        status.textContent = 'Bot is thinking…';
        cells.forEach((c) => (c.disabled = true));
        run.later(bot, 350);
      }

      function bot() {
        if (run.done) return;
        const free = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        const move = Math.random() < 0.4 ? pick(free) : DA.logic.tttBestMove(board, 'O', 'X');
        board[move] = 'O';
        DA.haptic('tap');
        paint();
        if (finishIfOver()) return;
        status.textContent = 'Your move.';
      }

      function finishIfOver() {
        const w = DA.logic.tttWinner(board);
        if (!w) return false;
        over = true;
        paint();
        const won = w === 'X';
        const draw = w === 'draw';
        if (won) DA.achieve('beat-bot');
        run.finish({
          score: won ? 'You beat the bot' : draw ? 'A draw' : 'The bot wins',
          xp: won ? 60 : draw ? 25 : 10,
          win: won || draw,
        });
        return true;
      }

      paint();
      root.append(el('div', { class: 'grid3' }, cells), status);
    },
  });

  DA.register({
    id: 'nim-duel',
    zone: 'arcade',
    mins: 5,
    energy: 2,
    xp: 35,
    title: 'Stick Nim',
    blurb: 'Take 1 to 3 sticks. Whoever takes the last stick loses.',
    play(root, run) {
      let n = 15;
      let turn = 'you';
      const sticks = el('div', { class: 'sticks' });
      const status = el('p', { class: 'note', text: 'Your move.' });
      const btns = [1, 2, 3].map((k) => el('button', { class: 'btn primary', onclick: () => take(k) }, `Take ${k}`));

      function paint() {
        sticks.replaceChildren(...Array.from({ length: n }, () => el('i', { class: 'stick' })));
        btns.forEach((b, k) => (b.disabled = turn !== 'you' || k + 1 > n));
      }

      function take(k) {
        if (run.done || turn !== 'you' || k > n) return;
        n -= k;
        DA.haptic('tap');
        if (n === 0) {
          run.finish({ score: 'You took the last stick', xp: 10, win: false });
          return;
        }
        turn = 'bot';
        status.textContent = 'Bot is thinking…';
        paint();
        run.later(botMove, 600);
      }

      // Misère Nim with steps of 1 to 3: leave the opponent a count of 1 mod 4 when possible.
      function botMove() {
        if (run.done) return;
        let k = (n - 1) % 4;
        if (k === 0 || k > n) k = Math.min(n, 1 + DA.util.rand(3));
        n -= k;
        if (n === 0) {
          run.finish({ score: 'The bot took the last stick', xp: 40, win: true });
          return;
        }
        turn = 'you';
        status.textContent = 'Your move.';
        paint();
      }

      paint();
      root.append(sticks, el('div', { class: 'row' }, btns), status);
    },
  });
})();
