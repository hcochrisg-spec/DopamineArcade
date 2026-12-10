/* Long-form activities: the 15 and 30 minute tiers. Everything is generated, so it never runs dry. */
(function () {
  'use strict';

  const DA = window.DA;
  const el = DA.util.el;
  const rand = DA.util.rand;
  const pick = DA.util.pick;

  function mmss(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function numberOptions(answer) {
    return DA.util.shuffle([answer, ...DA.util.distractors(answer, 3)]);
  }

  // One question at a time, scoring itself, until the clock or the lives run out.
  function endlessRound(root, run, opts) {
    const { clockSeconds, lives: startLives, make, xp } = opts;
    let left = clockSeconds;
    let lives = startLives;
    let solved = 0;
    let locked = false;

    const clock = el('div', { class: 'clock', text: mmss(left) });
    const question = el('h3', { class: 'question' });
    const options = el('div', { class: 'options' });
    const status = el('p', {
      class: 'note',
      text: startLives ? `Three lives · solve as many as you can` : 'Solve as many as you can',
    });

    function draw() {
      locked = false;
      const item = make();
      status.textContent = startLives ? `Lives ${lives} · solved ${solved}` : `Solved ${solved}`;
      question.textContent = item.text;
      options.replaceChildren(
        ...item.options.map((value) =>
          el('button', { class: 'opt', onclick: (event) => answer(item, value, event.currentTarget) }, String(value))
        )
      );
    }

    function answer(item, value, btn) {
      if (locked) return;
      locked = true;
      const right = value === item.answer;
      options.querySelectorAll('.opt').forEach((b) => {
        b.disabled = true;
        if (Number(b.textContent) === item.answer) b.classList.add('good');
      });
      if (right) {
        solved += 1;
        DA.haptic('good');
      } else {
        DA.haptic('bad');
        if (startLives) {
          lives -= 1;
          btn.classList.add('bad');
          if (lives <= 0) {
            run.finish({ score: `${solved} solved before the lives ran out`, xp: Math.round(xp * 0.3), win: false });
            return;
          }
        } else {
          btn.classList.add('bad');
        }
      }
      status.textContent = `${right ? 'Right' : `It was ${item.answer}`} · solved ${solved}`;
      run.later(draw, right ? 320 : 900);
    }

    run.every(() => {
      left -= 1;
      clock.textContent = mmss(left);
      if (left <= 0) run.finish({ score: `${solved} solved in ${Math.round(clockSeconds / 60)} minutes`, xp });
    }, 1000);

    draw();
    root.append(clock, question, options, status);
  }

  DA.register({
    id: 'equation-rush',
    zone: 'brain',
    mins: 15,
    energy: 3,
    xp: 60,
    title: 'Equation Rush',
    blurb: 'Fifteen minutes of quick sums and products. Wrong answers only cost a moment.',
    play(root, run) {
      endlessRound(root, run, {
        clockSeconds: 15 * 60,
        lives: 0,
        xp: 60,
        make() {
          const kind = rand(3);
          if (kind === 0) {
            const a = 2 + rand(12);
            const b = 2 + rand(12);
            return { text: `${a} × ${b} =`, answer: a * b, options: numberOptions(a * b) };
          }
          if (kind === 1) {
            const a = 24 + rand(60);
            const b = 3 + rand(20);
            return { text: `${a} + ${b} =`, answer: a + b, options: numberOptions(a + b) };
          }
          const big = 30 + rand(60);
          const small = 3 + rand(20);
          return { text: `${big} − ${small} =`, answer: big - small, options: numberOptions(big - small) };
        },
      });
    },
  });

  DA.register({
    id: 'long-haul',
    zone: 'brain',
    mins: 30,
    energy: 2,
    xp: 90,
    title: 'The Long Haul',
    blurb: 'Thirty minutes, three lives, endless generated puzzles. How far do you get?',
    play(root, run) {
      endlessRound(root, run, {
        clockSeconds: 30 * 60,
        lives: 3,
        xp: 90,
        make() {
          const kind = rand(3);
          if (kind === 0) {
            const start = 1 + rand(9);
            const step = 2 + rand(6);
            const series = Array.from({ length: 4 }, (_, k) => start + step * k);
            const answer = start + step * 4;
            return { text: `${series.join(', ')}, ?`, answer, options: numberOptions(answer) };
          }
          if (kind === 1) {
            const start = 1 + rand(4);
            const series = Array.from({ length: 4 }, (_, k) => start * 2 ** k);
            const answer = start * 16;
            return { text: `${series.join(', ')}, ?`, answer, options: numberOptions(answer) };
          }
          const a = 3 + rand(9);
          const b = 3 + rand(9);
          const c = 2 + rand(9);
          return { text: `${a} × ${b} + ${c} =`, answer: a * b + c, options: numberOptions(a * b + c) };
        },
      });
    },
  });

  DA.register({
    id: 'lights-marathon',
    zone: 'arcade',
    mins: 30,
    energy: 3,
    xp: 80,
    title: 'Lights Marathon',
    blurb: 'An endless Lights Out. Every board you clear makes the next one bigger.',
    play(root, run) {
      let left = 30 * 60;
      let cleared = 0;
      let size = 3;
      let board = [];
      let cells = [];
      const clock = el('div', { class: 'clock', text: mmss(left) });
      const status = el('p', { class: 'note', text: 'Clear every light.' });
      const grid = el('div', { class: 'lights' });

      function build() {
        board = DA.logic.lightsScramble(size, 3 + (size - 3) * 4);
        grid.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
        grid.replaceChildren(...board.map((_, i) => el('button', { class: 'light', onclick: () => press(i) })));
        cells = Array.from(grid.children);
        paint();
        status.textContent = `Board ${cleared + 1} · ${size}×${size} · clear every light`;
      }

      function paint() {
        cells.forEach((cell, i) => cell.classList.toggle('on', board[i]));
      }

      function press(i) {
        if (run.done) return;
        board = DA.logic.lightsPress(board, size, i);
        DA.haptic('tap');
        paint();
        if (!board.every((on) => !on)) return;
        cleared += 1;
        DA.haptic('good');
        size = Math.min(5, size + 1);
        build();
      }

      run.every(() => {
        left -= 1;
        clock.textContent = mmss(left);
        if (left <= 0) run.finish({ score: `${cleared} board${cleared === 1 ? '' : 's'} cleared`, xp: 80 });
      }, 1000);

      build();
      root.append(clock, grid, status);
    },
  });

  DA.register({
    id: 'invention-marathon',
    zone: 'build',
    mins: 15,
    energy: 2,
    xp: 55,
    title: 'Invention Marathon',
    blurb: 'Fifteen minutes of prompts. Sketch in your head, keep what is good.',
    play(root, run) {
      const THINGS = ['umbrella', 'kettle', 'bicycle', 'alarm clock', 'backpack', 'shower', 'laundry basket', 'doorbell', 'pillow', 'staircase'];
      const TRICKS = ['no thumbs', 'no sense of smell', 'a fear of heights', 'double height', 'no hands', 'a hearing aid', 'one shoe size too small'];
      const TWISTS = [
        'It must cost under £5 to make.',
        'It must work without electricity.',
        'It must be repairable with a single tool.',
        'It has to survive a washing machine.',
        'It must not use plastic.',
        'It has to be built from one material.',
      ];

      let left = 15 * 60;
      let kept = 0;
      let shown = '';
      const clock = el('div', { class: 'clock', text: mmss(left) });
      const card = el('div', { class: 'idea' });
      const counter = el('p', { class: 'note', text: 'Keep the ideas worth keeping.' });

      function next() {
        shown = `Redesign the ${pick(THINGS)} for someone with ${pick(TRICKS)}. ${pick(TWISTS)}`;
        card.replaceChildren(el('strong', { text: 'Prompt' }), el('span', { text: shown }));
        counter.textContent = `${kept} idea${kept === 1 ? '' : 's'} kept`;
      }

      function keep() {
        DA.state.inventions.push({ text: shown, at: Date.now() });
        DA.save();
        kept += 1;
        DA.haptic('good');
        next();
      }

      function end() {
        run.finish({
          score: `${kept} idea${kept === 1 ? '' : 's'} kept`,
          xp: Math.min(80, 20 + kept * 4),
        });
      }

      run.every(() => {
        left -= 1;
        clock.textContent = mmss(left);
        if (left <= 0) end();
      }, 1000);

      next();
      root.append(
        clock,
        card,
        counter,
        el(
          'div',
          { class: 'row' },
          DA.ui.button('Keep it', keep, 'primary'),
          DA.ui.button('Next prompt', next),
          DA.ui.button('Finish early', end)
        )
      );
    },
  });
})();
