/* Brain Games: Lights Out, Tower Protocol, Memory Grid, riddles, trivia and sequences. */
(function () {
  'use strict';

  const DA = window.DA;
  const el = DA.util.el;

  const RIDDLES = [
    { q: 'What has keys but cannot open locks?', a: 'piano', alt: ['keyboard'] },
    { q: 'The more you take, the more you leave behind. What are they?', a: 'footsteps', alt: ['footstep'] },
    { q: 'I speak without a mouth and hear without ears. What am I?', a: 'echo' },
    { q: 'What gets wetter the more it dries?', a: 'towel' },
    { q: 'What has to be broken before you can use it?', a: 'egg' },
    { q: 'What can you catch but not throw?', a: 'cold' },
    { q: 'What has a head and a tail but no body?', a: 'coin' },
    { q: 'What can fill a room but takes up no space?', a: 'light' },
    { q: 'What comes once in a minute, twice in a moment, but never in a thousand years?', a: 'm', alt: ['letter m'] },
    { q: 'What has many teeth but cannot bite?', a: 'comb' },
  ];

  DA.register({
    id: 'lights-out',
    zone: 'brain',
    mins: 5,
    energy: 2,
    xp: 40,
    title: 'Lights Out',
    blurb: 'Switch off every light. Each tap flips its neighbours too.',
    play(root, run) {
      const size = 5;
      let board = DA.logic.lightsScramble(size, 9);
      let moves = 0;
      const status = el('p', { class: 'note', text: 'Moves: 0' });
      const cells = board.map((_, i) => el('button', { class: 'light', onclick: () => press(i) }));

      function paint() {
        cells.forEach((c, i) => c.classList.toggle('on', board[i]));
      }

      function press(i) {
        if (run.done) return;
        board = DA.logic.lightsPress(board, size, i);
        moves += 1;
        DA.haptic('tap');
        paint();
        status.textContent = `Moves: ${moves}`;
        if (board.every((on) => !on)) {
          DA.achieve('lights-solved');
          run.finish({ score: `Solved in ${moves} moves`, xp: 40 });
        }
      }

      paint();
      root.append(el('div', { class: 'lights' }, cells), status);
    },
  });

  DA.register({
    id: 'tower-protocol',
    zone: 'brain',
    mins: 5,
    energy: 2,
    xp: 45,
    title: 'Tower Protocol',
    blurb: 'Move the whole stack to the far peg. Big disks never sit on small ones.',
    play(root, run) {
      const n = 4;
      const best = 2 ** n - 1;
      const pegs = [[4, 3, 2, 1], [], []];
      let moves = 0;
      let from = null;
      const status = el('p', { class: 'note', text: `Minimum is ${best} moves. Tap a peg, then a target.` });

      const cols = [0, 1, 2].map((p) => el('button', { class: 'peg', onclick: () => tap(p) }));

      function draw() {
        cols.forEach((col, p) => {
          // Pegs hold disks bottom first, so the widest disk is drawn last, at the bottom.
          col.replaceChildren(
            ...pegs[p].slice().reverse().map((d) => el('i', { class: 'disk', style: { width: `${30 + d * 15}%` } }))
          );
          col.classList.toggle('sel', from === p);
        });
      }

      function tap(p) {
        if (run.done) return;
        if (from === null) {
          if (pegs[p].length === 0) {
            DA.haptic('bad');
            return;
          }
          from = p;
          DA.haptic('tap');
        } else if (from === p) {
          from = null;
        } else if (DA.logic.hanoiMove(pegs, from, p)) {
          moves += 1;
          from = null;
          DA.haptic('tap');
          status.textContent = `Moves: ${moves}`;
        } else {
          from = null;
          DA.haptic('bad');
          status.textContent = 'A bigger disk cannot sit on a smaller one.';
        }
        draw();
        if (pegs[2].length === n) {
          if (moves === best) DA.achieve('hanoi-master');
          run.finish({ score: `${moves} moves, minimum ${best}`, xp: moves === best ? 60 : 40 });
        }
      }

      draw();
      root.append(el('div', { class: 'pegs' }, cols), status);
    },
  });

  DA.register({
    id: 'memory-grid',
    zone: 'brain',
    mins: 5,
    energy: 2,
    xp: 45,
    title: 'Memory Grid',
    blurb: 'Watch the squares light up, then repeat the pattern. Five rounds.',
    play(root, run) {
      const rounds = 5;
      let round = 1;
      let seq = [];
      let input = [];
      let mistakes = 0;
      let showing = true;
      const status = el('p', { class: 'note' });
      const cells = Array.from({ length: 9 }, (_, i) => el('button', { class: 'mem-cell', onclick: () => press(i) }));

      function flash(k, ms) {
        cells[k].classList.add('lit');
        run.later(() => cells[k].classList.remove('lit'), ms);
      }

      function playSeq() {
        showing = true;
        input = [];
        cells.forEach((c) => (c.disabled = true));
        status.textContent = `Round ${round} of ${rounds}: watch`;
        seq.forEach((k, i) => run.later(() => flash(k, 450), 650 * i + 400));
        run.later(() => {
          showing = false;
          cells.forEach((c) => (c.disabled = false));
          status.textContent = `Your turn: ${seq.length} squares`;
        }, 650 * seq.length + 400);
      }

      function nextRound() {
        seq = Array.from({ length: round + 2 }, () => DA.util.rand(9));
        playSeq();
      }

      function press(k) {
        if (showing || run.done) return;
        DA.haptic('tap');
        flash(k, 250);
        input.push(k);
        const i = input.length - 1;
        if (input[i] !== seq[i]) {
          mistakes += 1;
          DA.haptic('bad');
          showing = true;
          cells.forEach((c) => (c.disabled = true));
          status.textContent = 'Wrong square. Same round, again.';
          run.later(playSeq, 900);
          return;
        }
        if (input.length < seq.length) return;
        showing = true;
        if (round === rounds) {
          if (mistakes === 0) DA.achieve('memory-perfect');
          run.finish({
            score: `${rounds} rounds, ${mistakes} mistake${mistakes === 1 ? '' : 's'}`,
            xp: Math.max(20, 60 - mistakes * 10),
          });
          return;
        }
        round += 1;
        status.textContent = 'Nice. Next round.';
        run.later(nextRound, 900);
      }

      root.append(el('div', { class: 'mem' }, cells), status);
      nextRound();
    },
  });

  DA.register({
    id: 'riddle-desk',
    zone: 'brain',
    mins: 5,
    energy: 2,
    xp: 40,
    title: 'Riddle Desk',
    blurb: 'Five riddles. Type the one-word answer.',
    play(root, run) {
      DA.typed(root, run, DA.util.shuffle(RIDDLES).slice(0, 5), { xp: 40 });
    },
  });

  DA.register({
    id: 'riddle-rush',
    zone: 'brain',
    mins: 1,
    energy: 3,
    xp: 20,
    title: 'Riddle Rush',
    blurb: 'Three quick riddles. Speed is the point.',
    play(root, run) {
      DA.typed(root, run, DA.util.shuffle(RIDDLES).slice(0, 3), { xp: 20 });
    },
  });

  DA.register({
    id: 'brain-trivia',
    zone: 'brain',
    mins: 5,
    energy: 1,
    xp: 30,
    title: 'Brain Trivia',
    blurb: 'Six questions across science, maths and books.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          { q: 'How many bones does a typical adult human have?', options: ['196', '206', '216', '226'], answer: 1 },
          { q: 'What is the chemical symbol for gold?', options: ['Gd', 'Go', 'Au', 'Ag'], answer: 2 },
          { q: 'Which language has the most native speakers?', options: ['English', 'Spanish', 'Mandarin Chinese', 'Hindi'], answer: 2 },
          { q: 'What is 2 to the power of 10?', options: ['512', '1024', '2048', '100'], answer: 1 },
          {
            q: 'Who wrote "A Brief History of Time"?',
            options: ['Carl Sagan', 'Stephen Hawking', 'Richard Feynman', 'Albert Einstein'],
            answer: 1,
          },
          { q: 'How many sides does a nonagon have?', options: ['7', '8', '9', '10'], answer: 2 },
        ],
        { xp: 30 }
      );
    },
  });

  DA.register({
    id: 'sequence-lab',
    zone: 'brain',
    mins: 1,
    energy: 2,
    xp: 25,
    title: 'Sequence Lab',
    blurb: 'Spot the rule. Pick what comes next.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'What comes next?',
            code: '2, 6, 12, 20, 30, ?',
            options: ['40', '42', '38', '36'],
            answer: 1,
            explain: 'The gaps grow by 2 each time: 4, 6, 8, 10, 12.',
          },
          { q: 'What comes next?', code: '1, 1, 2, 3, 5, 8, ?', options: ['11', '12', '13', '14'], answer: 2, explain: 'Each number is the sum of the two before it.' },
          { q: 'What comes next?', code: '3, 9, 27, 81, ?', options: ['162', '243', '216', '189'], answer: 1, explain: 'Each term is three times the last.' },
          { q: 'What comes next?', code: '1, 4, 9, 16, 25, ?', options: ['30', '36', '49', '42'], answer: 1, explain: 'Square numbers.' },
        ],
        { xp: 25 }
      );
    },
  });
})();
