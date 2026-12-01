function startExercise() {
  questions = generateQuestions(selectedQ);
  currentQIndex = 0;
  score = 0;
  msElapsed = 0;
  practisedItems = new Set();

  showScreen('screen-exercise');
  startTimer();
  renderQuestion();
}

function startTimer() {
  clearInterval(timerInterval);
  const startTime = performance.now() - msElapsed;
  timerInterval = setInterval(() => {
    msElapsed = Math.floor(performance.now() - startTime);
    const timerEl = document.getElementById('hud-timer');
    timerEl.textContent = formatTime(msElapsed);
    // 8. Timer colour change: amber after 2 min, red after 4 min
    if (msElapsed >= 240000) {
      timerEl.style.color = 'var(--danger)';
    } else if (msElapsed >= 120000) {
      timerEl.style.color = 'var(--warning)';
    } else {
      timerEl.style.color = '';
    }
  }, 50);
}

function updateHUD() {
  document.getElementById('hud-progress').textContent = `${currentQIndex + 1} / ${questions.length}`;
  document.getElementById('hud-score').textContent = score;
  const pct = ((currentQIndex + 1) / questions.length) * 100;
  document.getElementById('progress-fill').style.width = pct + '%';
}

function showScreen(id) {
  // 6. Screen fade is handled by CSS animation on .screen.active
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const screen = document.getElementById(id);
  screen.classList.add('active');
  const skipLink = document.querySelector('.skip-link');
  if (skipLink) skipLink.setAttribute('href', '#' + id);
  scheduleDisplayLayout();
  // Focus now, before rendering: existing fill-input autofocus can then take over.
  screen.focus({ preventScroll: true });
}

function renderQuestion() {
  window.scrollTo({ top: 0, behavior: 'instant' });
  updateHUD();
  const q = questions[currentQIndex];
  const card = document.getElementById('q-card');
  const nextBtn = document.getElementById('btn-next');
  nextBtn.classList.remove('show');

  if (!q) { endExercise(); return; }

  updateNextBtn();
  if (q.type === '1A' || q.type === '1B' || q.type === '1C') renderMCQ(q, card);
  else if (q.type === 'fill') renderFill(q, card);
  else if (q.type === 'fill2') renderFill2(q, card);
  else if (q.type === 'match') renderMatch(q, card);
  else if (q.type === 'anagram') renderAnagram(q, card);
}

// ---- UNIT BADGE HELPER ----
function unitBadgeHTML(unitId) {
  if (!unitId) return '';
  const label = (UNITS[unitId] && UNITS[unitId].label) ? UNITS[unitId].label.toUpperCase() : unitId.toUpperCase();
  // derive CSS class from the numeric part of the unitId (e.g. "2nd-5" → "unit-5")
  const m = unitId.match(/(\d+)$/);
  const cls = m ? 'unit-' + m[1] : 'unit-mix';
  return `<span class="q-unit-badge ${cls}">${label}</span>`;
}

function matchUnitBadgeHTML(items) {
  // For matching questions: show unit badge only if all items share the same unit
  const ids = [...new Set(items.map(i => i.unitId).filter(Boolean))];
  if (ids.length === 1) return unitBadgeHTML(ids[0]);
  if (ids.length > 1) {
    return `<span class="q-unit-badge unit-mix">MIXED</span>`;
  }
  return '';
}

// Display adapter only: keep engine hints intact and use identical HTML for reveals.
function solidBlankHTML(html) {
  const template = document.createElement('template');
  template.innerHTML = html.replace(/(<span style="color:#FFD700;[^"]*">[^<]*<\/span>)?_{2,}/g,
    (match, firstLetter = '') => `<span class="blank-hint">${firstLetter}<span class="blank-line" role="img" aria-label="blank"></span></span>`);
  return template.innerHTML;
}

// ---- MCQ ----
function renderMCQ(q, card) {
  const badgeLabel = (q.type === '1A' || q.type === '1B') ? 'Choose the correct word / phrase' : 'Choose the correct definition';
  card.innerHTML = `
    <div class="q-card-header">
      <span class="q-type-badge badge-mcq">${badgeLabel}</span>
      ${unitBadgeHTML(q.item && q.item.unitId)}
    </div>
    <div class="q-text">${solidBlankHTML(q.prompt)}</div>
    <div class="mcq-options" id="mcq-opts"></div>
    <div class="def-reveal" id="def-reveal" role="status" aria-live="polite" aria-atomic="true"></div>
  `;
  const optsDiv = document.getElementById('mcq-opts');
  const displayOpts = q.displayOptions || q.options.map(o => italicise(o));
  q.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'mcq-opt';
    btn.innerHTML = displayOpts[idx];
    btn.onclick = () => handleMCQ(btn, opt, q);
    optsDiv.appendChild(btn);
  });
}

function handleMCQ(btn, chosen, q) {
  const allBtns = document.querySelectorAll('.mcq-opt');
  if (chosen === q.answer) {
    btn.classList.add('correct');
    allBtns.forEach(b => b.disabled = true);
    if (q.revealDef) {
      const rev = document.getElementById('def-reveal');
      rev.innerHTML = '📖 ' + q.revealDef;
      rev.classList.add('show');
    }
    if (!q._wrongAttempt) {
      score++;
      popScore();
    }
    practisedItems.add(q.item.item);
    document.getElementById('btn-next').classList.add('show');
  } else {
    btn.classList.add('wrong');
    btn.disabled = true;
    q._wrongAttempt = true;
  }
}

// ---- FILL IN THE BLANK (SPLIT / DOUBLE) ----
function renderFill2(q, card) {
  card.innerHTML = `
    <div class="q-card-header">
      <span class="q-type-badge badge-fill">Fill in the Blanks</span>
      ${unitBadgeHTML(q.item && q.item.unitId)}
    </div>
    <div class="q-text" id="q-prompt">${solidBlankHTML(q.prompt)}</div>
    <div class="fill2-inputs">
      <div class="fill2-row">
        <label class="fill2-row-label" for="fill2-1">Blank 1</label>
        <input type="text" class="fill-input" id="fill2-1" aria-describedby="q-prompt" placeholder="" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
      </div>
      <div class="fill2-row">
        <label class="fill2-row-label" for="fill2-2">Blank 2</label>
        <input type="text" class="fill-input" id="fill2-2" aria-describedby="q-prompt" placeholder="" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
      </div>
      <button class="btn-submit" id="btn-submit-fill2" onclick="handleFill2()">Submit</button>
    </div>
    <div class="fill-feedback" id="fill-feedback" role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="def-reveal" id="def-reveal" role="status" aria-live="polite" aria-atomic="true"></div>
  `;
  const i1 = document.getElementById('fill2-1');
  const i2 = document.getElementById('fill2-2');
  if (i1) {
    i1.addEventListener('keydown', e => { if (e.key === 'Enter') { i2 ? i2.focus() : document.getElementById('btn-submit-fill2').click(); } });
    i1.focus();
  }
  if (i2) {
    i2.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('btn-submit-fill2').click(); });
  }
}

function handleFill2() {
  const q = questions[currentQIndex];
  const i1 = document.getElementById('fill2-1');
  const i2 = document.getElementById('fill2-2');
  const feedback = document.getElementById('fill-feedback');
  const submitBtn = document.getElementById('btn-submit-fill2');
  if (!i1 || !i2 || !q) return;

  const v1 = i1.value.trim().toLowerCase();
  const v2 = i2.value.trim().toLowerCase();
  const [a1, a2] = q.answers;

  submitBtn.disabled = true;
  i1.disabled = true;
  i2.disabled = true;

  const isCorrect = v1 === a1 && v2 === a2;
  feedback.classList.add('show');

  if (isCorrect) {
    i1.classList.add('correct');
    i2.classList.add('correct');
    feedback.classList.add('ok');
    feedback.textContent = '✓ Correct!';
    score++;
    popScore();
    practisedItems.add(q.item.item);
  } else {
    if (v1 !== a1) i1.classList.add('wrong');
    else i1.classList.add('correct');
    if (v2 !== a2) i2.classList.add('wrong');
    else i2.classList.add('correct');
    feedback.classList.add('err');
    feedback.innerHTML = `✗ Incorrect!`;
    practisedItems.add(q.item.item);
    // Replace each hint inline in the sentence with the highlighted correct answer
    const qText = document.querySelector('.q-text');
    if (qText && q.hints) {
      const ansStyle = 'color:var(--hint);font-weight:800;font-size:1.1em;text-decoration:underline;letter-spacing:0.03em';
      let html = qText.innerHTML;
      if (q.hints[0]) html = html.replace(solidBlankHTML(q.hints[0]), `<span style="${ansStyle}">${q.answers[0]}</span>`);
      if (q.hints[1]) html = html.replace(solidBlankHTML(q.hints[1]), `<span style="${ansStyle}">${q.answers[1]}</span>`);
      qText.innerHTML = html;
    }
  }

  if (q.revealDef) {
    const rev = document.getElementById('def-reveal');
    rev.innerHTML = '📖 ' + q.revealDef;
    rev.classList.add('show');
  }

  document.getElementById('btn-next').classList.add('show');
}

// ---- FILL IN THE BLANK ----
function renderFill(q, card) {
  card.innerHTML = `
    <div class="q-card-header">
      <span class="q-type-badge badge-fill">Fill in the Blank</span>
      ${unitBadgeHTML(q.item && q.item.unitId)}
    </div>
    <div class="q-text" id="q-prompt">${solidBlankHTML(q.prompt)}</div>
    <div class="fill-wrap">
      <input type="text" class="fill-input" id="fill-input" aria-label="Answer" aria-describedby="q-prompt" placeholder="Type your answer…" autocomplete="off" autocorrect="off" spellcheck="false" />
      <button class="btn-submit" id="btn-submit-fill" onclick="handleFill('${escapeForAttr(q.answer)}', '${escapeForAttr(q.revealDef)}', '${escapeForAttr(q.displayAnswer || q.answer)}', '${escapeForAttr(q.answerFull || '')}')">Submit</button>
    </div>
    <div class="fill-feedback" id="fill-feedback" role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="def-reveal" id="def-reveal" role="status" aria-live="polite" aria-atomic="true"></div>
  `;
  const input = document.getElementById('fill-input');
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('btn-submit-fill').click();
  });
  // On mobile, scroll the question card into view when keyboard opens
  // Use a short delay to let the keyboard animation start first
  input.addEventListener('focus', () => {
    setTimeout(() => {
      const card = document.getElementById('q-card');
      const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (card) card.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }, 200);
  });
  input.focus();
}

function escapeForAttr(str) {
  return (str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function handleFill(correctAnswer, revealDef, displayAnswer, answerFull) {
  if (!displayAnswer) displayAnswer = correctAnswer;
  const input = document.getElementById('fill-input');
  const feedback = document.getElementById('fill-feedback');
  const submitBtn = document.getElementById('btn-submit-fill');
  const userAnswer = input.value.trim().toLowerCase();

  submitBtn.disabled = true;
  input.disabled = true;

  // Accept either the stripped answer (e.g. 'exposed to') or the full phrase (e.g. 'be exposed to')
  const isCorrect = userAnswer === correctAnswer.toLowerCase()
    || (answerFull && userAnswer === answerFull.toLowerCase());
  feedback.classList.add('show');

  if (isCorrect) {
    input.classList.add('correct');
    feedback.classList.add('ok');
    feedback.textContent = '✓ Correct!';
    score++;
    popScore();
    practisedItems.add(questions[currentQIndex].item.item);
  } else {
    input.classList.add('wrong');
    feedback.classList.add('err');
    feedback.innerHTML = `✗ Incorrect!`;
    practisedItems.add(questions[currentQIndex].item.item);
    // Replace the hint in the sentence prompt with the highlighted correct answer
    const qText = document.querySelector('.q-text');
    if (qText) {
      const answerSpan = `<span style="color:var(--hint);font-weight:800;font-size:1.1em;text-decoration:underline;letter-spacing:0.03em">${displayAnswer}</span>`;
      // Match the displayed solid-line hint without mutating the original engine string.
      const currentQ = questions[currentQIndex];
      if (currentQ && currentQ.hint) {
        qText.innerHTML = qText.innerHTML.replace(solidBlankHTML(currentQ.hint), answerSpan);
      }
    }
  }

  if (revealDef) {
    const rev = document.getElementById('def-reveal');
    rev.innerHTML = '📖 ' + revealDef;
    rev.classList.add('show');
  }

  document.getElementById('btn-next').classList.add('show');
}

// Display-only semantics for clickable divs; keyboard activation uses the existing click path.
function labelClickControl(el, label, disabled = false) {
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', label);
  setClickControlDisabled(el, disabled);
}

function setClickControlDisabled(el, disabled) {
  el.setAttribute('aria-disabled', String(disabled));
  el.tabIndex = disabled ? -1 : 0;
  // Assign once, including on cloned tiles: no native button activation or duplicate listeners.
  el.onkeydown = disabled ? null : clickControlKeydown;
}

function clickControlKeydown(e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  e.stopPropagation();
  const el = e.currentTarget;
  if (!e.repeat && el.getAttribute('aria-disabled') !== 'true' && typeof el.onclick === 'function') {
    el.click();
  }
}

// ---- ANAGRAM ----
/**
 * Render an anagram question.
 * The student sees the definition as a prompt, then a rack of shuffled letter tiles.
 * Selecting a rack tile leaves a fixed-size placeholder in its original position while
 * a copy appears in the answer field; tapping an answer tile restores the rack tile.
 */
function renderAnagram(q, card) {
  // Determine scalable font size: shrink for long words
  // Rack tiles: md (≤8), sm (9–11), xs (12–13), xxs (≥14)
  // Answer-field placed tiles use the same class but CSS overrides shrink them further
  const wordLen = q.answer.length;
  let tileFontClass = 'anagram-tile-font-md'; // default
  if (wordLen >= 14) tileFontClass = 'anagram-tile-font-xxs';
  else if (wordLen >= 12) tileFontClass = 'anagram-tile-font-xs';
  else if (wordLen >= 9) tileFontClass = 'anagram-tile-font-sm';

  card.innerHTML = `
    <div class="q-card-header">
      <span class="q-type-badge badge-anagram">Anagram</span>
      ${unitBadgeHTML(q.item && q.item.unitId)}
    </div>
    <div class="q-text anagram-prompt">${q.prompt}</div>
    <div class="anagram-answer" id="anagram-answer"></div>
    <div class="anagram-rack" id="anagram-rack"></div>
    <div class="anagram-btns">
      <button class="btn-submit" id="btn-anagram-submit" onclick="handleAnagramSubmit()" disabled>Submit</button>
    </div>
    <div class="fill-feedback" id="anagram-feedback" role="status" aria-live="polite" aria-atomic="true"></div>
  `;

  // Build rack tiles
  const rack = document.getElementById('anagram-rack');

  // Each rack tile gets a stable id so its position remains fixed while a matching
  // answer-field tile is shown above it.
  q.letters.forEach((letter, idx) => {
    const tile = document.createElement('div');
    tile.className = `anagram-tile ${tileFontClass}`;
    tile.id = `atile-${idx}`;
    tile.dataset.letter = letter;
    tile.dataset.idx = idx;
    tile.dataset.placed = 'false';
    tile.textContent = letter.toUpperCase();
    tile.onclick = () => anagramRackTileClick(tile, q);
    labelClickControl(tile, `Add letter ${letter.toUpperCase()} from rack position ${idx + 1}`);
    rack.appendChild(tile);
  });
}

/**
 * Enable Submit only when every tile has been placed in the answer field.
 */
function updateAnagramSubmitBtn(totalTiles) {
  const placed = document.getElementById('anagram-answer').querySelectorAll('.anagram-tile').length;
  const btn = document.getElementById('btn-anagram-submit');
  if (btn) btn.disabled = (placed < totalTiles);
}

/**
 * Toggle a rack tile between its selectable letter state and its fixed placeholder state.
 */
function setAnagramRackTileUsed(tile, used, q) {
  tile.dataset.placed = used ? 'true' : 'false';
  tile.classList.toggle('tile-placeholder', used);
  tile.textContent = used ? '' : tile.dataset.letter.toUpperCase();
  tile.onclick = used ? null : () => anagramRackTileClick(tile, q);
  setClickControlDisabled(tile, used);
  if (used) tile.setAttribute('aria-hidden', 'true');
  else tile.removeAttribute('aria-hidden');
}

/**
 * Create a separate answer-field tile linked to a rack tile. Keeping the source tile
 * in the rack prevents remaining letters from shifting under a fast tap.
 */
function makeAnagramAnswerTile(rackTile, q) {
  const tile = rackTile.cloneNode(true);
  tile.removeAttribute('id');
  tile.classList.remove('tile-placeholder');
  tile.classList.add('placed');
  tile.dataset.rackId = rackTile.id;
  tile.dataset.placed = 'true';
  tile.textContent = rackTile.dataset.letter.toUpperCase();
  tile.removeAttribute('aria-hidden');
  tile.onclick = () => anagramAnswerTileClick(tile, q);
  labelClickControl(tile, `Remove letter ${tile.textContent} from answer; return to rack position ${Number(rackTile.dataset.idx) + 1}`);
  return tile;
}

/**
 * Place a copy of a rack tile in the answer field while retaining a placeholder in the rack.
 */
function anagramRackTileClick(rackTile, q) {
  if (rackTile.dataset.placed === 'true') return;
  const restoreFocus = document.activeElement === rackTile;
  const answerTile = makeAnagramAnswerTile(rackTile, q);
  setAnagramRackTileUsed(rackTile, true, q);
  document.getElementById('anagram-answer').appendChild(answerTile);
  updateAnagramSubmitBtn(q.letters.length);
  if (restoreFocus) answerTile.focus();
}

/**
 * Remove an answer-field tile and reactivate its original rack position.
 */
function anagramAnswerTileClick(tile, q) {
  const rackTile = document.getElementById(tile.dataset.rackId);
  if (!rackTile) return;
  const restoreFocus = document.activeElement === tile;
  setAnagramRackTileUsed(rackTile, false, q);
  tile.remove();
  updateAnagramSubmitBtn(q.letters.length);
  if (restoreFocus) rackTile.focus();
}

/**
 * Check the student's answer against the correct word.
 */
function handleAnagramSubmit() {
  const q = questions[currentQIndex];
  const answerEl = document.getElementById('anagram-answer');
  const feedback = document.getElementById('anagram-feedback');
  if (!answerEl || !q) return;

  const tiles = answerEl.querySelectorAll('.anagram-tile');
  const typed = Array.from(tiles).map(t => t.dataset.letter).join('');

  // Disable Submit button and all tile interaction
  document.getElementById('btn-anagram-submit').disabled = true;
  answerEl.querySelectorAll('.anagram-tile').forEach(t => { t.onclick = null; setClickControlDisabled(t, true); });
  document.getElementById('anagram-rack').querySelectorAll('.anagram-tile').forEach(t => { t.onclick = null; setClickControlDisabled(t, true); });

  feedback.classList.add('show');

  if (typed === q.answer) {
    // ── Correct ──────────────────────────────────────────────────────────────
    tiles.forEach(t => t.classList.add('tile-correct'));
    feedback.classList.add('ok');
    feedback.textContent = '✓ Correct!';
    if (!q._wrongAttempt) {
      score++;
      popScore();
    }
    practisedItems.add(q.item.item);
    document.getElementById('btn-next').classList.add('show');
  } else if (typed.length === 0) {
    // ── Empty submit (give up) — animate correct answer tile-by-tile ─────────
    q._wrongAttempt = true;
    const rackEl = document.getElementById('anagram-rack');
    const correctLetters = q.answer.split('');
    const allRackTiles = Array.from(rackEl.querySelectorAll('.anagram-tile'));
    const letterMap = {};
    allRackTiles.forEach(t => {
      const l = t.dataset.letter;
      if (!letterMap[l]) letterMap[l] = [];
      letterMap[l].push(t);
    });
    correctLetters.forEach((letter, i) => {
      setTimeout(() => {
        const available = letterMap[letter];
        if (!available || available.length === 0) return;
        const rackTile = available.shift();
        const tile = makeAnagramAnswerTile(rackTile, q);
        setAnagramRackTileUsed(rackTile, true, q);
        tile.onclick = null;
        setClickControlDisabled(tile, true);
        tile.classList.add('tile-giveup');
        answerEl.appendChild(tile);
        if (i === correctLetters.length - 1) {
          setTimeout(() => {
    feedback.classList.add('err');
    feedback.textContent = '✗ No point awarded.';
    practisedItems.add(q.item.item);
    document.getElementById('btn-next').classList.add('show');
          }, 200);
        }
      }, i * 160);
    });
  } else {
    // ── Wrong (partial or incorrect answer) ──────────────────────────────────
    tiles.forEach(t => t.classList.add('tile-wrong'));
    feedback.classList.add('err');
    feedback.textContent = '✗ Incorrect! The correct answer is:';
    practisedItems.add(q.item.item);
    q._wrongAttempt = true;
    // Show correct answer as a row of green tiles below the feedback
    const correctRow = document.createElement('div');
    correctRow.className = 'anagram-correct-row';
    const wordLen = q.answer.length;
    let tileFontClass = 'anagram-tile-font-md';
    if (wordLen >= 14) tileFontClass = 'anagram-tile-font-xxs';
    else if (wordLen >= 12) tileFontClass = 'anagram-tile-font-xs';
    else if (wordLen >= 9) tileFontClass = 'anagram-tile-font-sm';
    q.answer.split('').forEach(letter => {
      const t = document.createElement('div');
      t.className = `anagram-tile ${tileFontClass} tile-correct tile-answer-reveal`;
      t.textContent = letter.toUpperCase();
      correctRow.appendChild(t);
    });
    feedback.insertAdjacentElement('afterend', correctRow);
    document.getElementById('btn-next').classList.add('show');
  }
}

// ---- MATCHING ----
function renderMatch(q, card) {
  matchState = {
    q,
    selectedWord: null,
    selectedDef: null,
    matched: {},
    anyMistake: false,
    totalItems: q.items.length
  };

  card.innerHTML = `
    <div class="q-card-header">
      <span class="q-type-badge badge-match">Matching</span>
      ${matchUnitBadgeHTML(q.items)}
    </div>
    <div class="q-text" style="font-size:0.9rem;margin-bottom:14px;">Match each word or phrase with its correct definition.</div>
    <div class="match-grid">
      <div class="match-col">
        <div class="match-col-label">Words / Phrases</div>
        <div id="match-words"></div>
      </div>
      <div class="match-col">
        <div class="match-col-label">Definitions</div>
        <div id="match-defs"></div>
      </div>
    </div>
    <div class="match-score-note" id="match-score-note" role="status" aria-live="polite" aria-atomic="true"></div>
  `;

  renderMatchItems();
}

function renderMatchItems() {
  const q = matchState.q;
  const wordsDiv = document.getElementById('match-words');
  const defsDiv = document.getElementById('match-defs');
  // Preserve keyboard focus across the existing redraw, without focusing controls on touch.
  const focusedCol = [wordsDiv, defsDiv].find(col => col.contains(document.activeElement));
  const focusedIndex = focusedCol ? Array.from(focusedCol.children).indexOf(document.activeElement) : -1;
  wordsDiv.innerHTML = '';
  defsDiv.innerHTML = '';

  q.items.forEach(item => {
    const div = document.createElement('div');
    if (matchState.matched[item.item]) {
      div.className = 'match-item matched';
    } else {
      div.className = 'match-item' + (matchState.selectedWord === item.item ? ' selected' : '');
      div.onclick = () => selectMatchWord(item.item);
    }
    div.innerHTML = `<span class="match-label">${italicise(item.item)}</span>`;
    labelClickControl(div, `Select word or phrase: ${div.textContent}`, div.classList.contains('matched'));
    div.setAttribute('aria-pressed', String(div.classList.contains('selected')));
    wordsDiv.appendChild(div);
  });

  q.defs.forEach(def => {
    const matchedItem = Object.entries(matchState.matched).find(([, v]) => v === def);
    const div = document.createElement('div');
    if (matchedItem) {
      div.className = 'match-item matched';
    } else {
      div.className = 'match-item' + (matchState.selectedDef === def ? ' selected' : '');
      div.onclick = () => selectMatchDef(def);
    }
    div.innerHTML = `<span class="match-label">${italicise(def)}</span>`;
    labelClickControl(div, `Select definition: ${div.textContent}`, div.classList.contains('matched'));
    div.setAttribute('aria-pressed', String(div.classList.contains('selected')));
    defsDiv.appendChild(div);
  });

  if (focusedCol && focusedIndex >= 0) {
    const controls = Array.from(focusedCol.children);
    const available = el => el.getAttribute('aria-disabled') !== 'true';
    const otherCol = focusedCol === wordsDiv ? defsDiv : wordsDiv;
    const target = controls.slice(focusedIndex).find(available) || controls.find(available)
      || Array.from(otherCol.children).find(available);
    if (target) target.focus();
  }
}

function selectMatchWord(word) {
  if (matchState.matched[word]) return;
  matchState.selectedWord = word;
  renderMatchItems();
  tryMatchPair();
}

function selectMatchDef(def) {
  if (Object.values(matchState.matched).includes(def)) return;
  matchState.selectedDef = def;
  renderMatchItems();
  tryMatchPair();
}

function tryMatchPair() {
  if (!matchState.selectedWord || !matchState.selectedDef) return;
  const word = matchState.selectedWord;
  const def = matchState.selectedDef;
  const correctDef = matchState.q.answers[word];

  if (def === correctDef) {
    matchState.matched[word] = def;
    matchState.selectedWord = null;
    matchState.selectedDef = null;
    const matchedItem = matchState.q.items.find(i => i.item === word);
    if (matchedItem) practisedItems.add(matchedItem.item);
    renderMatchItems();
    if (Object.keys(matchState.matched).length === matchState.totalItems) {
      if (!matchState.anyMistake) {
        score++;
        popScore();
      }
      const noteEl = document.getElementById('match-score-note');
      if (matchState.anyMistake) {
        noteEl.textContent = '✗ Mistakes were made – no point awarded.';
        noteEl.className = 'match-score-note err';
      } else {
        noteEl.textContent = '✓ All matched! +1 point';
        noteEl.className = 'match-score-note ok';
      }
      document.getElementById('btn-next').classList.add('show');
    }
  } else {
    matchState.anyMistake = true;
    matchState.selectedWord = null;
    matchState.selectedDef = null;
    flashWrong(word, def);
  }
}

function flashWrong(word, def) {
  document.querySelectorAll('.match-item').forEach(el => {
    const plainText = el.textContent;
    if (plainText === word || plainText === def) {
      el.classList.add('wrong-flash');
      setTimeout(() => { el.classList.remove('wrong-flash'); renderMatchItems(); }, 500);
    }
  });
}

// ---- NEXT QUESTION ----
function nextQuestion() {
  currentQIndex++;
  if (currentQIndex >= questions.length) {
    endExercise();
  } else {
    renderQuestion();
  }
}

function updateNextBtn() {
  const btn = document.getElementById('btn-next');
  const isLast = (currentQIndex === questions.length - 1);
  btn.textContent = isLast ? 'Finish Exercise ✓' : 'Next Question →';
}

// ---- SCORE POP (item 5) ----
function popScore() {
  const el = document.getElementById('hud-score');
  el.textContent = score;
  el.classList.remove('pop');
  // Force reflow to restart animation
  void el.offsetWidth;
  el.classList.add('pop');
  el.addEventListener('animationend', () => el.classList.remove('pop'), { once: true });
}

// ---- QUIT ----
function quitToTitle() {
  clearInterval(timerInterval);
  showScreen('screen-title');
}

// ---- END ----
function endExercise() {
  clearInterval(timerInterval);
  showScreen('screen-results');
  window.scrollTo({ top: 0, behavior: 'instant' });

  const total = questions.length;
  const displayScore = Math.min(score, total);
  document.getElementById('res-score').textContent = `${displayScore} / ${total}`;
  document.getElementById('res-time').textContent = formatTime(msElapsed);

  const pct = total > 0 ? displayScore / total : 0;
  let remark = '';
  if (pct === 1) remark = '🏆 Perfect! A flawless performance — well done!';
  else if (pct >= 0.9) remark = '🌟 Outstanding! You have mastered this unit!';
  else if (pct >= 0.75) remark = '🎉 Great work! Keep it up!';
  else if (pct >= 0.6) remark = '👍 Good effort! A little more practice will get you there.';
  else if (pct >= 0.4) remark = '📚 Keep practising — you are making progress!';
  else remark = '💪 Don\'t give up! Review the words and try again.';
  document.getElementById('res-remark').textContent = remark;

  // 9. Confetti for 100%
  if (pct === 1) launchConfetti();

  const { allPhrases, allWords } = buildPool();
  const practisedPhrases = allPhrases.filter(p => practisedItems.has(p.item)).sort((a, b) => a.item.localeCompare(b.item));
  const practisedWords = allWords.filter(w => practisedItems.has(w.item)).sort((a, b) => a.item.localeCompare(b.item));

  function renderVocabList(items, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    if (items.length === 0) {
      container.innerHTML = '<div style="color:var(--text-muted);font-size:0.85rem;">None practised.</div>';
      return;
    }
    items.forEach(item => {
      const div = document.createElement('div');
      div.className = 'vocab-item';
      // Unit label pill: small coloured text badge showing e.g. "U5"
      let labelHTML = '';
      if (item.unitId) {
        const m = item.unitId.match(/(\d+)$/);
        const cls = m ? 'unit-' + m[1] : '';
        const fullLabel = (UNITS[item.unitId] && UNITS[item.unitId].label) || item.unitId;
        const shortLabel = fullLabel.replace('Unit ', 'U'); // "Unit 5" → "U5"
        labelHTML = `<span class="vi-unit-label ${cls}" title="${fullLabel}">${shortLabel}</span>`;
      }
      const posDisplay = item.pos === 'phrase' ? 'phr' : (item.pos || '');
      const posHTML = posDisplay ? `<span class="vi-pos">${posDisplay}</span>` : '';
      // CEFR level badge (words only — phrases never have cefrLevel)
      let cefrHTML = '';
      if (item.cefrLevel && item.pos !== 'phrase') {
        const cefrKey = item.cefrLevel.toLowerCase().replace(/[^a-z0-9]/g, '');
        cefrHTML = `<span class="vi-cefr cefr-${cefrKey}">${item.cefrLevel}</span>`;
      }
      div.innerHTML = `${labelHTML}<span class="vi-word">${italicise(item.item)}</span>${posHTML}${cefrHTML}<span class="vi-def">${italicise(getDef(item))}</span>`;
      container.appendChild(div);
    });
  }
  renderVocabList(practisedPhrases, 'vocab-phrases-list');
  renderVocabList(practisedWords, 'vocab-words-list');
  const wcEl = document.getElementById('vocab-words-count');
  const pcEl = document.getElementById('vocab-phrases-count');
  if (wcEl) wcEl.textContent = `(${practisedWords.length})`;
  if (pcEl) pcEl.textContent = `(${practisedPhrases.length})`;
  // Reset scroll position of each list container to the top
  ['vocab-phrases-list', 'vocab-words-list'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.scrollTop = 0;
  });
}

function playAgain() {
  // Remove any leftover confetti pieces
  document.querySelectorAll('.confetti-piece').forEach(el => el.remove());
  showScreen('screen-title');
}

// ---- CONFETTI (item 9) ----
function launchConfetti() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colours = ['#a78bfa','#06b6d4','#f59e0b','#10b981','#f472b6','#60a5fa'];
  for (let i = 0; i < 80; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.setAttribute('aria-hidden', 'true');
    el.style.left = Math.random() * 100 + 'vw';
    el.style.background = colours[Math.floor(Math.random() * colours.length)];
    el.style.width = (8 + Math.random() * 8) + 'px';
    el.style.height = (8 + Math.random() * 8) + 'px';
    el.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    el.style.animationDuration = (2 + Math.random() * 2.5) + 's';
    el.style.animationDelay = (Math.random() * 1.2) + 's';
    document.body.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }
}

// ---- DISPLAY ACCESSIBILITY ----
function syncFlashcardAccessibility() {
  const card = document.getElementById('fc-card');
  const description = document.getElementById('fc-description');
  if (!card || !description) return;
  const front = card.querySelector('.fc-front');
  const back = card.querySelector('.fc-back');
  if (!front || !back) return;

  const flipped = card.classList.contains('flipped');
  const text = id => (document.getElementById(id)?.textContent || '').replace(/\s+/g, ' ').trim();
  const word = text(flipped ? 'fc-item-reminder' : 'fc-item');
  card.setAttribute('aria-label', word ? `Flashcard: ${word}` : 'Flashcard');
  card.setAttribute('aria-pressed', String(flipped));
  front.setAttribute('aria-hidden', String(flipped));
  back.setAttribute('aria-hidden', String(!flipped));

  const details = [flipped ? 'Definition side.' : 'Word side.'];
  if (flipped) {
    const definition = text('fc-def');
    const sentence = text('fc-sentence');
    if (definition) details.push(`Definition: ${definition}`);
    if (sentence) details.push(`Example sentence: ${sentence}`);
    details.push('Activate to show the word.');
  } else {
    const pos = text('fc-pos');
    const cefr = document.getElementById('fc-cefr');
    if (pos) details.push(`Part of speech: ${pos}.`);
    if (cefr && cefr.style.display !== 'none' && text('fc-cefr')) details.push(`CEFR level: ${text('fc-cefr')}.`);
    details.push('Activate to reveal the definition.');
  }
  const nextDescription = details.join(' ');
  if (description.textContent !== nextDescription) description.textContent = nextDescription;
}

function initDisplayAccessibility() {
  const groups = ['term-group', 'unit-group', 'qcount-group', 'lang-group']
    .map(id => document.getElementById(id)).filter(Boolean);
  const syncPressed = () => groups.forEach(group => {
    group.querySelectorAll('.opt-btn').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.classList.contains('selected')));
    });
  });
  syncPressed();
  // The engine remains the only owner of selection; observe class changes and rebuilt units.
  const observer = new MutationObserver(syncPressed);
  groups.forEach(group => observer.observe(group, {
    attributes: true, attributeFilter: ['class'], childList: true, subtree: true
  }));

  syncFlashcardAccessibility();
  const flashcard = document.getElementById('fc-card');
  if (flashcard) {
    // Covers render/navigation/shuffle/swipe and flips without taking over engine state.
    // ARIA writes are excluded; the description is outside the observed card, avoiding loops.
    const flashcardObserver = new MutationObserver(syncFlashcardAccessibility);
    flashcardObserver.observe(flashcard, {
      attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true
    });
  }

  [['hud-progress', 'Question progress'], ['hud-score', 'Score'], ['fc-counter', 'Flashcard progress']]
    .forEach(([id, label]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      el.setAttribute('aria-label', label);
    });
  // Intentionally exclude hud-timer: its hundredths must not generate live announcements.
}

// ---- DISPLAY LAYOUT ----
const scheduleDisplayLayout = (() => {
  const topbar = document.querySelector('.site-topbar');
  const card = document.getElementById('fc-card');
  const inner = document.getElementById('fc-card-inner');
  const screen = document.getElementById('screen-flashcard');
  let frame = null;
  let resizeDelay = null;
  let topbarHeight = -1;
  let cardWidth = -1;

  function syncLayout() {
    frame = null;
    if (topbar) {
      const height = Math.ceil(topbar.getBoundingClientRect().height);
      if (height !== topbarHeight) {
        topbarHeight = height;
        document.documentElement.style.setProperty('--topbar-height', height + 'px');
      }
    }
    if (screen && screen.classList.contains('active') && card && inner
        && card.getBoundingClientRect().width > 0
        && inner.querySelector('.fc-front') && inner.querySelector('.fc-back')) {
      // Remove stale heights BEFORE the engine reads the faces, so cards can also shrink.
      card.style.minHeight = '';
      inner.style.minHeight = '';
      fcSyncHeight();
    }
  }

  function schedule() {
    if (frame === null) frame = requestAnimationFrame(syncLayout);
  }

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(entries => {
      entries.forEach(entry => {
        if (entry.target === topbar) {
          if (Math.ceil(topbar.getBoundingClientRect().height) !== topbarHeight) schedule();
        } else if (entry.target === card) {
          const width = entry.contentRect.width;
          // Ignore height-only notifications caused by fcSyncHeight's own minHeight writes.
          if (Math.abs(width - cardWidth) > 0.5) {
            cardWidth = width;
            schedule();
          }
        }
      });
    });
    if (topbar) observer.observe(topbar);
    if (card) observer.observe(card);
  }

  if (inner) {
    // The engine replaces card text on navigation; do not observe its height/style mutations.
    const observer = new MutationObserver(schedule);
    observer.observe(inner, { childList: true, characterData: true, subtree: true });
  }

  const onResize = () => {
    clearTimeout(resizeDelay);
    resizeDelay = setTimeout(schedule, 120);
  };
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
  window.addEventListener('load', schedule, { once: true });
  if (document.fonts) {
    document.fonts.ready.then(schedule);
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', schedule);
  }
  schedule();
  return schedule;
})();

// ============================================================
// INIT
// ============================================================
selectLang('zh');
validateData();
initDisplayAccessibility();

(function() {
  const el = document.getElementById('copyright-year');
  if (el) el.textContent = new Date().getFullYear();
})();
