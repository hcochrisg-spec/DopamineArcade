/* Shared round helpers for the zones: multiple choice (DA.quiz) and typed answers (DA.typed).
   Both finish through run.finish, so XP, achievements and the session work the same everywhere. */
(function () {
  'use strict';

  const DA = window.DA;
  const el = DA.util.el;

  // questions: [{ q, code?, options: [...], answer: index into options, explain? }]
  DA.quiz = function (root, run, questions, opts = {}) {
    const best = opts.xp || 30;
    let index = 0;
    let correct = 0;
    const progress = el('div', { class: 'prog' });
    const body = el('div', { class: 'quiz-body' });
    root.append(progress, body);

    function show() {
      const item = questions[index];
      progress.textContent = `${index + 1} / ${questions.length}`;
      const choices = DA.util.shuffle(item.options.map((_, k) => k)).map((k) =>
        el('button', { class: 'opt', 'data-k': k, onclick: (event) => answer(item, k, event.currentTarget) }, item.options[k])
      );
      const parts = [];
      if (item.code) parts.push(el('pre', { class: 'code', text: item.code }));
      parts.push(el('h3', { class: 'question', text: item.q }), el('div', { class: 'options' }, choices), el('p', { class: 'note' }));
      body.replaceChildren(...parts);
    }

    function answer(item, k, btn) {
      const right = k === item.answer;
      if (right) correct += 1;
      body.querySelectorAll('.opt').forEach((b) => {
        b.disabled = true;
        if (Number(b.dataset.k) === item.answer) b.classList.add('good');
      });
      if (!right) btn.classList.add('bad');
      DA.haptic(right ? 'good' : 'bad');
      body.querySelector('.note').textContent = (right ? 'Right. ' : 'Not quite. ') + (item.explain || '');
      body.append(DA.ui.button(index + 1 < questions.length ? 'Next' : 'Finish', next, 'primary wide'));
    }

    function next() {
      index += 1;
      if (index >= questions.length) {
        return run.finish({
          score: `${correct} of ${questions.length} right`,
          xp: 5 + Math.round((best * correct) / questions.length),
          win: correct * 2 >= questions.length,
        });
      }
      show();
    }

    show();
  };

  // items: [{ q, sub?, a, alt?: [other accepted answers], explain? }]. Spelling, case, spaces and articles are forgiven.
  DA.typed = function (root, run, items, opts = {}) {
    const norm = DA.logic.normalizeAnswer;
    const best = opts.xp || 30;
    let index = 0;
    let solved = 0;
    let locked = false;
    const progress = el('div', { class: 'prog' });
    const prompt = el('div', { class: 'quiz-body' });
    const input = el('input', {
      class: 'answer',
      type: 'text',
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      placeholder: 'Type your answer',
    });
    const row = el('div', { class: 'row' });
    const note = el('p', { class: 'note' });
    root.append(progress, prompt, input, row, note);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') check();
    });

    function show() {
      const item = items[index];
      locked = false;
      progress.textContent = `${index + 1} / ${items.length}`;
      const parts = [el('h3', { class: 'question', text: item.q })];
      if (item.sub) parts.push(el('p', { class: 'sub', text: item.sub }));
      prompt.replaceChildren(...parts);
      input.value = '';
      input.disabled = false;
      note.textContent = '';
      row.replaceChildren(DA.ui.button('Check', check, 'primary wide'), DA.ui.button('Hint', hint));
    }

    function hint() {
      const text = items[index].a;
      note.textContent = `Starts with "${text[0]}" and has ${text.length} character${text.length === 1 ? '' : 's'}.`;
    }

    function check() {
      if (locked) return;
      const item = items[index];
      const typed = norm(input.value);
      if (!typed) {
        note.textContent = 'Type something first.';
        return;
      }
      const accepted = [item.a, ...(item.alt || [])].some((x) => norm(x) === typed);
      if (!accepted) {
        DA.haptic('bad');
        note.textContent = 'Not quite. Try again, or use a hint.';
        input.classList.remove('shake');
        void input.offsetWidth;
        input.classList.add('shake');
        return;
      }
      locked = true;
      solved += 1;
      DA.haptic('good');
      input.disabled = true;
      note.textContent = `Yes: ${item.a}.` + (item.explain ? ` ${item.explain}` : '');
      row.replaceChildren(DA.ui.button(index + 1 < items.length ? 'Next' : 'Finish', next, 'primary wide'));
    }

    function next() {
      index += 1;
      if (index >= items.length) {
        return run.finish({
          score: `${solved} of ${items.length} solved`,
          xp: 5 + Math.round((best * solved) / items.length),
          win: solved * 2 >= items.length,
        });
      }
      show();
    }

    show();
  };
})();
