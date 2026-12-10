/* Build Something: invention roulette, a startup pitch generator and constraint sprints.
   Ideas you keep are saved to the Vault. */
(function () {
  'use strict';

  const DA = window.DA;
  const el = DA.util.el;
  const pick = DA.util.pick;

  const ADJECTIVES = [
    'self-folding', 'solar-powered', 'pocket-sized', 'AI-driven', 'hand-carved', 'holographic',
    'gravity-free', 'subscription-based', 'voice-controlled', 'slightly haunted',
  ];
  const NOUNS = [
    'toaster', 'sock', 'drone', 'houseplant', 'bicycle', 'umbrella', 'lamp', 'mailbox',
    'kettle', 'hammock', 'backpack', 'doorbell', 'chair', 'notebook',
  ];
  const VERBS = [
    'translates your houseplant', 'argues with your alarm clock', 'grades your posture',
    'sends you smell notifications', 'delivers tiny weather forecasts', 'bounces you out of bed',
    'predicts your mood from your socks', 'folds itself when you lose an argument',
  ];
  const NAME_START = ['Glo', 'Quanta', 'Nimbus', 'Pixel', 'Vibe', 'Zen', 'Byte', 'Hyper', 'Moss', 'Sprout', 'Turbo'];
  const NAME_END = ['ly', 'ify', 'ora', 'ax', 'io', 'wave', 'loop', 'bot', 'mint'];
  const PITCHES = [
    () => `Uber, but for ${pick(NOUNS)}s`,
    () => `Tinder for ${pick(NOUNS)}s`,
    () => `A ${pick(NOUNS)} subscription for people who hate ${pick(NOUNS)}s`,
    () => `AI-powered ${pick(NOUNS)} that also files your taxes`,
    () => `Blockchain for ${pick(NOUNS)}s, but cosier`,
    () => `We put a ${pick(NOUNS)} inside your ${pick(NOUNS)}`,
  ];
  const CONSTRAINTS = [
    'Describe your morning using only questions.',
    'Invent a sport that needs no hands.',
    'Design a product that apologises when it breaks.',
    'Draw your kitchen from memory, then label one thing wrong.',
    'List five uses for a cardboard box before the clock runs out.',
    'Explain a black hole using only cooking words.',
    'Pitch a company that solves a problem you just invented.',
  ];

  function keep(text) {
    DA.state.inventions.push({ text, at: Date.now() });
    if (DA.state.inventions.length > 100) DA.state.inventions.shift();
    DA.save();
    DA.haptic('good');
  }

  DA.register({
    id: 'invention-roulette',
    zone: 'build',
    mins: 1,
    energy: 3,
    xp: 15,
    title: 'Invention Roulette',
    blurb: 'Roll a ridiculous invention. Keep the ones you love.',
    play(root, run) {
      let kept = 0;
      const card = el('div', { class: 'idea' });
      const counter = el('p', { class: 'note' });

      function roll() {
        card.textContent = `A ${pick(ADJECTIVES)} ${pick(NOUNS)} that ${pick(VERBS)}.`;
      }

      function onKeep() {
        keep(card.textContent);
        kept += 1;
        counter.textContent = `Kept ${kept}`;
        roll();
      }

      function finish() {
        run.finish({ score: `${kept} idea${kept === 1 ? '' : 's'} kept`, xp: 15 + kept * 5 });
      }

      roll();
      root.append(
        card,
        counter,
        el('div', { class: 'row' }, DA.ui.button('Keep it', onKeep, 'primary'), DA.ui.button('Reroll', roll), DA.ui.button('Done', finish))
      );
    },
  });

  DA.register({
    id: 'startup-factory',
    zone: 'build',
    mins: 5,
    energy: 3,
    xp: 40,
    title: 'Startup Factory',
    blurb: 'Five absurd pitches. Keep the ones you would fund.',
    play(root, run) {
      const total = 5;
      let round = 0;
      let kept = 0;
      const card = el('div', { class: 'idea' });
      const counter = el('p', { class: 'note' });

      function pitch() {
        const name = pick(NAME_START) + pick(NAME_END);
        card.replaceChildren(el('strong', { text: name }), el('span', { text: pick(PITCHES)() }));
        counter.textContent = `Pitch ${round + 1} of ${total}. Kept ${kept}.`;
      }

      function answer(yes) {
        if (run.done) return;
        if (yes) {
          keep(card.textContent);
          kept += 1;
        }
        round += 1;
        if (round === total) {
          run.finish({ score: `${kept} of ${total} funded`, xp: 20 + kept * 6 });
          return;
        }
        pitch();
      }

      pitch();
      root.append(
        card,
        counter,
        el('div', { class: 'row' }, DA.ui.button('Skip', () => answer(false)), DA.ui.button('Fund it', () => answer(true), 'primary'))
      );
    },
  });

  DA.register({
    id: 'constraint-sprint',
    zone: 'build',
    mins: 1,
    energy: 3,
    xp: 25,
    title: 'Constraint Sprint',
    blurb: 'A weird constraint and sixty seconds. Finish it in your head, then tap done.',
    play(root, run) {
      let left = 60;
      const clock = el('div', { class: 'clock', text: '60' });
      const card = el('div', { class: 'idea', text: pick(CONSTRAINTS) });

      run.every(() => {
        left -= 1;
        clock.textContent = String(left);
        if (left <= 0) run.finish({ score: 'Time is up', xp: 15 });
      }, 1000);

      root.append(
        clock,
        card,
        el('div', { class: 'row' }, DA.ui.button('Done', () => run.finish({ score: `${left}s to spare`, xp: 20 + left }), 'primary'))
      );
    },
  });
})();
