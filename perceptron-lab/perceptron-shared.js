
    // =========================================================================
    // 1. STATE & CONSTANTS
    // =========================================================================
    const DEFAULT_WEIGHTS = [0, 0, 0, 0, 0];

    const state = {
      inputs: [
        { id: 1, name: 'good',     val: 0, weight: 0 },
        { id: 2, name: 'great',    val: 0, weight: 0 },
        { id: 3, name: 'not',      val: 0, weight: 0 },
        { id: 4, name: 'terrible', val: 0, weight: 0 },
        { id: 5, name: 'bad',      val: 0, weight: 0 }
      ],
      displayedWaterLevel: 0.0,
      gateOpenProgress: 0.0,
      wavePhase: 0,
      particles: []
    };

    // Exact-word detectors: input = 1 only if the whole word is present.
    const DETECTORS = {
      good:     /\bgood\b/i,
      great:    /\bgreat\b/i,
      not:      /\bnot\b/i,
      terrible: /\bterrible\b/i,
      bad:      /\bbad\b/i
    };

    // The 8 training reviews. y starts unlabelled (null) — the students label them.
    // `truth` is the correct label: it flags wrong student labels AND lets
    // hand-tuning / training use the right answer even before students label.
    const SAMPLES = [
      { id: 1, text: "That's right....the red velvet cake.....ohhh this stuff is so good.", y: null, added: false, truth: 1 },
      { id: 2, text: "It was so bad, I had lost the heart to finish it.", y: null, added: false, truth: -1 },
      { id: 3, text: "Great food and service, huge portions and they give a military discount.", y: null, added: false, truth: 1 },
      { id: 4, text: "The burger is good beef, cooked just right.", y: null, added: false, truth: 1 },
      { id: 5, text: "I mean really, how do you get so famous for your fish and chips when it's so terrible!?!", y: null, added: false, truth: -1 },
      { id: 6, text: "It's NOT hard to make a decent hamburger.", y: null, added: false, truth: -1 },
      { id: 7, text: "REAL sushi lovers, let's be honest - Yama is not that good.", y: null, added: false, truth: -1 },
      { id: 8, text: "Great food and great service in a clean and friendly setting.", y: null, added: false, truth: 1 }
    ];
    let nextSampleId = 9;

    // Session 4: 4 UNSEEN reviews (2 in-distribution, 1 "not"-trap, 1 with no known words)
    const TESTS = [
      { text: "The pizza was great and the staff were friendly.", y: 1 },
      { text: "The soup was terrible and the bread was bad.", y: -1 },
      { text: "The staff were friendly and the place was spotless.", y: 1 },
      { text: "I did not expect this to be so good!", y: 1 }
    ];

    const NODE_X = 124;
    const TANK_ENTRY_X = 424;
    const LEARNING_RATE = 0.1;   // the step size: w ← w − 0.1 × g
    // Input nodes and tank entries spread evenly over their vertical ranges.
    // Computed (not hardcoded) so the diagram keeps working when Session 4
    // adds an extra keyword and the perceptron grows an extra input.
    function nodeY(idx) {
      const n = state.inputs.length;
      return n <= 1 ? 248 : 84 + (412 - 84) * idx / (n - 1);
    }
    function entryY(idx) {
      const n = state.inputs.length;
      return n <= 1 ? 235 : 178 + (292 - 178) * idx / (n - 1);
    }
    const TANK_ZERO_Y = 250;
    const PX_PER_UNIT = 32.5;

    let learnedWeights = null;
    let trainedWeights = null;   // the train session's own weights — survives session switches
    let makeTrainedWeights = null; // the make session's own weights
    let prevView = null;
    // Per-session input lists: sessions 1–3 always use the original five;
    // Session 4 clones them (so the train perceptron never changes) and can
    // grow extra keywords. The test session shows whichever is newest.
    const baseInputs = state.inputs;
    let makeInputs = null;
    let builtInputCount = state.inputs.length;

    const trainer = {
      started: false, pass: 1, idx: 0, step: 0,
      mistakesThisPass: 0, totalMistakes: 0, converged: false, samples: [],
      current: null
    };
    const makeTrainer = {
      started: false, pass: 1, idx: 0, step: 0,
      mistakesThisPass: 0, totalMistakes: 0, converged: false, samples: [],
      current: null
    };
    // T points at whichever trainer the visible session drives:
    // session 3 uses `trainer`, session 4 (Make) uses `makeTrainer`.
    let T = trainer;

    // Session 4 (Make): a new review whose only keyword is the one students
    // should add ("friendly") — it shows why the representation matters.
    const MAKE_SAMPLE = {
      id: 9,
      text: 'The waiter was friendly and checked on us often.',
      y: 1,
      truth: 1,
      added: false
    };
    const SUBS = ['₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈'];
    function subLabel(i) { return SUBS[i] || String(i + 1); }

    function updateBpTitles() {
      const n = state.inputs.length;
      const gs = Array.from({ length: n }, (_, i) => 'g' + subLabel(i)).join(', ');
      const ws = Array.from({ length: n }, (_, i) => 'w' + subLabel(i)).join(', ');
      const gEl = document.getElementById('stageTitleGradient');
      const wEl = document.getElementById('stageTitleUpdate');
      if (gEl) gEl.textContent = `3 · Calculate the gradients: ${gs}`;
      if (wEl) wEl.textContent = `4 · Update ${ws} — each wᵢ becomes wᵢ − 0.1 × gᵢ`;
    }

    // =========================================================================
    // 2. HELPERS
    // =========================================================================
    function escapeHtml(s) {
      return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function fmtNum(v) {
      if (Math.abs(v - Math.round(v)) < 1e-9) {
        const n = Math.round(v);
        return (n > 0 ? '+' : '') + n;
      }
      return (v > 0 ? '+' : '') + v.toFixed(1);
    }
    // sums keep 2 decimal digits (whole numbers stay clean)
    function fmtSum(v) {
      if (Math.abs(v - Math.round(v)) < 1e-9) {
        const n = Math.round(v);
        return (n > 0 ? '+' : '') + n;
      }
      return (v > 0 ? '+' : '') + v.toFixed(2);
    }
    // weights keep 2 decimal digits too, so badge ×(w) matches the sums
    function fmtW2(v) {
      if (Math.abs(v - Math.round(v)) < 1e-9) {
        const n = Math.round(v);
        return (n > 0 ? '+' : '') + n;
      }
      return (v > 0 ? '+' : '') + v.toFixed(2);
    }
    // format a tanh output: +0.76 / −0.31 / 0
    function fmtTanh(v) {
      if (Math.abs(v) < 0.005) return '0';
      return (v > 0 ? '+' : '') + v.toFixed(2);
    }
    function fmtDec(v, d) {
      if (Math.abs(v) < 0.005) return '0';
      return (v > 0 ? '+' : '') + v.toFixed(d);
    }
    function weightsVector() { return state.inputs.map(it => it.weight); }
    function clampW(v) { return Math.max(-2, Math.min(2, v)); }
    function countWord(text, name) {
      return (text.match(new RegExp('\\b' + name + '\\b', 'gi')) || []).length;
    }
    function sampleVector(text) {
      // each input = how many times the keyword appears (counts, not presence)
      return state.inputs.map(it => countWord(text, it.name));
    }
    function dotVec(vec) {
      return state.inputs.reduce((acc, it, i) => acc + vec[i] * it.weight, 0);
    }
    // The label the machine actually uses: the student's label if they set one,
    // otherwise the hidden correct label — so tuning/training never block.
    function effectiveY(s) {
      return s.y !== null ? s.y : (s.truth !== undefined ? s.truth : null);
    }
    function labeledSamples() { return SAMPLES.filter(s => effectiveY(s) !== null); }
    function predictWith(vec, text) {
      const x = sampleVector(text);
      const score = x.reduce((acc, v, i) => acc + v * (vec[i] ?? 0), 0);
      // three-state decision: >0 positive, <0 negative, exactly 0 = neutral
      return { x, score, pred: score > 0 ? 1 : (score < 0 ? -1 : 0) };
    }
    function predEmoji(p) { return p > 0 ? '😁' : (p < 0 ? '😡' : '😐'); }
    function markHits(text) {
      // highlight every current keyword — including ones added in Session 4
      let h = escapeHtml(text);
      state.inputs.forEach((it, i) => {
        const cls = i >= 5 ? 'new' : (i === 2 ? 'negat' : (i < 2 ? 'pos' : 'neg'));
        h = h.replace(new RegExp('\\b' + it.name + '\\b', 'gi'), m => `<mark class="mk ${cls}">${m}</mark>`);
      });
      return h;
    }
    function applyWeights(vec) {
      state.inputs.forEach((it, i) => { if (vec[i] !== undefined) it.weight = vec[i]; });
      updateDiagramGraphics(false);
    }

    // =========================================================================
    // 3. INIT
    // =========================================================================
    function initUI() {
      // multi-page version: restore shared state, then let this page render itself
      restoreAll();
      if (window.PAGE_INIT) window.PAGE_INIT();
      addInitializeButton();
    }

    // a small "⟳ Initialize" button in the header: wipes all saved state so the
    // demo starts fresh (labels, scores, weights and training progress)
    function addInitializeButton() {
      const nav = document.querySelector('.stepper');
      if (!nav || document.getElementById('initBtn')) return;
      const b = document.createElement('button');
      b.id = 'initBtn';
      b.className = 'mini-btn';
      b.style.cssText = 'margin-left:.6rem;';
      b.textContent = '⟳ Initialize';
      b.addEventListener('click', () => {
        if (window.confirm('Start over? All labels, scores and trained weights will be cleared.')) {
          skipSave = true;   // don't re-save the old state on the way out
          try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
          location.href = 'session-1-data.html';
        }
      });
      nav.appendChild(b);
    }

    // draw the tanh activation curve into the activation box
    function initTanhCurve() {
      const pts = [];
      for (let s = -3.6; s <= 3.6; s += 0.3) {
        pts.push(`${(652 + s * 15).toFixed(1)} ${(235 - Math.tanh(s) * 30).toFixed(1)}`);
      }
      const el = document.getElementById('tanhCurve');
      if (el) el.setAttribute('d', 'M ' + pts.join(' L '));
    }

    // =========================================================================
    // 4. SESSION SWITCHING
    // =========================================================================
    function showView(n) {
      const enteringFrom = prevView;
      prevView = n;
      T = (n === 4) ? makeTrainer : trainer;   // Session 4 drives its own trainer

      // the perceptron each session sees:
      // sessions 1–3: the original five inputs (make never changes them)
      // sessions 4–5: the extended inputs, once a keyword has been added
      state.inputs = ((n === 4 || n === 5) && makeInputs) ? makeInputs : baseInputs;
      if (state.inputs.length !== builtInputCount) {
        builtInputCount = state.inputs.length;
        buildStaticSvgNodes();
        initParticles();
        updateBpTitles();
      }

      [1, 2, 3, 4, 5].forEach(k => {
        document.getElementById('view-' + k).classList.toggle('hidden', k !== n);
      });
      document.querySelectorAll('.step-btn').forEach(btn => {
        const k = +btn.dataset.view;
        btn.classList.toggle('active', k === n);
        btn.classList.toggle('done', k < n);
      });

      const card = document.getElementById('diagramCard');
      const bp = document.getElementById('bpCard');
      const review = document.getElementById('reviewCard');
      if (n === 3) {
        document.getElementById('reviewSlot3').appendChild(review);
        document.getElementById('stage-2').appendChild(card);
        document.getElementById('bpSlot3').appendChild(bp);
        review.style.display = 'block';
        card.style.display = 'block';
        bp.style.display = 'block';
        if (enteringFrom !== 3) {
          if (trainedWeights === null) {
            startTraining();                  // first visit: fresh run from zero
          } else {
            // resume: restore the trainer's weights and re-show the current review's computation
            applyWeights(trainedWeights);
            T.samples = labeledSamples();   // pick up any samples added in Session 1
            if (T.idx >= T.samples.length) T.idx = 0;
            clearStages();
            renderTrainerStep();
            if (!T.converged) {
              revealUpToStep();
              setNavButtons(true);
            }
          }
        }
      } else if (n === 4) {
        document.getElementById('reviewSlot4').appendChild(review);
        document.getElementById('makeStage').appendChild(card);
        document.getElementById('bpSlot4').appendChild(bp);
        review.style.display = 'block';
        card.style.display = 'block';
        bp.style.display = 'block';
        if (enteringFrom !== 4) renderMakeSession();
      } else if (n === 5) {
        document.getElementById('testStage').appendChild(card);
        card.style.display = 'block';
        document.getElementById('bpHolder').appendChild(bp);
        document.getElementById('reviewHolder').appendChild(review);
      } else {
        document.getElementById('diagramHolder').appendChild(card);
        document.getElementById('bpHolder').appendChild(bp);
        document.getElementById('reviewHolder').appendChild(review);
      }

      if (n === 1) renderDataset();
      if (n === 2) renderSession2();
      if (n === 5) renderTests();
    }

    // =========================================================================
    // 4.5 SESSION 2 — SCORE THE KEYWORDS (each word gets a score from −1 to 1)
    // =========================================================================
    const wordScores = [0, 0, 0, 0, 0];   // good, great, not, terrible, bad

    function updateWordScore(idx, rawVal) {
      wordScores[idx] = parseFloat(rawVal);
      renderSession2();
    }

    function markHitsWithScores(text) {
      let h = escapeHtml(text);
      state.inputs.slice(0, 5).forEach((it, i) => {
        const cls = i === 2 ? 'negat' : (i < 2 ? 'pos' : 'neg');
        const re = new RegExp('\\b' + it.name + '\\b', 'gi');
        h = h.replace(re, m => `<mark class="mk ${cls}">${m}<span class="mk-score">${fmtNum(wordScores[i])}</span></mark>`);
      });
      return h;
    }

    function renderSession2() {
      // keyword slider table (equal-length, aligned sliders)
      document.getElementById('wordScoreTable').innerHTML = state.inputs.slice(0, 5).map((it, i) => `
        <div class="flex items-center gap-3" style="border:2px solid #CBD5E1; border-radius:.75rem; padding:.5rem .7rem;">
          <span class="kw" style="font-size:1.05rem; min-width:5.5rem; text-align:center;">${it.name}</span>
          <span class="font-mono-code font-bold text-rose-600" style="width:1.2rem; text-align:center;">-1</span>
          <input type="range" min="-1" max="1" step="0.1" value="${wordScores[i]}" class="weight-slider flex-1" oninput="updateWordScore(${i}, this.value)" aria-label="Score for ${it.name}" />
          <span class="font-mono-code font-bold text-teal-700" style="width:1.2rem; text-align:center;">+1</span>
          <span class="font-mono-code font-bold text-base" style="min-width:3rem; width:3rem; text-align:center;">${fmtNum(wordScores[i])}</span>
        </div>`).join('');

      // each review: highlighted keywords with their scores, a highlighted numeric target, and the total
      let matches = 0;
      document.getElementById('scoreReviewRows').innerHTML = SAMPLES.map(s => {
        const y = effectiveY(s);
        const x = sampleVector(s.text);
        // count every occurrence of each keyword — "great great" adds the score twice
        const fired = state.inputs.slice(0, 5).map((it, i) => ({ it, i, count: countWord(s.text, it.name) })).filter(o => o.count > 0);
        const total = fired.reduce((a, o) => a + wordScores[o.i] * o.count, 0);
        const ok = y !== null && total !== 0 && (total > 0) === (y > 0);
        if (ok) matches++;
        const yTxt = y === null ? '—' : (y > 0 ? 'positive' : 'negative');
        const panelCls = y === null ? 'none' : (ok ? 'ok' : 'bad');
        return `<div class="ds-row">
          <div class="ds-num">#${s.id}</div>
          <div class="flex-1 min-w-0">
            <div class="ds-text score-text">“${markHitsWithScores(s.text)}”</div>
          </div>
          <div class="ds-meta">
            <span class="cmp-panel ${panelCls}">
              <span class="cmp-item">label = <b>${yTxt}</b>,</span>
              <span class="cmp-item">total = <b>${fmtNum(total)}</b></span>
              <span class="cmp-mark">${y === null ? '·' : (ok ? '✓' : '✗')}</span>
            </span>
          </div>
        </div>`;
      }).join('');

      document.getElementById('scoreMatch').innerHTML =
        `<span class="score-card">${matches} / ${SAMPLES.length} reviews match their label</span>`;

      document.getElementById('scoreCongrats').innerHTML = (matches === SAMPLES.length)
        ? `<div class="banner ok">🎉 <b>Great job!</b> Every review matches its label!</div>`
        : '';
    }

    // =========================================================================
    // 5. SESSION 1 — DATASET: label it yourself, extend it
    // =========================================================================
    function renderDataset() {
      document.getElementById('datasetRows').innerHTML = SAMPLES.map(s => {
        const labeled = s.y !== null;
        const wrong = labeled && s.truth !== undefined && s.y !== s.truth;
        return `<div class="ds-row ${wrong ? 'wrong' : ''}">
          <div class="ds-num">#${s.id}</div>
          <div class="flex-1 min-w-0">
            <div class="ds-text">“${escapeHtml(s.text)}”</div>
          </div>
          <div class="ds-meta">
            <div class="flex gap-2">
              <button class="lbl-btn pos ${s.y === 1 ? 'active' : ''}" onclick="setSampleLabel(${s.id}, 1)">😁</button>
              <button class="lbl-btn neg ${s.y === -1 ? 'active' : ''}" onclick="setSampleLabel(${s.id}, -1)">😡</button>
            </div>
            ${wrong
              ? '<span class="warn-tag">⚠ re-read this one — is the label right?</span>'
              : (labeled
                ? (s.added ? `<button class="lbl-btn small" onclick="removeSample(${s.id})" title="Remove this review">✕ remove</button>` : '')
                : '<span class="no-label-tag">no label yet</span>')}
          </div>
        </div>`;
      }).join('');

      const labeled = SAMPLES.filter(s => s.y !== null).length;
      const wrongCount = SAMPLES.filter(s => s.truth !== undefined && s.y !== null && s.y !== s.truth).length;
      const posCount = SAMPLES.filter(s => s.y === 1).length;
      const negCount = SAMPLES.filter(s => s.y === -1).length;
      document.getElementById('datasetStats').innerHTML =
        `<span class="score-card pos">😁 Positive reviews: <b>${posCount}</b></span>` +
        `<span class="score-card neg">😡 Negative reviews: <b>${negCount}</b></span>`;
      document.getElementById('labelCount').innerHTML =
        `<b>${labeled} / ${SAMPLES.length}</b> labelled` +
        (wrongCount > 0
          ? ` · <span class="warn-tag">⚠ ${wrongCount} label${wrongCount > 1 ? 's' : ''} look${wrongCount > 1 ? '' : 's'} wrong — check the highlighted rows</span>`
          : '');
    }

    function setSampleLabel(id, y) {
      const s = SAMPLES.find(s => s.id === id);
      if (!s) return;
      s.y = (s.y === y) ? null : y;   // click again to remove the label
      renderDataset();
    }

    function addSample(y) {
      const input = document.getElementById('newSampleInput');
      const text = input.value.trim();
      if (!text) { input.focus(); return; }
      SAMPLES.push({ id: nextSampleId++, text, y, added: true });
      input.value = '';
      renderDataset();
    }

    function removeSample(id) {
      const idx = SAMPLES.findIndex(s => s.id === id);
      if (idx >= 0 && SAMPLES[idx].added) SAMPLES.splice(idx, 1);
      renderDataset();
    }

    // =========================================================================
    // 7. STATIC SVG NODES
    // =========================================================================
    function buildStaticSvgNodes() {
      const connGroup = document.getElementById('connectionsGroup');
      const badgesGroup = document.getElementById('weightBadgesGroup');
      const nodesGroup = document.getElementById('inputNodesGroup');

      connGroup.innerHTML = '';
      badgesGroup.innerHTML = '';
      nodesGroup.innerHTML = '';

      state.inputs.forEach((item, idx) => {
        const y1 = nodeY(idx);
        const y2 = entryY(idx);
        const pathD = createCurvePath(NODE_X + 28, y1, TANK_ENTRY_X, y2);

        const trackPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        trackPath.setAttribute('d', pathD);
        trackPath.setAttribute('fill', 'none');
        trackPath.setAttribute('stroke', '#E2E8F0');
        trackPath.setAttribute('stroke-width', '2');
        connGroup.appendChild(trackPath);

        const activePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        activePath.setAttribute('id', 'connLine_' + idx);
        activePath.setAttribute('d', pathD);
        activePath.setAttribute('fill', 'none');
        activePath.setAttribute('stroke-linecap', 'round');
        activePath.setAttribute('marker-end', 'url(#arrow)');
        connGroup.appendChild(activePath);

        // place the badge exactly ON the connection line (midpoint of the curve)
        const mid = getPointOnConnection(idx, 0.5);
        const badgeX = mid.x;
        const badgeY = mid.y;
        const badgeG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        badgeG.setAttribute('id', 'weightBadge_' + idx);
        badgeG.setAttribute('transform', `translate(${badgeX}, ${badgeY})`);
        badgeG.innerHTML = `
          <rect id="weightBadgeRect_${idx}" x="-46" y="-17" width="92" height="34" rx="9" fill="#FFFFFF" stroke="#1E293B" stroke-width="2" />
          <text id="weightBadgeText_${idx}" x="0" y="6" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="700" font-size="16" fill="#0F766E">× 0.0</text>
        `;
        badgesGroup.appendChild(badgeG);

        const nodeG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        nodeG.setAttribute('id', 'inputNode_' + idx);
        nodeG.setAttribute('transform', `translate(${NODE_X}, ${y1})`);
        nodeG.innerHTML = `
          <circle id="inputCircle_${idx}" cx="0" cy="0" r="27" fill="#F1F5F9" stroke="#94A3B8" stroke-width="3" />
          <text id="inputValText_${idx}" x="0" y="0" text-anchor="middle" dominant-baseline="central" font-family="ui-monospace,Menlo,monospace" font-weight="700" font-size="22" fill="#94A3B8">0</text>
          <text x="-38" y="0" text-anchor="end" dominant-baseline="central" font-family="sans-serif" font-weight="700" font-size="17" fill="#334155">#${item.name}</text>
        `;
        nodesGroup.appendChild(nodeG);
      });
    }

    function createCurvePath(x1, y1, x2, y2) {
      const midX = (x1 + x2) * 0.5;
      return `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
    }

    function getPointOnConnection(idx, t) {
      const x1 = NODE_X + 28;
      const y1 = nodeY(idx);
      const x2 = TANK_ENTRY_X;
      const y2 = entryY(idx);
      const midX = (x1 + x2) * 0.5;
      const u = 1 - t;
      const tt = t * t, uu = u * u, uuu = uu * u, ttt = tt * t;
      const x = uuu * x1 + 3 * uu * t * midX + 3 * u * tt * midX + ttt * x2;
      const y = uuu * y1 + 3 * uu * t * y1 + 3 * u * tt * y2 + ttt * y2;
      return { x, y };
    }

    function initParticles() {
      const pGroup = document.getElementById('particlesGroup');
      pGroup.innerHTML = '';
      state.particles = [];
      for (let i = 0; i < state.inputs.length; i++) {
        for (let k = 0; k < 3; k++) {
          const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          circle.setAttribute('r', '5');
          circle.setAttribute('stroke', '#1E293B');
          circle.setAttribute('stroke-width', '1.5');
          circle.setAttribute('opacity', '0');
          pGroup.appendChild(circle);
          state.particles.push({ connIdx: i, progress: k / 3, el: circle });
        }
      }
    }

    // =========================================================================
    // 8. DIAGRAM UPDATE
    // =========================================================================
    function computeWeightedSum() {
      return state.inputs.reduce((acc, item) => acc + item.val * item.weight, 0);
    }

    function updateDiagramGraphics(immediate) {
      const sum = computeWeightedSum();

      state.inputs.forEach((item, idx) => {
        const isActive = item.val > 0;
        const w = item.weight;
        const absW = Math.abs(w);

        const circle = document.getElementById('inputCircle_' + idx);
        const valText = document.getElementById('inputValText_' + idx);
        circle.setAttribute('fill', isActive ? '#FBBF24' : '#F1F5F9');
        circle.setAttribute('stroke', isActive ? '#1E293B' : '#94A3B8');
        valText.textContent = item.val;
        valText.setAttribute('fill', isActive ? '#0F172A' : '#94A3B8');

        const strokeWidth = 2 + absW * 5.5;
        // the weight line is always solid and colored by its sign — it does not change with the input
        let strokeColor = '#94A3B8';
        if (w > 0.05) strokeColor = '#0D9488';
        else if (w < -0.05) strokeColor = '#E11D48';

        const connLine = document.getElementById('connLine_' + idx);
        connLine.setAttribute('stroke', strokeColor);
        connLine.setAttribute('stroke-width', strokeWidth.toFixed(1));
        connLine.setAttribute('stroke-dasharray', 'none');
        connLine.setAttribute('opacity', '1');

        const badgeRect = document.getElementById('weightBadgeRect_' + idx);
        const badgeText = document.getElementById('weightBadgeText_' + idx);
        badgeText.textContent = `×(${fmtW2(w)})`;

        if (w > 0.05) {
          badgeRect.setAttribute('fill', isActive ? '#CCFBF1' : '#F0FDFA');
          badgeRect.setAttribute('stroke', isActive ? '#0F766E' : '#94A3B8');
          badgeText.setAttribute('fill', isActive ? '#115E59' : '#64748B');
        } else if (w < -0.05) {
          badgeRect.setAttribute('fill', isActive ? '#FFE4E6' : '#FFF1F2');
          badgeRect.setAttribute('stroke', isActive ? '#BE123C' : '#94A3B8');
          badgeText.setAttribute('fill', isActive ? '#9F1239' : '#64748B');
        } else {
          badgeRect.setAttribute('fill', '#F8FAFC');
          badgeRect.setAttribute('stroke', '#94A3B8');
          badgeText.setAttribute('fill', '#64748B');
        }
      });

      const sumSign = sum >= 0 ? '+' : '';
      const tankSumText = document.getElementById('tankSumText');
      tankSumText.textContent = fmtSum(sum);
      tankSumText.setAttribute('fill', sum > 0 ? '#0F766E' : (sum < 0 ? '#BE123C' : '#64748B'));

      const terms = state.inputs.map(it => `(${it.val} × ${fmtW2(it.weight)})`);
      document.getElementById('liveEquationText').textContent =
        `${terms.join(' + ')} = ${sumSign}${sum.toFixed(2)}`;

      const a = Math.tanh(sum);
      const outEmoji = document.getElementById('outputEmoji');

      // activation plot: move the current-score marker along the tanh curve
      const actX = 652 + Math.max(-3.6, Math.min(3.6, sum)) * 15;
      const actY = 235 - a * 30;
      const actScoreDot = document.getElementById('actScoreDot');
      const actOutDot = document.getElementById('actOutDot');
      const actDropLine = document.getElementById('actDropLine');
      actScoreDot.setAttribute('cx', actX);
      actDropLine.setAttribute('x1', actX);
      actDropLine.setAttribute('x2', actX);
      actOutDot.setAttribute('cx', actX);
      actOutDot.setAttribute('cy', actY);

      // output: a single continuous number tanh(sum) — shrink the font so the
      // longest value (+0.99 / −0.99) always fits inside the output card
      const outTxt = fmtTanh(a);
      outEmoji.textContent = outTxt;
      outEmoji.setAttribute('font-size', outTxt.length <= 2 ? 44 : 30);
      outEmoji.setAttribute('fill', a > 0 ? '#0F766E' : (a < 0 ? '#BE123C' : '#64748B'));
    }

    // =========================================================================
    // 9. SESSION 3 — TRAINING STEP BY STEP
    // =========================================================================
    function startTraining(samplesList) {
      T.samples = samplesList || labeledSamples();
      T.started = true;
      T.pass = 1;
      T.idx = 0;
      T.mistakesThisPass = 0;
      T.totalMistakes = 0;
      T.converged = false;
      T.current = null;
      learnedWeights = null;   // the machine forgot everything — test session shows "not trained"
      state.inputs.forEach(it => { it.weight = 0; });
      if (T === trainer) trainedWeights = weightsVector();
      else makeTrainedWeights = weightsVector();
      clearStages();
      renderTrainerStep();
      if (T.samples.length > 0 && !T.converged) processCurrentReview();
    }

    // Load the current sample into the review card and the diagram.
    function renderTrainerStep() {
      const textEl = document.getElementById('trainerSampleText');
      const chipsEl = document.getElementById('trainerXChips');
      const verdictEl = document.getElementById('trainerVerdict');

      clearStages();

      if (T.samples.length === 0) {
        textEl.innerHTML = 'No labelled reviews yet — the machine has nothing to learn from.';
        chipsEl.innerHTML = state.inputs.map(it =>
          `<span class="x-cell off">#${it.name} = <b>0</b></span>`
        ).join('');
        verdictEl.className = 'verdict-line back';
        verdictEl.innerHTML = 'Label the reviews in <b>Session 1</b> first — your labels become the machine\'s training data.';
        setNavButtons(false);
        return;
      }

      if (T.converged) {
        textEl.innerHTML = '';
        chipsEl.innerHTML = '';
        verdictEl.className = 'verdict-line ok';
        verdictEl.innerHTML = `🎉 <b>Great job — the machine is trained!</b> (0 mistakes in the final pass)`;
        setNavButtons(false);
        return;
      }

      const s = T.samples[T.idx];
      const vec = sampleVector(s.text);

      // drive the diagram from this training sample
      state.inputs.forEach((it, i) => { it.val = vec[i]; });
      updateDiagramGraphics(false);

      textEl.innerHTML = `“${markHits(s.text)}”`;
      chipsEl.innerHTML = state.inputs.map((it, i) =>
        `<span class="x-cell ${vec[i] > 0 ? 'on' : 'off'}">#${it.name} = <b>${vec[i]}</b></span>`
      ).join('');
      verdictEl.className = 'verdict-line';
      verdictEl.innerHTML = '';
      setNavButtons(true);
    }

    // How many training reviews the CURRENT weights already guess correctly
    function correctCountNow() {
      const w = weightsVector();
      return T.samples.filter(s => {
        const p = predictWith(w, s.text);
        return p.pred === effectiveY(s);
      }).length;
    }

    // Green message the moment every training review is guessed correctly
    function maybeShowAllCorrect() {
      const verdictEl = document.getElementById('trainerVerdict');
      if (T.converged || T.samples.length === 0) return;
      if (correctCountNow() === T.samples.length) {
        verdictEl.className = 'verdict-line ok';
        verdictEl.innerHTML = `🎉 <b>All ${T.samples.length} training reviews are now correct!</b>`;
      }
    }

    function hideOutputCheck() {
      const chk = document.getElementById('outputCheck');
      if (chk) chk.setAttribute('display', 'none');
      const labelEl = document.getElementById('labelValText');
      if (labelEl) { labelEl.textContent = '—'; labelEl.setAttribute('fill', '#94A3B8'); }
      const lossEl = document.getElementById('lossValText');
      if (lossEl) { lossEl.textContent = '—'; lossEl.setAttribute('fill', '#94A3B8'); }
      hideBpFlow();
    }

    // =========================================================================
    // 8.5 BP FLOW VISUALS — dotted lines & highlights on the perceptron
    // step 1: highlight OUTPUT · step 2: highlight LOSS (obtained from output
    // and label) · steps 3+4: dotted rail from the LOSS down to the weights,
    // and the changed weight badges glow.
    // =========================================================================
    function ensureBpFlow() {
      if (document.getElementById('bpFlowGroup')) return;
      const svg = document.getElementById('perceptronSvg');
      if (!svg) return;
      const NS = 'http://www.w3.org/2000/svg';
      const mkEl = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

      const defs = svg.querySelector('defs');
      const mk = mkEl('marker', { id: 'arrowDot', markerUnits: 'userSpaceOnUse', markerWidth: 10, markerHeight: 8, refX: 8, refY: 4, orient: 'auto' });
      mk.innerHTML = '<path d="M 0 0 L 8 4 L 0 8 Z" fill="#F59E0B"/>';
      defs.appendChild(mk);

      const g = mkEl('g', { id: 'bpFlowGroup' });
      // step 1 highlight: the output box
      g.appendChild(mkEl('rect', { id: 'hlOutput', x: 728, y: 165, width: 130, height: 140, rx: 20, fill: 'rgba(245,158,11,0.12)', stroke: '#F59E0B', 'stroke-width': 4, display: 'none' }));
      // step 2 highlight: the loss box, fed by dotted arrows from output & label
      g.appendChild(mkEl('rect', { id: 'hlLoss', x: 1008, y: 165, width: 76, height: 140, rx: 16, fill: 'rgba(245,158,11,0.12)', stroke: '#F59E0B', 'stroke-width': 4, display: 'none' }));
      g.appendChild(mkEl('path', { id: 'flowOutLoss', d: 'M 858 200 C 930 192, 960 215, 1004 228', fill: 'none', stroke: '#F59E0B', 'stroke-width': 2.5, 'stroke-dasharray': '6 5', 'marker-end': 'url(#arrowDot)', display: 'none' }));
      g.appendChild(mkEl('path', { id: 'flowLabelLoss', d: 'M 978 262 C 988 262, 994 250, 1004 242', fill: 'none', stroke: '#F59E0B', 'stroke-width': 2.5, 'stroke-dasharray': '6 5', 'marker-end': 'url(#arrowDot)', display: 'none' }));
      // steps 3+4: dotted rail from the loss box down and left, then verticals
      // climb up into the weight badges
      g.appendChild(mkEl('path', { id: 'flowRail', d: 'M 1046 305 L 1046 385 L 288 385', fill: 'none', stroke: '#F59E0B', 'stroke-width': 2.5, 'stroke-dasharray': '6 5', display: 'none' }));
      g.appendChild(mkEl('g', { id: 'flowVerticals', display: 'none' }));
      svg.appendChild(g);
    }

    function showBpFlow(ids) {
      ensureBpFlow();
      ids.forEach(id => { const el = document.getElementById(id); if (el) el.setAttribute('display', ''); });
    }

    function hideBpFlow() {
      ['hlOutput', 'hlLoss', 'flowOutLoss', 'flowLabelLoss', 'flowRail', 'flowVerticals'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('display', 'none');
      });
      state.inputs.forEach((_, i) => {
        const r = document.getElementById('weightBadgeRect_' + i);
        if (r) { r.setAttribute('stroke', '#1E293B'); r.setAttribute('stroke-width', '2'); }
      });
    }

    // dotted verticals from the rail up into each weight that gets a gradient
    function drawFlowVerticals(vec) {
      ensureBpFlow();
      const vg = document.getElementById('flowVerticals');
      if (!vg) return;
      vg.innerHTML = '';
      const NS = 'http://www.w3.org/2000/svg';
      vec.forEach((cnt, i) => {
        if (cnt <= 0) return;
        const p = getPointOnConnection(i, 0.5);
        const line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', p.x.toFixed(1));
        line.setAttribute('y1', '385');
        line.setAttribute('x2', p.x.toFixed(1));
        line.setAttribute('y2', p.y.toFixed(1));
        line.setAttribute('stroke', '#F59E0B');
        line.setAttribute('stroke-width', '2.5');
        line.setAttribute('stroke-dasharray', '6 5');
        line.setAttribute('marker-end', 'url(#arrowDot)');
        vg.appendChild(line);
      });
      vg.setAttribute('display', '');
    }

    // amber ring on every weight badge that just received an update
    function glowBadges(vec) {
      vec.forEach((cnt, i) => {
        if (cnt <= 0) return;
        const r = document.getElementById('weightBadgeRect_' + i);
        if (r) { r.setAttribute('stroke', '#F59E0B'); r.setAttribute('stroke-width', '2.5'); }
      });
    }

    function clearStages() {
      hideOutputCheck();
      ['stageCardForward', 'stageCardError', 'stageCardGradient', 'stageCardUpdate'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.className = 'stage-card';
      });
      ['stageOutForward', 'stageOutError', 'stageOutGradient', 'stageOutUpdate'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = '';
      });
    }

    function setStage(cardId, stateName, html) {
      const el = document.getElementById(cardId);
      if (el) el.className = 'stage-card' + (stateName ? ' ' + stateName : '');
      const out = document.getElementById('stageOut' + cardId.slice('stageCard'.length));
      if (out && html !== undefined) out.innerHTML = html;
    }

    function setNavButtons(enabled) {
      ['nextStepBtn', 'nextReviewBtn', 'makeNextReviewBtn'].forEach(id => {
        const b = document.getElementById(id);
        if (!b) return;
        b.disabled = !enabled;
        if (id === 'nextStepBtn') {
          if (!enabled || !T.current) b.textContent = 'Next step ▶';
          else b.textContent = T.step >= 4 ? 'Next review ▶' : 'Next step ▶';
        }
      });
    }

    // The top button in Sessions 3 & 4: run a FULL backpropagation process on
    // the next review — finish the current one (if needed), move on, and show
    // all four steps of the next review at once.
    function fastForwardReview() {
      if (!T.started || T.converged || T.samples.length === 0) return;
      while (T.current && T.step < 4) nextStep();   // finish the current review's BP
      advanceTrainer();
      if (!T.converged) {
        processCurrentReview();
        while (T.step < 4) nextStep();               // run the full BP on the next review
      }
      setNavButtons(!T.converged);
    }

    // The backpropagation button: reveal steps 1→2→3→4 one by one; once all
    // four are shown, the button becomes "Next review" and moves on.
    function nextStep() {
      if (!T.started || T.converged || T.samples.length === 0) return;
      const c = T.current;
      if (c && T.step < 4) {
        T.step++;
        revealStep(T.step);
        if (T.step === 4) {
          if (!c.correct) {
            T.mistakesThisPass++;
            T.totalMistakes++;
          }
          // always apply the gradients — a non-zero loss always moves the weights
          c.updates.forEach(u => {
            const it = state.inputs.find(i => i.name === u.name);
            if (it) it.weight = u.after;
          });
          trainedWeights = T === trainer ? weightsVector() : trainedWeights;
          makeTrainedWeights = T === makeTrainer ? weightsVector() : makeTrainedWeights;
          learnedWeights = weightsVector();       // the test session always uses the latest
          updateDiagramGraphics(false);           // the perceptron syncs to the new weights right away
          glowBadges(c.vec);                      // re-glow after the re-render
          maybeShowAllCorrect();                  // "all reviews guessed correctly!" as soon as it's true
        }
        setNavButtons(true);
        return;
      }
      advanceTrainer();                             // step 4 done → next review
      if (!T.converged) {
        processCurrentReview();
        setNavButtons(true);
      }
    }

    // Compute this review's whole backpropagation (values only — nothing is
    // shown or applied yet; the button reveals the four steps one by one).
    function processCurrentReview() {
      if (!T.started || T.converged || T.samples.length === 0) return;
      const s = T.samples[T.idx];
      const vec = sampleVector(s.text);
      const score = dotVec(vec);
      const pred = score > 0 ? 1 : (score < 0 ? -1 : 0);
      const y = effectiveY(s);
      const a = Math.tanh(score);
      const correct = pred === y;
      const loss = Math.abs(y - a);   // how far the tanh output is from the label (0..2)
      // gradient of the loss w.r.t. each weight — computed ALWAYS; whenever the
      // loss is non-zero, the gradient of a present word is non-zero too
      const grads = vec.map(x => -Math.sign(y - a) * (1 - a * a) * x);
      const updates = state.inputs.map((it, k) => ({
        name: it.name,
        before: it.weight,
        after: vec[k] > 0 ? clampW(it.weight - LEARNING_RATE * grads[k]) : it.weight   // w ← w − 0.1 × g
      }));
      T.current = { vec, y, score, a, pred, correct, loss, grads, updates };
      T.step = 0;
    }

    // Show step k's calculated values (k = 1..4).
    function revealStep(k) {
      const c = T.current;
      if (!c) return;

      if (k === 1) {
        setStage('stageCardForward', 'done',
          `score = ${fmtSum(c.score)} → output ${fmtTanh(c.a)}`);
        showBpFlow(['hlOutput']);                    // highlight the output box
      }

      if (k === 2) {
        setStage('stageCardError', 'done', c.correct
          ? `<span class="good">✓ correct</span> · loss = ${fmtDec(c.loss, 2)}`
          : `<span class="bad">✗ incorrect — the label was ${c.y > 0 ? '+1' : '−1'}</span> · loss = ${fmtDec(c.loss, 2)}`);
        // the ✓/✗ appears on the perceptron's output card
        const chk = document.getElementById('outputCheck');
        if (chk) {
          chk.textContent = c.correct ? '✓' : '✗';
          chk.setAttribute('fill', c.correct ? '#2563EB' : '#D97706');
          chk.setAttribute('display', '');
        }
        // the label and loss columns fill in on the perceptron
        const labelEl = document.getElementById('labelValText');
        if (labelEl) {
          labelEl.textContent = c.y > 0 ? '+1' : '−1';
          labelEl.setAttribute('fill', c.y > 0 ? '#0F766E' : '#BE123C');
        }
        const lossEl = document.getElementById('lossValText');
        if (lossEl) {
          lossEl.textContent = c.loss.toFixed(2);
          lossEl.setAttribute('fill', '#B45309');
        }
        // highlight the loss box — obtained from the output and the label
        showBpFlow(['hlLoss']);
      }

      if (k === 3) {
        setStage('stageCardGradient', 'done',
          c.grads.map((g, i) => `g${subLabel(i)} = ${fmtDec(g, 2)}`).join(' · '));
        // the loss comes from the output and the label (shown only at step 3)
        showBpFlow(['flowOutLoss', 'flowLabelLoss']);
        // dotted rail from the loss down to the weights that get a gradient
        showBpFlow(['flowRail']);
        drawFlowVerticals(c.vec);
      }

      if (k === 4) {
        setStage('stageCardUpdate', 'done',
          c.updates.map((u, i) => `w${subLabel(i)}: ${(u.before > 0 ? '+' : '') + u.before.toFixed(2)} → ${(u.after > 0 ? '+' : '') + u.after.toFixed(2)}`).join(' · '));
        // the output/label → loss lines only belong to step 3 — hide them now
        ['flowOutLoss', 'flowLabelLoss'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.setAttribute('display', 'none');
        });
        // glow the weight badges that were just changed (subtracted by 0.1 × g)
        glowBadges(c.vec);
      }
    }

    // Re-show however many steps were already revealed (used when switching back)
    function revealUpToStep() {
      if (!T.current) { clearStages(); return; }
      for (let k = 1; k <= T.step; k++) revealStep(k);
    }

    function advanceTrainer() {
      T.idx++;
      T.current = null;
      if (T.idx >= T.samples.length) {
        if (T.mistakesThisPass === 0) {
          T.converged = true;
          learnedWeights = weightsVector();
          renderTrainerStep();
          return;
        }
        T.pass++;
        T.idx = 0;
        T.mistakesThisPass = 0;
      }
      renderTrainerStep();
    }

    // =========================================================================
    // 9.5 SESSION 4 — MAKE (add a keyword, retrain a bigger perceptron)
    // =========================================================================
    function renderMakeKeywordChips() {
      document.getElementById('makeKeywordChips').innerHTML = state.inputs.map(it =>
        `<span class="kw-chip">${it.name}</span>`).join('');
    }

    function renderMakeReview() {
      const vec = sampleVector(MAKE_SAMPLE.text);
      state.inputs.forEach((it, i) => { it.val = vec[i]; });
      document.getElementById('trainerSampleText').innerHTML = `“${markHits(MAKE_SAMPLE.text)}”`;
      document.getElementById('trainerXChips').innerHTML = state.inputs.map((it, i) =>
        `<span class="x-cell ${vec[i] > 0 ? 'on' : 'off'}">#${it.name} = <b>${vec[i]}</b></span>`
      ).join('');
      updateDiagramGraphics(false);
    }

    function renderMakeSession() {
      renderMakeKeywordChips();
      if (makeTrainer.started) {
        makeTrainer.samples = [MAKE_SAMPLE, ...labeledSamples()];
        if (makeTrainer.idx >= makeTrainer.samples.length) makeTrainer.idx = 0;
        clearStages();
        renderTrainerStep();
        if (!makeTrainer.converged) {
          revealUpToStep();
          setNavButtons(true);
        }
      } else {
        clearStages();
        renderMakeReview();
        const verdictEl = document.getElementById('trainerVerdict');
        verdictEl.className = 'verdict-line back';
        verdictEl.innerHTML = 'Add a keyword to give the machine a better representation — then it trains on this review and all the others.';
        setNavButtons(false);
      }
    }

    function addMakeKeyword() {
      const input = document.getElementById('makeKeywordInput');
      const name = (input.value || '').trim().toLowerCase();
      if (!name || !/^[a-z]+$/.test(name)) return;            // one simple word only
      if (!makeInputs) {
        // the Make perceptron starts as a copy of the trained train perceptron
        makeInputs = baseInputs.map(it => ({ id: it.id, name: it.name, val: it.val, weight: it.weight }));
      }
      if (makeInputs.some(it => it.name === name)) return; // already a keyword
      makeInputs.push({ id: makeInputs.length + 1, name, val: 0, weight: 0 });
      state.inputs = makeInputs;
      builtInputCount = state.inputs.length;
      input.value = '';
      buildStaticSvgNodes();   // the perceptron grows one more input
      initParticles();
      updateBpTitles();
      renderMakeKeywordChips();
      // retrain from zero on the new review AND all the labelled reviews
      startTraining([MAKE_SAMPLE, ...labeledSamples()]);
      setNavButtons(true);
    }

    // =========================================================================
    // 10. SESSION 5 — TEST ON UNSEEN REVIEWS (two perceptrons side by side)
    // =========================================================================
    let selectedTest = 0;

    function selectTest(i) {
      selectedTest = i;
      renderTests();
    }

    function renderTests() {
      // selector chips for the 4 unseen reviews
      document.getElementById('testSelector').innerHTML = TESTS.map((t, i) =>
        `<button class="test-chip ${i === selectedTest ? 'active' : ''}" onclick="selectTest(${i})">#${i + 1}</button>`
      ).join('');

      const t = TESTS[selectedTest];
      const xs = sampleVector(t.text);

      document.getElementById('testSampleText').innerHTML = `“${markHits(t.text)}”`;
      document.getElementById('testSampleChips').innerHTML = state.inputs.map((it, i) =>
        `<span class="x-cell ${xs[i] > 0 ? 'on' : 'off'}">#${it.name} = <b>${xs[i]}</b></span>`
      ).join('');

      // drive the same shared perceptron as train & make with this review
      const wLearn = learnedWeights || state.inputs.map(() => 0);
      state.inputs.forEach((it, i) => { it.val = xs[i]; });
      applyWeights(wLearn);
      updateDiagramGraphics(false);
      const p = predictWith(wLearn, t.text);
      const loss = Math.abs(t.y - Math.tanh(p.score));
      const ok = p.pred === t.y;

      // label + loss columns
      const labelEl = document.getElementById('labelValText');
      if (labelEl) {
        labelEl.textContent = t.y > 0 ? '+1' : '−1';
        labelEl.setAttribute('fill', t.y > 0 ? '#0F766E' : '#BE123C');
      }
      const lossEl = document.getElementById('lossValText');
      if (lossEl) {
        lossEl.textContent = loss.toFixed(2);
        lossEl.setAttribute('fill', '#B45309');
      }
      // ✓/✗ on the output card
      const chk = document.getElementById('outputCheck');
      if (chk) {
        chk.textContent = ok ? '✓' : '✗';
        chk.setAttribute('fill', ok ? '#2563EB' : '#D97706');
        chk.setAttribute('display', '');
      }

      // summary across all test reviews
      let lOK = 0;
      TESTS.forEach(tt => {
        if (predictWith(wLearn, tt.text).pred === tt.y) lOK++;
      });
      document.getElementById('testSummary').innerHTML =
        `<span class="score-card">🤖 Learned: <b>${lOK} / ${TESTS.length}</b> correct</span>`;
    }

    // =========================================================================
    // 11. ANIMATION LOOP
    // =========================================================================
    function animationLoop() {
      state.particles.forEach(p => {
        const inp = state.inputs[p.connIdx];
        const isFlowing = inp.val > 0 && Math.abs(inp.weight) > 0.05;
        if (!isFlowing) {
          p.el.setAttribute('opacity', '0');
          return;
        }
        const speed = 0.006 + Math.abs(inp.weight) * 0.005;
        p.progress += speed;
        if (p.progress > 1) p.progress -= 1;
        const pos = getPointOnConnection(p.connIdx, p.progress);
        p.el.setAttribute('cx', pos.x.toFixed(1));
        p.el.setAttribute('cy', pos.y.toFixed(1));
        p.el.setAttribute('r', (3.5 + Math.abs(inp.weight) * 1.6).toFixed(1));
        p.el.setAttribute('fill', inp.weight > 0 ? '#2DD4BF' : '#FB7185');
        p.el.setAttribute('opacity', '0.92');
      });

      requestAnimationFrame(animationLoop);
    }

    window.addEventListener('DOMContentLoaded', initUI);
  

    // =========================================================================
    // 12. MULTI-PAGE STATE PERSISTENCE (localStorage)
    // =========================================================================
    const STORAGE_KEY = 'perceptron-lab-state-v1';
    let skipSave = false;
    function saveAll() {
      if (skipSave) return;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          samples: SAMPLES.map(s => ({ id: s.id, text: s.text, y: s.y, truth: s.truth, added: s.added })),
          nextSampleId,
          wordScores: wordScores.slice(),
          baseWeights: baseInputs.map(it => it.weight),
          makeInputs: makeInputs ? makeInputs.map(it => ({ name: it.name, weight: it.weight })) : null,
          learnedWeights,
          trainedWeights,
          makeTrainedWeights,
          trainers: { train: JSON.parse(JSON.stringify(trainer)), make: JSON.parse(JSON.stringify(makeTrainer)) },
          selectedTest: (typeof selectedTest !== 'undefined') ? selectedTest : 0
        }));
      } catch (e) { /* storage unavailable */ }
    }
    function restoreAll() {
      try {
        const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!s) return;
        if (Array.isArray(s.samples) && s.samples.length) {
          SAMPLES.length = 0;
          s.samples.forEach(x => SAMPLES.push(x));
        }
        if (typeof s.nextSampleId === 'number') nextSampleId = s.nextSampleId;
        if (Array.isArray(s.wordScores)) s.wordScores.forEach((v, i) => { wordScores[i] = v; });
        if (Array.isArray(s.baseWeights)) baseInputs.forEach((it, i) => { it.weight = s.baseWeights[i]; });
        if (Array.isArray(s.makeInputs)) {
          makeInputs = s.makeInputs.map((m, i) => ({ id: 6 + i, name: m.name, val: 0, weight: m.weight }));
        } else {
          makeInputs = null;
        }
        if (s.learnedWeights !== undefined) learnedWeights = s.learnedWeights;
        if (s.trainedWeights !== undefined) trainedWeights = s.trainedWeights;
        if (s.makeTrainedWeights !== undefined) makeTrainedWeights = s.makeTrainedWeights;
        if (s.trainers) {
          if (s.trainers.train) Object.assign(trainer, s.trainers.train);
          if (s.trainers.make) Object.assign(makeTrainer, s.trainers.make);
        }
        if (typeof s.selectedTest === 'number') selectedTest = s.selectedTest;
      } catch (e) { /* corrupt storage — start fresh */ }
    }
    window.addEventListener('beforeunload', saveAll);
