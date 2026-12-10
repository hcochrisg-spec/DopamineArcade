/* What If?: hypothetical scenarios and choose-your-own-adventure stories. */
(function () {
  'use strict';

  const DA = window.DA;
  const el = DA.util.el;

  // Runs one story: nodes are { text, choices: [{ label, next }] } ending in { text, ending: 'name' }.
  function playStory(root, run, story, xp) {
    let visited = 0;
    const card = el('div', { class: 'story-text' });
    const choices = el('div', { class: 'options' });

    function show(id) {
      const node = story.nodes[id];
      visited += 1;
      card.replaceChildren(...node.text.split('\n').map((line) => el('p', { text: line })));
      if (node.ending) {
        choices.replaceChildren(
          DA.ui.button('Finish', () => run.finish({ score: `Ending: ${node.ending}`, xp }), 'primary wide'),
          DA.ui.button('Try another path', () => show(story.start))
        );
        return;
      }
      choices.replaceChildren(
        ...node.choices.map((choice) =>
          el('button', {
            class: 'opt',
            onclick: () => {
              DA.haptic('tap');
              show(choice.next);
            },
          }, choice.label)
        )
      );
    }

    show(story.start);
    root.append(card, choices);
  }

  const ALARM_STORY = {
    start: 'wake',
    nodes: {
      wake: {
        text: 'You wake up in 1994. The alarm clock says 6:00. You are the only person here who remembers the internet.',
        choices: [
          { label: 'Write down everything you know', next: 'notes' },
          { label: 'Find the nearest computer', next: 'netscape' },
          { label: 'Go back to sleep', next: 'sleep' },
        ],
      },
      notes: {
        text: 'You fill twelve pages with what is coming: search engines, phones in pockets, drones. Your roommate calls it a fantasy film pitch.',
        choices: [
          { label: 'Call it a screenplay', next: 'film' },
          { label: 'Hand it to a professor', next: 'prof' },
        ],
      },
      film: {
        text: 'The screenplay sells. Critics call the meteorology of 2030 impossibly dull and strangely accurate.',
        ending: 'The screenplay that predicted a decade',
      },
      prof: {
        text: 'The professor publishes your notes as a cautionary paper. It is cited four thousand times and read by almost no one.',
        ending: 'The forgotten paper',
      },
      netscape: {
        text: 'You build a tiny search box on a borrowed PC. It is slow, it is ugly, and everyone wants to try it.',
        choices: [
          { label: 'Charge companies to be listed', next: 'money' },
          { label: 'Give it all away', next: 'free' },
        ],
      },
      money: {
        text: 'The money arrives quickly. Trust does not. Two years later the search box is a joke, and you are on a beach.',
        ending: 'Rich, briefly',
      },
      free: {
        text: 'The free version spreads through universities. Nobody knows who made it, including you.',
        ending: 'The quiet builder',
      },
      sleep: {
        text: 'You wake up again in the present. Your alarm is buzzing a song that does not exist yet.',
        ending: 'Back to now, oddly refreshed',
      },
    },
  };

  const BUTTON_STORY = {
    start: 'find',
    nodes: {
      find: {
        text: 'A red button appears in the middle of your desk. A label reads: One press. One future, chosen for you.',
        choices: [
          { label: 'Press it', next: 'press' },
          { label: 'Study it first', next: 'study' },
          { label: 'Give it to someone else', next: 'gift' },
        ],
      },
      press: {
        text: 'The world stays exactly the same, except you wake up with a skill you never practiced. Choose one.',
        choices: [
          { label: 'You can play anything after hearing it once', next: 'music' },
          { label: 'You can read any language fluently', next: 'language' },
          { label: 'You can build anything after one look', next: 'build' },
        ],
      },
      music: { text: 'You are the person who can sit at any instrument and join in. Everyone wants you in the room.', ending: 'The one who joins in' },
      language: { text: 'You learn that two thirds of the world is invisible until you can hear them. Old conversations come back to haunt you.', ending: 'The translator' },
      build: { text: 'You fix the lift in your building on the way to work. Then the whole street turns up with things that are broken.', ending: 'The neighbourhood mender' },
      study: {
        text: 'Under the button is a second label in very small print: this product may contain a future.',
        choices: [
          { label: 'Press it anyway', next: 'press' },
          { label: 'Never touch it', next: 'never' },
        ],
      },
      never: { text: 'You become the sort of person who does not press buttons. It is a quiet, very safe life.', ending: 'The safe path' },
      gift: {
        text: 'Your friend presses it in front of you. Their face changes, and they cannot tell you why.',
        ending: 'The observer',
      },
    },
  };

  DA.register({
    id: 'whatif-machine',
    zone: 'whatif',
    mins: 5,
    energy: 1,
    xp: 35,
    title: 'What If Machine',
    blurb: 'Push a wild hypothetical and pick the consequence that actually holds.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'What if the Moon vanished tonight?',
            options: ['The tides would keep going unchanged', 'The night would be much darker and tides would shrink', 'Earth would stop spinning', 'The Sun would go out'],
            answer: 1,
            explain: 'The Moon reflects light and pulls the oceans.',
          },
          {
            q: 'What if everyone on Earth jumped at once?',
            options: ['The planet would leave its orbit', 'Almost nothing: the Earth is too massive', 'Tidal waves everywhere', 'Earth would spin faster'],
            answer: 1,
            explain: 'In total, people are the mass of a small mountain, not a planet.',
          },
          {
            q: 'What if you fell into a hole through the Earth?',
            options: ['You would come out on the other side and stop', 'You would drift for about 42 minutes and back', 'You would burn up', 'You would float, weightless, in the middle'],
            answer: 1,
            explain: 'In a vacuum tunnel you would slosh back and forth, with the trip taking about 42 minutes.',
          },
          {
            q: 'What if the Sun turned into a black hole of the same mass?',
            options: ['Earth would be sucked in instantly', 'Earth would keep orbiting as normal', 'Earth would fly off into space', 'All light would stop at once'],
            answer: 1,
            explain: 'Orbiting a black hole is fine. Its gravity is the same at the same distance.',
          },
          {
            q: 'What if humans had a third arm?',
            options: ['Nothing about design or culture would change', 'Doors, chairs and work would all get rethought', 'We would have slower brains', 'Balance would become impossible'],
            answer: 1,
            explain: 'Almost everything is built for the body you have.',
          },
        ],
        { xp: 35 }
      );
    },
  });

  DA.register({
    id: 'whatif-quick',
    zone: 'whatif',
    mins: 1,
    energy: 1,
    xp: 20,
    title: 'Quick Hypotheticals',
    blurb: 'Three weird what-ifs, one minute.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'What if money was deleted from every computer tonight?',
            options: ['Nothing would change', 'Cash and goods would take over by morning', 'Everyone would keep their savings', 'Banks would be fine, just offline'],
            answer: 1,
            explain: 'Most money is only a record. Erase the record and the claims freeze.',
          },
          {
            q: 'What if every human stopped lying tomorrow?',
            options: ['Nothing would be noticeable', 'A lot of industries would collapse very quickly', 'Everyone would be happier', 'Language would vanish'],
            answer: 1,
          },
          {
            q: 'What if the internet stopped working for a year?',
            options: ['Global trade would continue unchanged', 'Supply chains and payments would jam within days', 'Nothing beyond social media would change', 'Only gaming would stop'],
            answer: 1,
          },
        ],
        { xp: 20 }
      );
    },
  });

  DA.register({
    id: 'story-alarm',
    zone: 'whatif',
    mins: 5,
    energy: 1,
    xp: 35,
    title: 'You Wake Up in 1994',
    blurb: 'A story with choices. Nobody here has heard of a smartphone.',
    play(root, run) {
      playStory(root, run, ALARM_STORY, 35);
    },
  });

  DA.register({
    id: 'story-button',
    zone: 'whatif',
    mins: 5,
    energy: 1,
    xp: 35,
    title: 'The One-Press Button',
    blurb: 'A red button marks one future. Three paths through it.',
    play(root, run) {
      playStory(root, run, BUTTON_STORY, 35);
    },
  });
})();
