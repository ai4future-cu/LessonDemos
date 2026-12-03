(function(root){
  'use strict';
  const P=root.PuzzleEngine,D=root.CourseDefinitions;
  const names={objective:'Objective',input:'Input',model:'AI model',output:'Output',context:'Environment and context'};
  let S=P.create(),ui,audio=null,listening=false,audioEpoch=0;
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const figure=(content,extra='')=>'<svg class="piece-figure '+extra+'" viewBox="0 0 220 80" aria-hidden="true">'+content+'</svg>';
  function waveform(){const levels=P.getCard('announcement').waveform;return '<svg class="announcement-wave" viewBox="0 0 184 42" aria-hidden="true">'+levels.map((h,i)=>'<rect x="'+(i*5+2)+'" y="'+((42-h)/2)+'" width="3" height="'+h+'" rx="1.5"/>').join('')+'</svg>';}
  const bicycle = '<g fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M23 54c-2-21 34-23 35-1 2 23-36 25-35 1Zm83-1c0-21 34-21 35 1 1 23-35 24-35-1Z"/><path d="m42 54 23-31 20 31H42l14-25 62 25-14-42m-47 12 13-1m29-10 12-2"/></g>';
  function doodle(kind = 'input') {
    if (kind === 'output') return '<span class="caption-picture">Bicycle!</span>';
    if (kind === 'goal') return figure('<circle cx="46" cy="38" r="26" fill="#eee5fa"/><circle cx="46" cy="38" r="16" fill="none" stroke="#ac8ccc" stroke-width="2"/><path d="m46 38 24-24" stroke="#9574b1" stroke-width="3"/>'+ '<g transform="translate(77 3) scale(.8)" color="#8b77a1">'+bicycle+'</g>');
    if (kind === 'model') return figure('<rect x="7" y="5" width="206" height="70" rx="7" fill="#f5f1fa" stroke="#c7b6d8"/><g transform="translate(10 13) scale(.55)" color="#a496b3">'+bicycle+'</g><g transform="translate(115 21)" fill="none" stroke="#aa9abb" stroke-width="2"><path d="m0 15 7-14 11 8 13-7 6 16v20H0Z"/><path d="M65 3c-26 0-26 36 0 36s26-36 0-36Zm0 7v13l9 5"/></g>');
    if (kind === 'game') return figure('<circle cx="29" cy="29" r="12" fill="#d9b99c"/><path d="M10 76V56c0-22 38-22 38 0v20" fill="#b6a5ca"/><rect x="62" y="7" width="148" height="66" rx="7" fill="#f3ebfb" stroke="#b39cc8"/><g transform="translate(66 26) scale(.56)" color="#8c7d6d">'+bicycle+'</g><rect x="126" y="15" width="76" height="25" rx="7" fill="white"/><text x="164" y="32" text-anchor="middle" font-size="14" font-family="system-ui, PingFang HK, Noto Sans CJK TC, Microsoft JhengHei, sans-serif" fill="#77618e">Bicycle!</text>');
    return figure('<rect x="12" y="3" width="196" height="74" rx="6" fill="#fffdf8" stroke="#d8cfbb"/><g transform="translate(33 3)" color="#88796b">'+bicycle+'</g><path d="m184 21 6-8 4 3-6 8-6 3Z" fill="#d0ae57"/>');
  }
  function art(card){
    if(card.art.startsWith('doodle-')) return doodle(card.art.slice(7));
    if(card.art==='sign-photo')return figure('<rect x="22" y="7" width="176" height="68" rx="5" fill="#e7e4de" stroke="#c7c1bc" stroke-width="2"/><path d="M22 43h176M67 7v36m86 0v32" stroke="#d5d0ca"/><rect x="48" y="22" width="124" height="38" rx="3" fill="#5a8d7e"/><text x="110" y="49" text-anchor="middle" fill="white" font-size="26" font-family="system-ui, PingFang HK, Noto Sans CJK TC, Microsoft JhengHei, sans-serif" font-weight="650" lang="zh-Hant-HK">出口</text><path d="M27 13h10m-10 0v10m166 45h-10m10 0V58" stroke="white" stroke-width="3"/>');
    if(card.art==='translation')return '<span class="caption-picture exit-picture">EXIT</span>';
    if(card.art==='translator')return figure('<rect x="8" y="19" width="85" height="43" rx="5" fill="#e4e5dc" stroke="#c5c2b7"/><rect x="16" y="28" width="69" height="25" rx="2" fill="#608e80"/><text x="50" y="46" text-anchor="middle" fill="white" font-size="17" font-family="system-ui, PingFang HK, Noto Sans CJK TC, Microsoft JhengHei, sans-serif" font-weight="600" lang="zh-Hant-HK">出口</text><path d="M104 40h29m-8-7 8 7-8 7" fill="none" stroke="#a593b8" stroke-width="2.5" stroke-linecap="round"/><rect x="147" y="21" width="64" height="38" rx="7" fill="white" stroke="#c9b9db" stroke-width="2"/><text x="179" y="47" text-anchor="middle" fill="#806595" font-size="22" font-family="system-ui, PingFang HK, Noto Sans CJK TC, Microsoft JhengHei, sans-serif" font-weight="600">EXIT</text>');
    if(card.art==='pet-photos'||card.art==='pet-labels')return '<span class="pet-photo-pair">'+['cat','dog'].map(kind=>'<span class="pet-photo-tile">'+ui.petArt(kind)+(card.art==='pet-labels'?'<strong>'+({cat:'Cat',dog:'Dog'}[kind])+'</strong>':'')+'</span>').join('')+'</span>';
    if(card.art==='classifier')return '<span class="classifier-picture"><span class="classifier-photos">'+ui.petArt('cat')+ui.petArt('dog')+'</span><span class="picture-arrow">→</span><span class="animal-labels"><span>Cat</span><span>Dog</span></span></span>';
    if(card.art==='station')return figure('<rect x="82" y="5" width="128" height="57" rx="4" fill="#eeece6"/><rect x="104" y="11" width="90" height="22" rx="2" fill="#6f9b8a"/><text x="149" y="27" text-anchor="middle" fill="white" font-size="16" font-family="system-ui, PingFang HK, Noto Sans CJK TC, Microsoft JhengHei, sans-serif" font-weight="650" lang="zh-Hant-HK">出口</text><path d="M82 61h128" stroke="#c2bbb0" stroke-width="3"/><circle cx="40" cy="29" r="13" fill="#d5b69b"/><path d="M21 68V54c0-21 38-21 38 0v14" fill="#90b8b1"/><path d="m54 49 26-10" stroke="#d5b69b" stroke-width="7" stroke-linecap="round"/><rect x="76" y="30" width="35" height="40" rx="5" fill="white" stroke="#9383a7" stroke-width="2"/><text x="94" y="55" text-anchor="middle" fill="#7f6599" font-size="14" font-family="system-ui, PingFang HK, Noto Sans CJK TC, Microsoft JhengHei, sans-serif">EXIT</text>');
    if(card.art==='album')return '<span class="shelter-album-picture"><span class="album-staff"><i></i><i></i></span><span class="album-monitor"><span>'+ui.petArt('cat')+ui.petArt('dog')+'</span></span><span class="album-desk"></span></span>';
    if(card.art==='sign-goal'||card.art==='pet-goal')return '<span class="purpose-picture"><span class="small-target">◎</span>'+(card.art==='sign-goal'?'<span class="goal-sign"><span lang="zh-Hant-HK">出口</span><br><b>EXIT</b></span>':'<span class="goal-pets">'+ui.petArt('cat')+ui.petArt('dog')+'</span>')+'</span>';
    if(card.art==='audio')return '<span class="wave-picture">'+waveform()+'</span>';
    if(card.art==='text')return '<span class="caption-picture">The trip is on Friday.</span>';
    if(card.art==='target')return figure('<circle cx="79" cy="38" r="27" fill="#eee5fa" stroke="#ac8ccc" stroke-width="2"/><circle cx="79" cy="38" r="17" fill="none" stroke="#ac8ccc" stroke-width="2"/><circle cx="79" cy="38" r="6" fill="#9778b6"/><path d="m79 38 31-28m-14 0h14v14" stroke="#77618f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="145" cy="30" r="10" fill="#cdbbdf"/><circle cx="175" cy="30" r="10" fill="#b5d0c6"/><path d="M129 59v-9c0-14 32-14 32 0v9m-2 0v-9c0-14 32-14 32 0v9" fill="#a89bc1"/><rect x="139" y="47" width="41" height="18" rx="3" fill="white" stroke="#b8abc9"/><path d="M145 53h28m-28 6h20" stroke="#b8abc9" stroke-width="2"/>');
    if(card.art==='recogniser')return figure('<rect x="10" y="15" width="201" height="53" rx="10" fill="#f1eafa" stroke="#bba7d0" stroke-width="2"/><path d="M29 34v15m8-23v31m8-19v7m8-17v25m8-31v36m8-21v10" stroke="#8f74b2" stroke-width="3" stroke-linecap="round"/><path d="M89 41h32m-9-8 9 8-9 8" stroke="#b0a1c2" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="140" y="25" width="54" height="33" rx="5" fill="#fff" stroke="#c7bbd7"/><text x="167" y="48" text-anchor="middle" fill="#81629e" font-size="22" font-family="system-ui, PingFang HK, Noto Sans CJK TC, Microsoft JhengHei, sans-serif" font-weight="600">Aa</text>');
    return figure('<path d="M109 2v7" stroke="#a79ab7" stroke-width="2"/><rect x="100" y="7" width="21" height="6" rx="2" fill="#a79ab7"/><rect x="51" y="19" width="120" height="34" rx="2" fill="#fff" stroke="#a99bb8" stroke-width="2"/><path d="M73 31h76m-65 10h54" stroke="#b2a2ca" stroke-width="3" stroke-linecap="round"/><path d="M49 18h124" stroke="#8e7ca6" stroke-width="4"/><path d="M25 73h45m17 0h45m17 0h45" stroke="#b9a78e" stroke-width="7" stroke-linecap="round"/><circle cx="48" cy="59" r="7" fill="#d4bddb"/><circle cx="109" cy="59" r="7" fill="#c7d8cc"/><circle cx="172" cy="59" r="7" fill="#e0c8aa"/><path d="M36 70c1-11 23-11 24 0m37 0c1-11 23-11 24 0m39 0c1-11 23-11 24 0" stroke="#a99ec2" stroke-width="5" fill="none" stroke-linecap="round"/>');
  }
  function audioButton(){return '<button id="puzzle-listen" class="piece-listen" data-puzzle-action="listen" aria-pressed="'+listening+'">'+(listening?'Stop':'Listen')+'</button>';}
  const artHasCaption = card => ['text', 'translation', 'doodle-output'].includes(card.art);
  function cardFace(card){return '<span class="piece-art">'+art(card)+'</span>'+(artHasCaption(card)?'':'<span class="piece-caption">'+card.caption+'</span>')+(card.capability?'<span class="piece-capability">'+card.capability+'</span>':'');}

  const exportFont = 'system-ui, -apple-system, BlinkMacSystemFont, "PingFang HK", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';
  const pieceLabel = card => card.accessible || card.caption;
  const requestMarkup = problem => problem.id === 'sign' ? problem.request.replace('出口', '<span lang="zh-Hant-HK">出口</span>') : problem.request;
  let saved = {};
  let storage = null;
  let sessionOnly = new Set();
  let celebratePending = false;
  let exportBusy = false;
  let exportMessage = '';
  const questions = {
    objective: 'What should the system do?',
    input: 'What should the system receive?',
    model: 'Which model can do this task?',
    output: 'What does the system produce?',
    context: 'Where and how will people use it?'
  };

  function avatar(problem, happy = false) {
    const face = (x, y, skin, hair, shirt, style) => {
      const backHair = style === 'ponytail'
        ? `<ellipse cx="${x-18}" cy="${y+12}" rx="7" ry="14" fill="${hair}"/>`
        : style === 'bun'
          ? `<circle cx="${x+10}" cy="${y-25}" r="8" fill="${hair}"/>`
          : style === 'bob'
            ? `<path d="M${x-21} ${y}v23q21 7 42 0V${y}q0-29-21-29t-21 29" fill="${hair}"/>`
            : '';
      const eyes = happy
        ? `<path d="M${x-10} ${y}q3-2 6 0m7 0q3-2 6 0" fill="none" stroke="#6f5148" stroke-width="1.7" stroke-linecap="round"/>`
        : `<circle cx="${x-7}" cy="${y}" r="1.6" fill="#6f5148"/><circle cx="${x+7}" cy="${y}" r="1.6" fill="#6f5148"/>`;
      const mouth = `<path class="avatar-mouth" d="M${x-(happy ? 6 : 5)} ${y+8}q${happy ? '6 5 12' : '5 2 10'} 0" fill="none" stroke="#a67363" stroke-width="1.5" stroke-linecap="round"/>`;
      const frontHair = style === 'curls'
        ? `<path d="M${x-18} ${y-2}q-8-6-2-14-4-9 5-12 5-8 13-5 9-4 14 4 9 2 8 12 5 8-2 15l-4-12-8 1-7-5-9 5Z" fill="${hair}"/>`
        : style === 'bob'
          ? `<path d="M${x-20} ${y-4}q-1-28 20-28t20 28l-7-12-12 3-11-6-5 16Z" fill="${hair}"/>`
          : `<path d="M${x-18} ${y-3}q-4-30 23-26 18 5 12 26l-7-13-12 4-7-6-9 15Z" fill="${hair}"/>`;
      const clip = style === 'ponytail' ? `<path d="m${x+11} ${y-11} 6 2" stroke="#c7b0dc" stroke-width="3" stroke-linecap="round"/>` : '';
      const glasses = style === 'bob' ? `<g fill="none" stroke="#756277" stroke-width="1.4"><circle cx="${x-7}" cy="${y}" r="6"/><circle cx="${x+7}" cy="${y}" r="6"/><path d="M${x-1} ${y}h2"/></g>` : '';
      return `${backHair}<path d="M${x-26} 79V64q0-30 52 0v15" fill="${shirt}"/><ellipse cx="${x}" cy="${y-1}" rx="19" ry="23" fill="${skin}"/>${frontHair}${clip}${eyes}${mouth}${glasses}`;
    };
    const team = problem.id === 'pets';
    const people = team
      ? face(76, 37, '#d9b99c', '#8e7466', '#b8a9c8', 'bun') + face(143, 37, '#b99176', '#5f5553', '#a4a8c4', 'short')
      : problem.id === 'announcement'
        ? face(110, 37, '#d9b99c', '#8c776d', '#b0a1c9', 'ponytail')
        : problem.id === 'sign'
          ? face(110, 37, '#cda68b', '#6f625d', '#a99cc3', 'curls')
          : face(110, 37, '#d9b99c', '#63594d', '#c4afd0', 'bob');
    return figure(`<ellipse cx="110" cy="43" rx="${team ? 66 : 40}" ry="40" fill="${happy ? '#e6dcf4' : '#eee6f8'}"/>${people}`)
      .replace('viewBox="0 0 220 80"', `viewBox="${team ? '38 0 144 82' : '65 0 90 82'}"`)
      .replace('<svg ', `<svg data-avatar="${problem.id}" data-avatar-state="${happy ? 'complete' : 'ready'}" `);
  }

  function completionMedal() {
    return `<span class="request-done"><svg class="completion-medal" aria-hidden="true" focusable="false" viewBox="0 0 32 40">
      <path d="M8 22 4 37l7-3 5 6 3-18Z" fill="#6f4fe0" stroke="#4d32b6" stroke-width="1.2"/>
      <path d="m17 22 1 18 5-6 7 3-5-15Z" fill="#9674df" stroke="#4d32b6" stroke-width="1.2"/>
      <circle cx="16" cy="14" r="12" fill="#ffca3a" stroke="#b57e16" stroke-width="1.5"/>
      <circle cx="16" cy="14" r="8.7" fill="#ffe29a" stroke="#e4ac32" stroke-width="1.2"/>
      <path d="m16 7 2.1 4.3 4.8.7-3.5 3.4.8 4.8L16 18l-4.2 2.2.8-4.8L9.1 12l4.8-.7Z" fill="#bd861d"/>
    </svg><span>Completed</span></span>`;
  }

  function requestBoard() {
    return `<div class="wrap puzzle-wrap request-board" data-puzzle-lab>
      <header class="request-page-heading"><h1>Solving Everyday <span>Problems</span></h1></header>
      <section class="request-noticeboard" aria-labelledby="request-board-title"><header class="puzzle-heading"><h2 id="request-board-title">Request board</h2><p>Pick a request and choose the parts your AI system needs.</p></header>
      <div class="request-cards">${P.problems.map(problem => {
        const completed = Boolean(saved[problem.id]);
        return `<button id="puzzle-request-${problem.id}" class="request-card ${completed ? 'request-completed' : ''}"
          data-puzzle-action="${completed ? 'view' : 'problem'}" data-value="${problem.id}">
          <span class="request-card-heading"><strong>${problem.title}</strong></span>
          <span class="request-illustration" aria-hidden="true">${art(P.getCard(problem.expected.input))}</span>
          <span class="request-conversation"><span class="request-speaker ${problem.id === 'pets' ? 'request-speaker-team' : ''}"><span class="author-avatar ${problem.id === 'pets' ? 'author-avatar-team' : ''}">${avatar(problem, completed)}</span><strong>${problem.person}</strong></span>
            <span class="request-quote">${requestMarkup(problem)}</span></span>
          <span class="request-footer"><span class="request-open">${completed ? 'View system' : 'Accept mission'}</span>${completed ? completionMedal() : ''}</span>
        </button>`;
      }).join('')}</div></section>
    </div>`;
  }

  function progress() {
    const firstEmpty = P.slots.findIndex(slot => !S.placements[slot]);
    return `<ol class="make-progress" aria-label="Five components">${P.slots.map((slot, index) => {
      const isCurrent = S.step === index;
      const completed = Boolean(S.placements[slot]);
      const status = isCurrent ? 'Current step' : completed ? 'Completed' : 'Not started';
      return `<li class="${isCurrent ? 'current' : completed ? 'completed' : 'not-started'}"><button id="puzzle-progress-${index}" data-puzzle-action="step" data-value="${index}"
        ${index > firstEmpty && firstEmpty >= 0 ? 'disabled' : ''}
        ${isCurrent ? 'aria-current="step"' : ''}
        aria-label="${index + 1}. ${names[slot]} — ${status}" title="${index + 1}. ${names[slot]}">
        <span class="progress-number" aria-hidden="true">${completed && !isCurrent ? '✓' : index + 1}</span>
        <span class="progress-label" aria-hidden="true">${names[slot]}</span>
      </button></li>`;
    }).join('')}</ol>`;
  }

  function definition(slot) {
    if (slot === 'context') return `<div class="make-definition context-definitions">
      <strong>Definitions:</strong>
      <p><strong>Environment:</strong> ${D.environment.text}</p>
      <p><strong>Context:</strong> ${D.context.text}</p></div>`;
    const sentence = slot === 'objective'
      ? 'An objective is ' + D.objective.text.charAt(0).toLowerCase() + D.objective.text.slice(1)
      : D[slot].text;
    return `<p class="make-definition"><strong>Definition:</strong> ${sentence}</p>`;
  }

  function activeArea() {
    const slot = P.current(S);
    const card = P.getCard(S.placements[slot]);
    return `<section class="make-active" aria-labelledby="puzzle-question">
      <div class="step-heading"><h2 id="puzzle-question" class="current-question" tabindex="-1"><span class="current-step-number">${S.step + 1}.</span> <span>Choose the ${slot === 'model' ? 'AI model' : names[slot].toLowerCase()}: ${questions[slot]}</span></h2>${definition(slot)}</div>
      <div class="active-drop ${card ? 'piece-landed' : ''} ${S.feedback ? 'try-again' : ''}" data-active-drop>
        ${card ? `<div class="placed-card">
          <button id="puzzle-active-slot" class="active-drop-button placed-card-content" data-puzzle-action="drop"
            aria-label="${esc(pieceLabel(card))}">${cardFace(card)}</button>
          <span class="landed-check" aria-label="Placed">✓</span>
          <div class="placed-card-actions">${card.art === 'audio' ? audioButton() : ''}<button class="text-link return-active" data-puzzle-action="return">Return card</button></div>
        </div>` : `<button id="puzzle-active-slot" class="active-drop-button" data-puzzle-action="drop"
          aria-label="Place a card for ${names[slot]}"><span class="drop-plus" aria-hidden="true">+</span><span class="drop-instruction">Drag a card here or tap one.</span></button>`}
      </div>
      <div class="step-controls"><button id="puzzle-back" class="text-link" data-puzzle-action="back" ${S.step === 0 ? 'disabled' : ''}>Back</button>
        <p class="step-feedback" role="status">${S.feedback || (card ? 'Placed.' : '')}</p>
        ${S.step < 4 ? `<button id="puzzle-next" class="btn primary" data-puzzle-action="next" ${card ? '' : 'disabled'}>Next</button>` : ''}
      </div>
    </section>`;
  }

  function tray() {
    return `<section class="make-tray" aria-label="Mixed cards for this request"><h2>Cards</h2>
      <div class="make-card-pool">${P.pool(S).map(id => {
        const card = P.getCard(id);
        return `<article class="puzzle-piece ${S.selected === id ? 'card-selected' : ''} ${card.art === 'audio' && listening ? 'audio-playing' : ''}">
          <button id="puzzle-card-${id}" class="piece-pick" data-puzzle-action="card" data-value="${id}"
            draggable="true" data-drag-piece="${id}" aria-label="Place ${esc(pieceLabel(card))}">${cardFace(card)}</button>
          ${card.art === 'audio' ? audioButton() : ''}
        </article>`;
      }).join('')}</div></section>`;
  }

  function assembled() {
    return `<section class="completed-system" aria-label="Completed five-part system">${P.slots.map(slot => {
      const card = P.getCard(S.placements[slot]);
      return `<div><h3>${names[slot]}</h3><span class="assembled-art">${art(card)}</span>${artHasCaption(card) ? '' : `<p>${card.caption}</p>`}</div>`;
    }).join('')}</section>`;
  }

  function completion() {
    const problem = P.getProblem(S.problemId);
    const context = P.getCard(S.placements.context);
    const output = P.getCard(S.placements.output);
    return `<div class="make-finish"><div id="make-confetti" aria-hidden="true"></div>
      <h1 id="puzzle-complete-heading" tabindex="-1">${problem.completedTitle}</h1>
      <div class="completed-example"><span class="completed-speaker"><span class="completed-person">${avatar(problem, true)}<strong>${problem.person}</strong></span>${problem.id === 'sign' ? '<span class="person-reply"><span lang="yue-Hant-HK">唔該！</span><span lang="en">Thanks!</span></span>' : ''}</span>
        <div class="completed-result"><span class="result-scene">${art(context)}</span><span class="result-answer">${art(output)}</span></div>
      </div>
      ${assembled()}
      <div class="completion-actions"><button id="puzzle-save-image" class="btn primary" data-puzzle-action="save-image" ${exportBusy ? 'disabled' : ''}>${exportBusy ? 'Preparing image…' : 'Save system card'}</button>
        <button class="text-link" data-puzzle-action="replay">Replay request</button></div>
      <p class="saved-note" role="status">${exportMessage || (sessionOnly.has(problem.id) ? 'Available for this visit.' : 'Saved on this browser.')}</p>
      ${problem.id === 'quickdraw' ? '<a class="quickdraw-link" href="https://quickdraw.withgoogle.com/" target="_blank" rel="noopener">Play Google Quick, Draw! ↗</a>' : ''}
    </div>`;
  }

  function render() {
    if (S.stage === 'board') return requestBoard();
    const problem = P.getProblem(S.problemId);
    return `<div class="wrap puzzle-wrap make-request" data-puzzle-lab>
      <div class="make-topline"><button id="puzzle-board" class="text-link" data-puzzle-action="board">← Request board</button></div>
      ${S.stage === 'complete' ? completion() : `<h1 class="request-to-handle">Mission accepted! <span aria-hidden="true">·</span> <strong>${problem.title}</strong></h1>${progress()}${activeArea()}${tray()}<div class="request-reset"><button id="puzzle-reset" class="text-link" data-puzzle-action="reset">Reset</button></div>`}
    </div>`;
  }

  function afterRender() {
    if (!celebratePending || S.stage !== 'complete') return;
    celebratePending = false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const container = document.getElementById('make-confetti');
    if (!container) return;
    const colors = ['#a88ac5', '#c1a8dd', '#ab9bc5', '#d0badf'];
    for (let i = 0; i < 20; i++) {
      const piece = document.createElement('i');
      piece.style.background = colors[i % colors.length];
      piece.style.left = (15 + (i * 17) % 70) + '%';
      container.append(piece);
      const animation = piece.animate([
        {transform: 'translateY(-12px) rotate(0deg)', opacity: 0},
        {opacity: 1, offset: .12},
        {transform: `translate(${(i % 2 ? 1 : -1) * (25 + i * 3)}px,180px) rotate(${120 + i * 19}deg)`, opacity: 0}
      ], {duration: 1000, delay: (i % 5) * 45, easing: 'ease-out', fill: 'forwards'});
      animation.onfinish = () => piece.remove();
    }
  }

  function paint(focusId, reveal) {
    ui.render();
    if (focusId) document.getElementById(focusId)?.focus({preventScroll: true});
    if (reveal === 'top') {
      // Starting/reopening a request must not inherit the long board's scroll position.
      window.scrollTo?.({top: 0, left: 0, behavior: 'instant'});
    } else if (reveal === 'active') {
      // The active area contains the placed card, feedback and Next control.
      const area = document.querySelector('.make-active');
      const rect = area?.getBoundingClientRect?.();
      if (!rect || !window.innerHeight || (rect.top >= 0 && rect.bottom <= window.innerHeight)) return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      area.scrollIntoView?.({block: 'nearest', behavior: reduced ? 'instant' : 'smooth'});
    }
  }

  function stopAudio() {
    audioEpoch++;
    if (audio) { audio.pause(); audio.currentTime = 0; }
    listening = false;
    celebratePending = false;
  }

  function listen() {
    if (listening) { stopAudio(); paint(); return; }
    if (!audio) {
      audio = new Audio(P.getCard('announcement').audio);
      audio.addEventListener('ended', () => { listening = false; paint(); });
      audio.addEventListener('error', () => { listening = false; S = {...S, feedback: 'Try Listen again.'}; paint(); });
    }
    const epoch = ++audioEpoch;
    audio.currentTime = 0;
    const playing = audio.play();
    if (playing?.then) playing.then(() => {
      if (epoch !== audioEpoch) return;
      listening = true; paint();
    }).catch(() => {
      if (epoch !== audioEpoch) return;
      S = {...S, feedback: 'Try Listen again.'}; paint();
    });
  }

  function tryPiece(id) {
    const before = S;
    S = P.place(S, id);
    if (S === before) return;
    if (!before.complete && S.complete) {
      stopAudio();
      const value = P.snapshot(S);
      saved[value.problemId] = value;
      if (P.storeSnapshot(value, storage)) sessionOnly.delete(value.problemId);
      else sessionOnly.add(value.problemId);
      celebratePending = true;
      paint('puzzle-complete-heading', 'top');
    } else paint(S.placements[P.current(S)] && !S.feedback ? 'puzzle-next' : null, 'active');
  }

  function act(action, value) {
    exportMessage = '';
    if (action === 'listen') { listen(); return; }
    if (action === 'card') { tryPiece(value); return; }
    if (action === 'drop') { if (S.selected) tryPiece(S.selected); return; }
    if (action === 'save-image') { saveImage(); return; }
    stopAudio();
    if (action === 'board') {
      saved = {...saved, ...P.readSaved(storage)};
      S = P.requestBoard();
    } else if (action === 'view') {
      S = P.openSaved(S, saved[value]);
    } else if (action === 'problem') S = P.chooseProblem(S, value);
    else if (action === 'reset' || action === 'replay') S = P.reset(S);
    else if (action === 'next') S = P.next(S);
    else if (action === 'back') S = P.back(S);
    else if (action === 'return') S = P.removeCurrent(S);
    else if (action === 'step') S = P.goTo(S, Number(value));
    const reveal = ['board', 'view', 'problem', 'reset', 'replay'].includes(action) ? 'top'
      : ['next', 'back', 'return', 'step'].includes(action) ? 'active' : null;
    paint(S.stage === 'play' ? 'puzzle-question' : S.stage === 'complete' ? 'puzzle-complete-heading' : null, reveal);
  }

  function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = text.split(/\s+/);
    let line = '';
    for (const word of words) {
      const candidate = line ? line + ' ' + word : word;
      if (line && context.measureText(candidate).width > maxWidth) {
        context.fillText(line, x, y); y += lineHeight; line = word;
      } else line = candidate;
    }
    if (line) context.fillText(line, x, y);
    return y + lineHeight;
  }

  async function paintExportArt(context, card, x, y, width, height) {
    const holder = document.createElement('div');
    holder.innerHTML = art(card);
    const pictures = [...holder.querySelectorAll('svg')];
    if (['text', 'translation', 'doodle-output'].includes(card.art)) {
      context.fillStyle = '#f3edf9'; context.strokeStyle = '#c6b3d8'; context.lineWidth = 2;
      context.beginPath(); context.roundRect(x + 10, y + 8, width - 20, height - 16, 15); context.fill(); context.stroke();
      context.fillStyle = '#76558f'; context.font = '500 29px ' + exportFont;
      wrapText(context, card.caption, x + 28, y + 55, width - 56, 39);
      return;
    }
    if (!pictures.length) {
      context.fillStyle = '#f1eafa';
      context.beginPath(); context.roundRect(x + 24, y + 16, width - 48, height - 32, 14); context.fill();
      context.strokeStyle = '#aa92c2'; context.lineWidth = 3;
      if (card.art === 'sign-goal') {
        context.fillStyle = '#4d32b6'; context.font = '750 34px ' + exportFont;
        context.textAlign = 'center'; context.fillText('出口 → EXIT', x + width / 2, y + height / 2 + 12); context.textAlign = 'left';
      } else if (card.art === 'album') {
        for (let i = 0; i < 4; i++) context.strokeRect(x + 55 + (i % 2) * 70, y + 35 + Math.floor(i / 2) * 45, 50, 34);
      } else {
        context.fillStyle = '#9275ad'; context.font = '600 48px ' + exportFont;
        context.textAlign = 'center'; context.fillText('◎', x + width / 2, y + height / 2 + 15); context.textAlign = 'left';
      }
      return;
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', '440'); svg.setAttribute('height', '160'); svg.setAttribute('viewBox', '0 0 440 160');
    pictures.forEach((picture, index) => {
      const copy = picture.cloneNode(true);
      copy.setAttribute('x', String(index * 440 / pictures.length)); copy.setAttribute('y', '0');
      copy.setAttribute('width', String(440 / pictures.length));
      copy.setAttribute('height', card.art === 'pet-labels' ? '120' : '160');
      svg.append(copy);
      if (card.art === 'pet-labels') {
        const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('x', String((index + .5) * 440 / pictures.length)); label.setAttribute('y', '152');
        label.setAttribute('text-anchor', 'middle'); label.setAttribute('font-family', exportFont);
        label.setAttribute('font-size', '30'); label.setAttribute('fill', '#76558f');
        label.textContent = index === 0 ? 'Cat' : 'Dog'; svg.append(label);
      }
    });
    const image = new Image();
    const source = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = source; });
    const ratio = Math.min(width / 440, height / 160);
    const drawWidth = 440 * ratio, drawHeight = 160 * ratio;
    context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  }

  async function saveImage() {
    if (exportBusy || !S.complete) return;
    const system = P.snapshot(S);
    const problem = P.getProblem(system.problemId);
    exportBusy = true; paint();
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 880;
      const context = canvas.getContext('2d');
      context.fillStyle = '#fffdf9'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#3f3252'; context.font = '900 52px ' + exportFont;
      context.fillText(problem.title, 48, 90);
      context.font = '28px ' + exportFont; context.fillStyle = '#796786';
      wrapText(context, problem.person + ': ' + problem.request, 48, 144, 1490, 38);
      for (let i = 0; i < P.slots.length; i++) {
        const slot = P.slots[i]; const card = P.getCard(system.placements[slot]);
        const x = 48 + i * 304; const width = 288;
        context.fillStyle = '#fff'; context.strokeStyle = '#d6c9e2'; context.lineWidth = 2;
        context.beginPath(); context.roundRect(x, 230, width, 538, 16); context.fill(); context.stroke();
        context.fillStyle = '#775a91'; context.font = '750 25px ' + exportFont;
        wrapText(context, names[slot], x + 18, 274, width - 36, 34);
        await paintExportArt(context, card, x + 16, 345, width - 32, 160);
        context.fillStyle = '#3f3252'; context.font = '500 29px ' + exportFont;
        if (card.role !== 'output') wrapText(context, card.caption, x + 20, 560, width - 40, 39);
        if (card.capability) {
          context.fillStyle = '#8a7698'; context.font = '24px ' + exportFont;
          wrapText(context, card.capability, x + 20, 710, width - 40, 30);
        }
      }
      context.fillStyle = '#8b7b95'; context.font = '24px ' + exportFont;
      context.fillText('Request board · Completed system', 48, 832);
      if (problem.id === 'sign') context.fillText('Alex: 唔該！Thanks!', 1130, 832);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('No PNG produced');
      const url = URL.createObjectURL(blob); const link = document.createElement('a');
      link.href = url; link.download = system.problemId + '-ai-system.png'; document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (S.complete && S.problemId === system.problemId) exportMessage = 'System card saved as PNG.';
    } catch (_) {
      if (S.complete && S.problemId === system.problemId) exportMessage = 'Please try saving the image again.';
    } finally {
      exportBusy = false;
      if (S.complete && S.problemId === system.problemId) paint('puzzle-save-image');
    }
  }

  function init(options) {
    ui = options;
    try { storage = window.localStorage; } catch (_) { storage = null; }
    saved = P.readSaved(storage);
    const app = document.getElementById('app');
    let pointerDrag = null;
    let ignoreClickUntil = 0;
    const clearDrag = () => document.querySelectorAll('.drag-over, .piece-dragging').forEach(node => node.classList.remove('drag-over', 'piece-dragging'));
    const release = event => {
      const drag = pointerDrag; pointerDrag = null; clearDrag();
      if (!drag?.moved || S.stage !== 'play') return;
      ignoreClickUntil = performance.now() + 250;
      if (document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-active-drop]')) tryPiece(drag.id);
    };
    app.addEventListener('click', event => {
      if (performance.now() < ignoreClickUntil || !event.target.closest('[data-puzzle-lab]')) return;
      const control = event.target.closest('[data-puzzle-action]');
      if (control) act(control.dataset.puzzleAction, control.dataset.value);
    });
    app.addEventListener('keydown', event => {
      const button = event.target.closest('[data-puzzle-action="step"]');
      if (!button || S.stage !== 'play' || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const firstEmpty = P.slots.findIndex(slot => !S.placements[slot]);
      const last = firstEmpty < 0 ? P.slots.length - 1 : firstEmpty;
      const index = Number(button.dataset.value);
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? last
        : Math.max(0, Math.min(last, index + (event.key === 'ArrowRight' ? 1 : -1)));
      event.preventDefault();
      document.getElementById('puzzle-progress-' + target)?.focus({preventScroll: true});
    });
    app.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || S.stage !== 'play') return;
      const piece = event.target.closest('[data-drag-piece]');
      if (piece) pointerDrag = {id: piece.dataset.dragPiece, x: event.clientX, y: event.clientY, moved: false, element: piece};
    });
    window.addEventListener('pointermove', event => {
      if (!pointerDrag || event.pointerType !== 'mouse') return;
      if (Math.hypot(event.clientX - pointerDrag.x, event.clientY - pointerDrag.y) <= 8) return;
      pointerDrag.moved = true; pointerDrag.element.classList.add('piece-dragging'); clearDrag();
      document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-active-drop]')?.classList.add('drag-over');
    });
    window.addEventListener('pointerup', release);
    app.addEventListener('dragstart', event => {
      const piece = event.target.closest('[data-drag-piece]');
      if (!piece || S.stage !== 'play') return;
      event.dataTransfer.setData('text/plain', piece.dataset.dragPiece); event.dataTransfer.effectAllowed = 'move';
      if (pointerDrag) pointerDrag.moved = true;
    });
    app.addEventListener('dragover', event => {
      const target = event.target.closest('[data-active-drop]');
      if (!target || S.stage !== 'play') return;
      event.preventDefault(); event.dataTransfer.dropEffect = 'move'; target.classList.add('drag-over');
    });
    app.addEventListener('dragleave', event => {
      const target = event.target.closest('[data-active-drop]');
      if (target && !target.contains(event.relatedTarget)) target.classList.remove('drag-over');
    });
    app.addEventListener('drop', event => {
      if (!event.target.closest('[data-active-drop]') || S.stage !== 'play') return;
      event.preventDefault(); const id = event.dataTransfer.getData('text/plain');
      pointerDrag = null; ignoreClickUntil = performance.now() + 250; clearDrag(); tryPiece(id);
    });
    app.addEventListener('dragend', release);
  }

  function teacherNotes() {
    return `<section class="panel review-wide"><h2>Request board: the parts of an AI system</h2>
      <p>Four requests are authored by Sam, Alex, the shelter team and Kai. Students classify concrete pieces through five short steps: Objective, Input, AI model, Output, then Environment and context. The current question combines one yellow number, the component and its question in a single heading. A labelled definition stays visible: the objective label is expanded grammatically to “An objective is a goal an AI system works towards.”; Input, model and output retain their PPT sentences. Environment and Context use their two separate source sentences.</p>
      <p>Each request has one mixed, shuffled deck containing all its pieces and plausible distractors. The deck is not re-filtered by component; remaining cards keep their relative order. A wrong placement gives a brief task-specific hint and remains available. A correct piece lands visibly; Next is explicit for the first four steps. The fifth placement completes the request immediately, with a short reduced-motion-aware celebration. Make has no connection, information-flow or inference quiz.</p>
      <p>Drag, tap and keyboard button activation all attempt placement into the one active area. Back and the connected chevron progress buttons revisit reached steps. The student path has no global navigation; The board has one main h1, Solving Everyday Problems. Request board is its lower-level h2 inside the noticeboard, or the single return control during play and saved viewing. A narrow request card keeps the task in view without repeating the author’s quote. Reset sits below all cards. Reset or Replay starts that request again, without erasing its earlier completed snapshot.</p>
      <p>Each completion stores a versioned five-card snapshot under a separate per-request localStorage key. Valid saved systems reappear as Completed cards on the Request board. View system displays the saved pieces and result without replaying confetti. Corrupt, incompatible or blocked storage is handled safely; blocked storage keeps completions for the current visit. Save system card creates a self-contained PNG locally, with the request, full component names and actual pieces. No account, server or external processing is involved.</p>
      <ol><li>Sam: prepared announcement WAV → speech recogniser → caption “The trip is on Friday.”, used in the classroom.</li>
        <li>Alex: cropped Hong Kong station sign photo showing 出口 → image translator → EXIT, used at a Hong Kong station.</li>
        <li>Shelter team: unlabelled pet photos → cat/dog classifier → labelled thumbnails in a digital album.</li>
        <li>Kai: current drawing strokes/sketch → a doodle recogniser trained on doodles → sample guess “Bicycle!”, received on a Quick, Draw! game screen. The drawing example is prepared; this page does not run Google’s live model. The optional final link opens the official game at quickdraw.withgoogle.com.</li></ol>
      <p>These are prepared use-phase mapping examples, not live ASR, translation, animal recognition, doodle recognition or model training. The announcement works offline without a microphone. The other Build and Explore activities remain separate and retain their own behaviour.</p>
      <a class="btn primary" href="#puzzle">Open Request board</a></section>`;
  }

  function showBoard() {
    stopAudio();
    saved = {...saved, ...P.readSaved(storage)};
    S = P.requestBoard();
    exportMessage = '';
  }

  root.PuzzleLab = {init, render, afterRender, stopAudio, showBoard, teacherNotes, isPlaying: () => S.stage === 'play', isBoard: () => S.stage === 'board'};
})(window);
