/* Hacker Mode: a simulated terminal drill, bug hunting, ciphers, password sense and binary. */
(function () {
  'use strict';

  const DA = window.DA;
  const el = DA.util.el;

  const VAULT_CODE = 'NEON_OWL_7';
  const FILES = {
    'README.md': [
      'VAULT DRILL 01',
      'The key is in this box somewhere.',
      'Some things are hidden. Look again with better eyes.',
    ],
    'notes.txt': ['Note to self: the wall hides a room.', 'Try: ls -a'],
    '.hidden': [`VAULT CODE: ${VAULT_CODE}`, `Unlock it with: vault ${VAULT_CODE}`],
  };

  DA.register({
    id: 'terminal-quest',
    zone: 'hacker',
    mins: 5,
    energy: 2,
    xp: 45,
    title: 'Terminal Quest',
    blurb: 'A simulated terminal. Find the vault code and unlock it.',
    play(root, run) {
      const out = el('div', { class: 'term-out' });
      const input = el('input', {
        class: 'term-in',
        type: 'text',
        autocomplete: 'off',
        autocapitalize: 'off',
        autocorrect: 'off',
        spellcheck: 'false',
        enterkeyhint: 'go',
        placeholder: 'type a command',
        'aria-label': 'Terminal command',
      });
      const screen = el('div', { class: 'term' }, out, el('div', { class: 'term-line term-prompt' }, el('span', { class: 'term-ps', text: '$' }), input));
      let hints = 0;

      function print(text, cls) {
        text.split('\n').forEach((line) => out.append(el('div', { class: `term-line ${cls || ''}`, text: line })));
        out.scrollTop = out.scrollHeight;
      }

      function exec(raw) {
        // A leading slash is a habit worth forgiving in a terminal.
        const line = raw.trim().replace(/^\/+/, '');
        if (!line) return;
        print(`$ ${line}`, 'cmd');
        const [cmd, ...rest] = line.split(/\s+/);
        const arg = rest.join(' ');
        switch (cmd.toLowerCase()) {
          case 'help':
            print('Commands: ls, ls -a, cat <file>, vault <code>, hint, clear');
            break;
          case 'ls':
            print(arg === '-a' ? Object.keys(FILES).join('   ') : 'README.md   notes.txt');
            break;
          case 'cat': {
            const file = FILES[arg] ? arg : Object.keys(FILES).find((f) => f.toLowerCase() === arg.toLowerCase());
            print(file ? FILES[file].join('\n') : `cat: ${arg || 'missing file'}: no such file. Try ls.`);
            break;
          }
          case 'vault':
            if (arg.toUpperCase() === VAULT_CODE) {
              print('ACCESS GRANTED. Vault opened.', 'ok');
              DA.achieve('flag-found');
              run.finish({ score: 'Vault cracked', xp: 50 });
            } else {
              print('Access denied. Check the code.', 'bad');
            }
            break;
          case 'hint': {
            const tips = ['Start with ls.', 'Files can hide. Try ls -a.', 'cat .hidden shows the code.', `Then run: vault ${VAULT_CODE}`];
            print(tips[Math.min(hints, tips.length - 1)]);
            hints += 1;
            break;
          }
          case 'clear':
            out.replaceChildren();
            break;
          case 'whoami':
            print('trainee');
            break;
          default:
            print(`${cmd}: command not found. Try help.`);
        }
      }

      print('VAULT BOX 1.0 — type help to start.');
      input.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        const value = input.value;
        input.value = '';
        exec(value);
        // Keep the caret in the terminal so the next command can be typed straight away.
        input.focus({ preventScroll: true });
      });
      // Anything tapped inside the terminal goes to the prompt line.
      screen.addEventListener('click', () => input.focus({ preventScroll: true }));
      run.onExit(() => input.blur());
      root.append(screen);
      input.focus({ preventScroll: true });
    },
  });

  DA.register({
    id: 'bug-hunt',
    zone: 'hacker',
    mins: 5,
    energy: 2,
    xp: 40,
    title: 'Bug Hunt',
    blurb: 'Five snippets with one flaw each. Find the bug.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'What is wrong with this function?',
            code: 'function add(a, b) {\n  return a - b;\n}',
            options: ['It subtracts instead of adding', 'It is missing semicolons', 'a and b are undefined', 'Nothing is wrong'],
            answer: 0,
          },
          {
            q: 'What breaks here?',
            code: 'for (let i = 0; i <= list.length; i++) {\n  console.log(list[i]);\n}',
            options: ['It reads one item past the end', 'It never runs', 'i is never declared', 'console.log is not a function'],
            answer: 0,
            explain: 'The last index is length - 1, so use < not <=.',
          },
          {
            q: 'Why does this always win?',
            code: 'if (score = 10) {\n  win();\n}',
            options: ['It assigns instead of comparing', 'score is a constant', 'win needs an argument', 'It never runs'],
            answer: 0,
            explain: 'One = assigns. Use === to compare.',
          },
          {
            q: 'Why does this throw?',
            code: 'const total = 0;\ntotal = price * qty;',
            options: ['A const cannot be reassigned', 'total needs let', 'price is not defined', 'Multiplication needs Math'],
            answer: 0,
          },
          {
            q: 'Why does this print 3 three times?',
            code: 'for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i));\n}',
            options: ['var is shared across the loop', 'setTimeout is broken', '0 has no delay', 'console.log is async'],
            answer: 0,
            explain: 'var is function-scoped. Use let to get 0, 1, 2.',
          },
        ],
        { xp: 40 }
      );
    },
  });

  DA.register({
    id: 'cipher-lab',
    zone: 'hacker',
    mins: 5,
    energy: 2,
    xp: 40,
    title: 'Cipher Lab',
    blurb: 'Each word was shifted in the alphabet. Shift it back.',
    play(root, run) {
      const words = DA.util.shuffle(['NEON', 'ROBOT', 'PIXEL', 'LASER', 'GLITCH', 'CYBER', 'MATRIX', 'VECTOR']).slice(0, 5);
      const items = words.map((word) => {
        const shift = 1 + DA.util.rand(5);
        return {
          q: 'Decode the word',
          sub: `${DA.logic.caesar(word, shift)} — shifted forward by ${shift}`,
          a: word,
          explain: 'Each letter moved back ' + shift + '.',
        };
      });
      DA.typed(root, run, items, { xp: 40 });
    },
  });

  DA.register({
    id: 'password-audit',
    zone: 'hacker',
    mins: 1,
    energy: 1,
    xp: 20,
    title: 'Password Audit',
    blurb: 'Six quick calls on what makes a password weak.',
    play(root, run) {
      DA.quiz(
        root,
        run,
        [
          {
            q: 'Which of these is the strongest?',
            options: ['password123', 'Tr0ub4dor&3', 'correct horse battery staple', 'Qx7!pL2#vN9z'],
            answer: 3,
            explain: 'Long and random beats long and memorable.',
          },
          {
            q: 'What makes "Summer2019!" weak?',
            options: ['It follows a pattern people try first', 'It has no capital', 'It is too long', 'Nothing'],
            answer: 0,
          },
          {
            q: 'What actually stops most account takeovers?',
            options: ['Changing your password every month', 'A second factor such as a code or passkey', 'Longer usernames', 'Never logging out'],
            answer: 1,
          },
          {
            q: 'Why is reusing a password dangerous?',
            options: ['It slows down sign-in', 'One leaked site exposes the others', 'It uses too much memory', 'It is not dangerous'],
            answer: 1,
          },
          {
            q: 'What is a passkey?',
            options: ['A short phrase you type', 'A device-bound key that replaces a password', 'A password hint', 'A password manager'],
            answer: 1,
          },
          {
            q: 'Which character type adds the most guess-resistance per character?',
            options: ['Lowercase letters', 'Digits', 'Random symbols and mixed case', 'Your birthday'],
            answer: 2,
          },
        ],
        { xp: 20 }
      );
    },
  });

  DA.register({
    id: 'binary-basics',
    zone: 'hacker',
    mins: 5,
    energy: 2,
    xp: 40,
    title: 'Binary Basics',
    blurb: 'Five binary numbers. Convert them to decimal.',
    play(root, run) {
      const values = DA.util.shuffle(Array.from({ length: 60 }, (_, k) => k + 3)).slice(0, 5);
      const items = values.map((n) => ({
        q: `What is ${n.toString(2)} in decimal?`,
        sub: 'Binary is items of 1, 2, 4, 8, 16 and so on.',
        a: String(n),
        alt: [`0b${n.toString(2)}`],
      }));
      DA.typed(root, run, items, { xp: 40 });
    },
  });
})();
