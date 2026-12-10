/* Rabbit Hole: facts, scientific mysteries, strange history, technology discoveries. */
(function () {
  'use strict';

  const DA = window.DA;

  DA.register({
    id: 'rabbit-facts',
    zone: 'rabbit',
    mins: 1,
    energy: 1,
    xp: 20,
    title: 'Did You Know?',
    blurb: 'Quick facts that sound fake. They are not.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'How many hearts does an octopus have?',
            options: ['1', '2', '3', '4'],
            answer: 2,
            explain: 'Two pump blood through the gills, one through the body.',
          },
          {
            q: 'Which animal can sleep with one eye open?',
            options: ['Cats', 'Dolphins', 'Bats', 'Penguins'],
            answer: 1,
            explain: 'Dolphins rest one brain hemisphere at a time.',
          },
          {
            q: 'What is the most spoken language on Earth by number of native speakers?',
            options: ['English', 'Hindi', 'Spanish', 'Mandarin Chinese'],
            answer: 3,
          },
        ],
        { xp: 20 }
      );
    },
  });

  DA.register({
    id: 'sun-mystery',
    zone: 'rabbit',
    mins: 5,
    energy: 1,
    xp: 30,
    title: 'Science Mysteries',
    blurb: 'Open questions that scientists still argue about.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'Why is the Sun\'s corona millions of degrees hotter than the surface below it?',
            options: [
              'Nuclear reactions happen up there',
              'Magnetic energy that is still not fully understood',
              'Light from distant stars',
              'It is not hotter',
            ],
            answer: 1,
            explain: 'This is the coronal heating problem. It is still an open question.',
          },
          {
            q: 'What is the Fermi paradox?',
            options: [
              'Why we have seen no clear sign of alien civilisations despite the size of the universe',
              'How fast Enrico Fermi could run',
              'A law about heat flow',
              'A chess opening',
            ],
            answer: 0,
          },
          {
            q: 'The Voynich manuscript is written in what?',
            options: ['Latin', 'Greek', 'A script nobody has deciphered', 'Sanskrit'],
            answer: 2,
            explain: 'Carbon-dated to the early 1400s. Its language is still unknown.',
          },
        ],
        { xp: 30 }
      );
    },
  });

  DA.register({
    id: 'strange-history',
    zone: 'rabbit',
    mins: 5,
    energy: 1,
    xp: 30,
    title: 'Strange History',
    blurb: 'Timelines that will bend your sense of time.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'Which came first: Oxford teaching, or the Aztec Empire?',
            options: ['Oxford teaching', 'The Aztec Empire'],
            answer: 0,
            explain: 'Oxford was teaching by 1096. The Aztec Empire began in 1428.',
          },
          {
            q: 'Cleopatra lived closer in time to which event?',
            options: ['The building of the Great Pyramid', 'The Moon landing'],
            answer: 1,
            explain: 'Cleopatra died in 30 BCE. The Great Pyramid went up about 2,500 years before her.',
          },
          {
            q: 'Which country has the most lakes?',
            options: ['Russia', 'Brazil', 'Canada', 'USA'],
            answer: 2,
          },
        ],
        { xp: 30 }
      );
    },
  });

  DA.register({
    id: 'tech-discoveries',
    zone: 'rabbit',
    mins: 5,
    energy: 2,
    xp: 35,
    title: 'Tech Discoveries',
    blurb: 'The stories behind the machines in your pocket.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'Who created the first web browser and server, WorldWideWeb?',
            options: ['Tim Berners-Lee', 'Bill Gates', 'Linus Torvalds', 'Steve Wozniak'],
            answer: 0,
          },
          {
            q: 'What does the G in GPS stand for?',
            options: ['Global', 'General', 'Geographic', 'Grid'],
            answer: 0,
          },
          {
            q: 'Where does the word "bug" come from in computing?',
            options: ['A moth found in a relay of an early computer', 'A spider in a cable', 'A bad fuse', 'An insect stuck in a fan'],
            answer: 0,
            explain: 'In 1947 engineers logged a real moth stuck in the Harvard Mark II.',
          },
          {
            q: 'What was the first message sent over ARPANET in 1969?',
            options: ['Hello', 'Login', 'lo', 'Test'],
            answer: 2,
            explain: 'The system crashed while typing "login". Only "lo" got through.',
          },
        ],
        { xp: 35 }
      );
    },
  });

  DA.register({
    id: 'mystery-recall',
    zone: 'rabbit',
    mins: 5,
    energy: 2,
    xp: 35,
    title: 'Mystery Recall',
    blurb: 'Five answers from history, space and the periodic table.',
    play(root, run) {
      DA.typed(
        root,
        run,
        [
          { q: 'Which ancient Italian city was buried by Mount Vesuvius in 79 CE?', a: 'pompeii' },
          { q: 'What was the first artificial satellite, launched in 1957?', a: 'sputnik' },
          { q: 'What is the hardest natural substance?', a: 'diamond' },
          { q: 'Which element has the chemical symbol Fe?', a: 'iron' },
          { q: 'Which Greek god rules the sea?', a: 'poseidon' },
        ],
        { xp: 35 }
      );
    },
  });

  DA.register({
    id: 'fact-or-fiction',
    zone: 'rabbit',
    mins: 1,
    energy: 1,
    xp: 15,
    title: 'Fact or Fiction',
    blurb: 'Four claims. Only one kind of answer is right.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          { q: 'Honey never spoils.', options: ['Fact', 'Fiction'], answer: 0, explain: 'Edible honey has been found in ancient Egyptian tombs.' },
          { q: 'Goldfish have a three-second memory.', options: ['Fact', 'Fiction'], answer: 1, explain: 'They can remember things for months.' },
          { q: 'Bananas are botanically berries.', options: ['Fact', 'Fiction'], answer: 0 },
          { q: 'Lightning never strikes the same place twice.', options: ['Fact', 'Fiction'], answer: 1, explain: 'The Empire State Building gets hit many times a year.' },
        ],
        { xp: 15 }
      );
    },
  });
})();
