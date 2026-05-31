(function () {
  const { QUESTS } = window.PedaQuest || { QUESTS: [] };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const questsGrid = $('#questsGrid');
  const gameModal = $('#gameModal');
  const aboutModal = $('#aboutModal');

  const gameKicker = $('#gameKicker');
  const gameTitle = $('#gameTitle');
  const questionCard = $('#questionCard');
  const btnNext = $('#btnNext');

  const btnCloseModal = $('#btnCloseModal');
  const btnCloseAbout = $('#btnCloseAbout');
  const btnAbout = $('#btnAbout');

  const progressFill = $('#progressFill');
  const progressPercent = $('#progressPercent');
  const scoreCorrect = $('#scoreCorrect');
  const scoreTotal = $('#scoreTotal');

  let currentQuest = null;
  let currentIndex = 0;
  let correctCount = 0;
  let answered = false;

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '<')
      .replaceAll('>', '>')
      .replaceAll('"', '"')
      .replaceAll("'", '&#039;');
  }

  function renderQuests() {
    if (!questsGrid) return;
    questsGrid.innerHTML = '';

    QUESTS.forEach((q) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'quest-card';
      el.dataset.questId = q.id;
      el.setAttribute('aria-label', `Открыть квест: ${q.title}`);

      el.innerHTML = `
        <div class="quest-media">
          <img class="quest-image" src="${q.image}" alt="" onerror="this.style.display='none'" />
          <div class="quest-badge">${QUESTS.indexOf(q) + 1} / ${QUESTS.length}</div>
        </div>
        <div class="quest-content">
          <h3 class="quest-title">${escapeHtml(q.title)}</h3>
          <p class="quest-desc">${escapeHtml(q.description)}</p>
          <div class="quest-meta">
            <span class="chip">10 вопросов</span>
            <span class="chip chip-accent">Кликабельно</span>
          </div>
        </div>
      `;

      el.addEventListener('click', () => startQuest(q.id));
      questsGrid.appendChild(el);
    });
  }

  function openModal(modalEl) {
    modalEl.hidden = false;
    document.body.classList.add('modal-open');
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    document.body.classList.remove('modal-open');
  }

  function startQuest(questId) {
    currentQuest = QUESTS.find((q) => q.id === questId);
    currentIndex = 0;
    correctCount = 0;
    answered = false;

    scoreTotal.textContent = String(currentQuest.questions.length);
    scoreCorrect.textContent = '0';

    gameKicker.textContent = 'Веб-квест';
    gameTitle.textContent = currentQuest.title;

    openModal(gameModal);
    renderQuestion();
  }

  function setProgress() {
    const total = currentQuest.questions.length;
    // done = количество уже пройденных/отвеченных вопросов
    const done = currentIndex;
    const percent = Math.round((done / total) * 100);
    progressFill.style.width = `${percent}%`;
    progressPercent.textContent = `${percent}%`;
  }

  function setProgressFinal() {
    const total = currentQuest.questions.length;
    // На последнем действии (после ответа на N-м вопросе) прогресс должен быть 100%
    progressFill.style.width = '100%';
    progressPercent.textContent = '100%';
  }


  function renderQuestion() {
    answered = false;
    const q = currentQuest.questions[currentIndex];

    setProgress();
    questionCard.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'q-header';
    header.innerHTML = `
      <div class="q-num">Вопрос ${currentIndex + 1} из ${currentQuest.questions.length}</div>
      <div class="q-text">${escapeHtml(q.text)}</div>
    `;

    questionCard.appendChild(header);

    const body = document.createElement('div');
    body.className = 'q-body';

    if (q.type === 'single' || q.type === 'truefalse') {
      const options = q.type === 'truefalse'
        ? [ { label: 'Верно', value: true }, { label: 'Неверно', value: false } ]
        : q.options.map((opt, idx) => ({ label: opt, value: idx }));

      const groupName = `q_${q.id}`;
      const form = document.createElement('div');
      form.className = 'options-grid';

      options.forEach((o) => {
        const optId = `${groupName}_${o.value}`;
        const label = document.createElement('label');
        label.className = 'option';
        label.setAttribute('for', optId);

        label.innerHTML = `
          <input type="radio" name="${groupName}" id="${optId}" value="${escapeHtml(o.value)}" />
          <span>${escapeHtml(o.label)}</span>
        `;

        form.appendChild(label);
      });

      body.appendChild(form);
    }

    if (q.type === 'match') {
      // UI: выбрать правые значения для каждого левого (dropdown)
      const rowWrap = document.createElement('div');
      rowWrap.className = 'match-wrap';

      const leftCol = document.createElement('div');
      leftCol.className = 'match-col';
      leftCol.innerHTML = `<div class="match-head">Слева</div>`;

      const rightCol = document.createElement('div');
      rightCol.className = 'match-col';
      rightCol.innerHTML = `<div class="match-head">Справа</div>`;

      const pairs = document.createElement('div');
      pairs.className = 'match-pairs';

      const leftItems = q.left || [];
      const rightItems = q.right || [];

      leftItems.forEach((l, li) => {
        const line = document.createElement('div');
        line.className = 'match-line';

        const leftLabel = document.createElement('div');
        leftLabel.className = 'match-left';
        leftLabel.textContent = l;

        const select = document.createElement('select');
        select.className = 'match-select';
        select.dataset.leftIndex = String(li);

        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Выбрать';
        select.appendChild(placeholder);

        rightItems.forEach((r, ri) => {
          const opt = document.createElement('option');
          opt.value = String(ri);
          opt.textContent = r;
          select.appendChild(opt);
        });

        line.appendChild(leftLabel);
        line.appendChild(select);
        pairs.appendChild(line);
      });

      rowWrap.appendChild(pairs);
      body.appendChild(rowWrap);
    }

    if (q.type === 'order') {
      const list = document.createElement('div');
      list.className = 'order-list';

      const items = q.items || [];
      items.forEach((it, idx) => {
        const row = document.createElement('div');
        row.className = 'order-row';
        row.draggable = true;
        row.dataset.itemIndex = String(idx);

        row.innerHTML = `
          <div class="order-handle" aria-hidden="true">⠿</div>
          <div class="order-text">${escapeHtml(it)}</div>
        `;
        list.appendChild(row);
      });

      // Simple drag/drop
      let dragged = null;
      list.addEventListener('dragstart', (e) => {
        const t = e.target.closest('.order-row');
        if (!t) return;
        dragged = t;
        t.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      list.addEventListener('dragend', (e) => {
        if (dragged) dragged.classList.remove('dragging');
        dragged = null;
      });
      list.addEventListener('dragover', (e) => {
        e.preventDefault();
      });
      list.addEventListener('drop', (e) => {
        e.preventDefault();
        const targetRow = e.target.closest('.order-row');
        if (!dragged || !targetRow || dragged === targetRow) return;
        const rect = targetRow.getBoundingClientRect();
        const before = e.clientY < rect.top + rect.height / 2;
        if (before) list.insertBefore(dragged, targetRow);
        else list.insertBefore(dragged, targetRow.nextSibling);
      });

      body.appendChild(list);
      body.appendChild(document.createElement('div')).className = 'muted mt8';
    }

    const actions = document.createElement('div');
    actions.className = 'q-actions';

    const btnCheck = document.createElement('button');
    btnCheck.type = 'button';
    btnCheck.className = 'btn btn-primary';
    btnCheck.textContent = 'Проверить';

    btnCheck.addEventListener('click', () => {
      if (answered) return;
      const correct = evaluateAnswer(q);
      answered = true;
      if (correct) {
        correctCount++;
        scoreCorrect.textContent = String(correctCount);
      }
      btnNext.style.display = 'inline-flex';
      btnNext.disabled = false;
      showFeedback(q, correct);
    });

    actions.appendChild(btnCheck);
    body.appendChild(actions);

    questionCard.appendChild(body);

    btnNext.style.display = 'none';
    btnNext.disabled = true;

    btnNext.onclick = () => {
      if (currentIndex + 1 >= currentQuest.questions.length) {
        // После ответа на последнем вопросе — показываем финальный экран.
        // Прогресс должен стать 100%.
        setProgressFinal();
        renderResult();
        return;
      }
      currentIndex++;
      renderQuestion();
    };

  }

  function evaluateAnswer(q) {
    if (q.type === 'single') {
      const name = `q_${q.id}`;
      const selected = document.querySelector(`input[name="${name}"]:checked`);
      if (!selected) return false;
      const val = Number(selected.value);
      return val === q.correctIndex;
    }

    if (q.type === 'truefalse') {
      const name = `q_${q.id}`;
      const selected = document.querySelector(`input[name="${name}"]:checked`);
      if (!selected) return false;
      const val = selected.value === 'true' || selected.value === '1';
      return val === q.correct;
    }

    if (q.type === 'match') {
      const selects = $$('.match-select');
      if (!selects.length) return false;

      const chosen = selects.map((s) => ({
        leftIndex: Number(s.dataset.leftIndex),
        rightIndex: s.value === '' ? null : Number(s.value)
      }));

      // ensure all selected
      if (chosen.some((c) => c.rightIndex === null)) return false;

      const selectedSet = new Set(chosen.map((c) => `${c.leftIndex}-${c.rightIndex}`));
      const correctSet = new Set((q.correctPairs || []).map((p) => `${p[0]}-${p[1]}`));

      if (selectedSet.size !== correctSet.size) return false;
      for (const item of correctSet) if (!selectedSet.has(item)) return false;
      return true;
    }

    if (q.type === 'order') {
      const rows = $$('.order-row');
      if (!rows.length) return false;
      const order = rows.map((r) => Number(r.dataset.itemIndex));
      const correct = (q.correctOrder || []).join(',') === order.join(',');
      return correct;
    }

    return false;
  }

  function showFeedback(q, isCorrect) {
    const existing = questionCard.querySelector('.q-feedback');
    if (existing) existing.remove();

    const fb = document.createElement('div');
    fb.className = 'q-feedback';
    fb.innerHTML = `
      <div class="feedback-line ${isCorrect ? 'ok' : 'bad'}">
        ${isCorrect ? '✅ Верно!' : '❌ Не совсем.'}
      </div>
      <div class="feedback-explain">${escapeHtml(q.explain || '')}</div>
    `;

    questionCard.appendChild(fb);

    if (currentIndex + 1 < currentQuest.questions.length) {
      btnNext.style.display = 'inline-flex';
      btnNext.disabled = false;
      btnNext.textContent = 'Далее';
    } else {
      btnNext.style.display = 'inline-flex';
      btnNext.disabled = false;
      btnNext.textContent = 'Завершить';
    }
  }

  function renderResult() {
    const total = currentQuest.questions.length;
    const percent = Math.round((correctCount / total) * 100);

    questionCard.innerHTML = `
      <div class="result-wrap">
        <div class="result-badge">Результат</div>
        <h4 class="result-title">${correctCount} из ${total} верных</h4>
        <div class="result-percent">
          <div class="result-ring" style="--p:${percent}"></div>
          <div>
            <div class="result-big">${percent}%</div>
            <div class="muted">Точность ответов</div>
          </div>
        </div>
        <div class="result-feedback">
          ${percent >= 90 ? 'Отлично! Вы уверенно ориентируетесь в базовых понятиях педагогики.' :
            percent >= 70 ? 'Хороший результат! Есть темы, которые стоит повторить для уверенности.' :
              'Стоит повторить основы: вернитесь к квестам и проработайте ответы.'}
        </div>
        <div class="result-actions">
          <button class="btn btn-ghost" type="button" id="btnRestart">Пройти заново</button>
          <button class="btn btn-primary" type="button" id="btnCloseResult">К выбору квестов</button>
        </div>
      </div>
    `;

    $('#btnRestart').onclick = () => {
      currentIndex = 0;
      correctCount = 0;
      startQuest(currentQuest.id);
    };

    $('#btnCloseResult').onclick = () => {
      closeModal(gameModal);
      currentQuest = null;
      currentIndex = 0;
      correctCount = 0;
    };

    btnNext.style.display = 'none';
  }

  // Modal close
  function wireModalClose(modalEl, closeBtn) {
    if (closeBtn) {
      closeBtn.addEventListener('click', () => closeModal(modalEl));
    }
    modalEl.addEventListener('click', (e) => {
      const t = e.target;
      if (t && t.dataset && t.dataset.close === 'true') closeModal(modalEl);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modalEl.hidden) closeModal(modalEl);
    });
  }

  btnNext.addEventListener('click', () => {
    // handled in renderQuestion
  });

  btnCloseModal.addEventListener('click', () => closeModal(gameModal));
  btnCloseAbout.addEventListener('click', () => closeModal(aboutModal));

  btnAbout.addEventListener('click', () => openModal(aboutModal));

  wireModalClose(gameModal, btnCloseModal);
  wireModalClose(aboutModal, btnCloseAbout);

  // Footer year
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  renderQuests();
})();

