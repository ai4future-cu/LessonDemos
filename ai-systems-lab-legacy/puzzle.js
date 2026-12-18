(function(root){
  'use strict';
  const P=root.PuzzleEngine,D=root.CourseDefinitions;
  const names={objective:'Objective',input:'Input',model:'AI model',output:'Output',context:'Environment and context'};
  let S = P.create(), ui;
  const esc = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const figure = (content, extra = '') => '<svg class="piece-figure '+extra+'" viewBox="0 0 220 80" aria-hidden="true">'+content+'</svg>';
  const exportFont = 'system-ui, -apple-system, BlinkMacSystemFont, "PingFang HK", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';
  const pieceLabel = card => card.role === 'model' ? `${card.caption}. ${card.capability}` : card.accessible || card.caption;
  const owner = card => P.getProblem(card.task);
  const sourceCard = (card, slot) => P.getCard(owner(card)?.expected[slot]);
  const outputSlug = problem => problem.outputType.toLowerCase();
  const bicycle = '<g fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M23 54c-2-21 34-23 35-1 2 23-36 25-35 1Zm83-1c0-21 34-21 35 1 1 23-35 24-35-1Z"/><path d="m42 54 23-31 20 31H42l14-25 62 25-14-42m-47 12 13-1m29-10 12-2"/></g>';

  function gameBoard(card, {after = false} = {}) {
    const board = card.board || sourceCard(card, after ? 'output' : 'input')?.board || [];
    const move = after ? sourceCard(card, 'output')?.moveIndex : card.moveIndex;
    const reply = card.replyIndex;
    const outcome = card.outcome || (card.art === 'winning-move' || after ? 'O wins' : '');
    const marks = board.map((mark, index) => {
      const x = (index % 3) * 40 + 20, y = Math.floor(index / 3) * 40 + 20;
      const highlight = index === reply ? `<rect x="${x-17}" y="${y-17}" width="34" height="34" rx="6" fill="#f8dfe2"/>` : index === move ? `<rect x="${x-17}" y="${y-17}" width="34" height="34" rx="6" fill="#ffe6a2"/>` : '';
      const shape = mark === 'O' ? `<circle cx="${x}" cy="${y}" r="11"/>`
        : mark === 'X' ? `<path d="m${x-9} ${y-9} 18 18m0-18-18 18"/>` : '';
      return highlight + `<g fill="none" stroke="${index === move ? '#4d32b6' : '#8c7a9f'}" stroke-width="3.5" stroke-linecap="round">${shape}</g>`;
    }).join('');
    return `<svg class="game-board-picture" viewBox="0 0 120 120" aria-hidden="true"><rect x="1" y="1" width="118" height="118" rx="8" fill="#fffdf5" stroke="#d0c1df"/><path d="M40 6v108M80 6v108M6 40h108M6 80h108" fill="none" stroke="#c3b0d2" stroke-width="2"/>${marks}${outcome === 'O wins' ? '<path d="M10 20h100" stroke="#6f4fe0" stroke-width="3" stroke-linecap="round" opacity=".75"/>' : outcome === 'X wins' ? '<path d="m10 110 100-100" stroke="#ad6876" stroke-width="3" stroke-linecap="round"/>' : ''}</svg>`;
  }

  const filmStills = {
    kiki: {
      title: 'Kiki’s Delivery Service', src: 'assets/kiki-still.jpg',
      alt: 'Kiki, wearing a red bow, flies on a broom above a city.',
      credit: '© 1989 Eiko Kadono/Hayao Miyazaki/Studio Ghibli, N',
      url: 'https://www.ghibli.jp/works/majo/'
    },
    totoro: {
      title: 'My Neighbor Totoro', src: 'assets/totoro-still.jpg',
      alt: 'A large grey Totoro smiles at two children.',
      credit: '© 1988 Hayao Miyazaki/Studio Ghibli',
      url: 'https://www.ghibli.jp/works/totoro/'
    }
  };

  function filmStill(key) {
    const film = filmStills[key];
    return `<img class="film-still" src="${film.src}" alt="${esc(film.alt)}" decoding="async">`;
  }

  function movieTicket(extra = '') {
    return figure('<path d="M34 9h150v21c-12 0-12 20 0 20v21H34V50c12 0 12-20 0-20Z" fill="#eee4f8" stroke="#b8a0cd" stroke-width="2"/><path d="M66 15v50" stroke="#b8a0cd" stroke-width="2" stroke-dasharray="4 4"/><path d="m122 21 6 12 14 2-10 10 2 14-12-7-13 7 3-14-10-10 14-2Z" fill="#c2a9dc"/>'+extra);
  }

  function doodlePattern(pattern) {
    if (pattern === 'bicycle') return figure('<g transform="translate(27 1)" color="#8c7a9f">'+bicycle+'</g>');
    if (pattern === 'clock') return figure('<g fill="none" stroke="#ad9abc" stroke-width="3"><circle cx="110" cy="40" r="29"/><path d="M110 20v23l17 9"/></g>');
    return figure('<g fill="none" stroke="#ad9abc" stroke-width="3" stroke-linejoin="round"><path d="m79 60 2-43 16 10q13-7 26 0l16-10 2 43q-31 25-62 0Z"/><path d="M98 48h2m20 0h2m-17 12h10m-10 0 5 6 5-6"/></g>');
  }

  function noisePattern() {
    const dots = Array.from({length: 70}, (_, index) => `<rect x="${18+(index*37)%184}" y="${6+(index*19)%65}" width="${4+index%4}" height="${3+index%5}" fill="${['#746483','#b8a8c6','#ddd4e3','#9984ae'][index%4]}"/>`).join('');
    return figure('<rect x="10" y="2" width="200" height="76" rx="5" fill="#e5dcea"/>'+dots);
  }

  function outlinePattern() {
    return figure('<rect x="10" y="2" width="200" height="76" rx="5" fill="#eee8f3"/><circle cx="178" cy="19" r="10" fill="none" stroke="#c0b2cc" stroke-width="2"/><path d="M10 67q100-20 200 0" fill="none" stroke="#c0b2cc" stroke-width="2"/><g transform="translate(39 15) scale(.73)" color="#b19bbf">'+bicycle+'</g>');
  }

  function gameOptions(card) {
    const options = card.moveOptions || [];
    const chosen = sourceCard(card, 'output')?.moveIndex;
    return [options.find(option => option.moveIndex === chosen), options.find(option => option.outcome === 'X wins')]
      .filter(Boolean);
  }

  function optionBoard(card, option) {
    const board = option.board.map((mark, index) => index === option.replyIndex ? 'X' : mark);
    return gameBoard({...card, ...option, board});
  }

  function modelMini(card) {
    if (card.art === 'doodle-model') return `<span class="doodle-model-mini">${doodlePattern(card.labelCandidates[0].pattern)}<span class="label-order">${card.labelCandidates.map((candidate, index) => index ? `<span>${index+1}. ${esc(candidate.label)}</span>` : `<strong>1. ${esc(candidate.label)}</strong>`).join('')}</span></span>`;
    if (card.art === 'minimax') return `<span class="game-options-mini">${gameOptions(card).map(option => `<span>${optionBoard(card, option)}<span>${esc(option.outcome)}</span></span>`).join('')}</span>`;
    if (card.art === 'movie-model') return `<span class="film-model-mini"><span class="film-model-reference">Shared with Kiki</span>${(card.rankedFilms || []).slice(0, 2).map((row, index) => `<span class="film-mini-candidate ${index ? '' : 'nearest-film'}" data-film="${esc(row.film.id)}"><strong>${esc(row.film.title.replace('My Neighbor ', ''))}</strong><span class="film-mini-shared">${row.matchedTags.map(tag => `<span>${esc(tag)}</span>`).join(' ')}</span></span>`).join('')}</span>`;
    return `<span class="diffusion-mini">${noisePattern()}<span class="picture-arrow">→</span>${outlinePattern()}<span class="picture-arrow">→</span><img class="moon-picture" src="${esc(sourceCard(card, 'output').src)}" alt=""></span>`;
  }

  function modelDetail(card) {
    if (card.art === 'movie-model') {
      const input = sourceCard(card, 'input');
      return `<div class="model-detail film-matching" aria-label="Compare shared features with Kiki’s Delivery Service"><div class="liked-features">${filmStill('kiki')}<div><strong>${esc(input.likedFilm.title)}</strong><span class="feature-tags">${input.likedFilm.tags.map(tag => `<span>${esc(tag)}</span>`).join(' ')}</span></div></div><p class="film-model-reference">Shared with Kiki</p><div class="film-match-options">${card.rankedFilms.map((row, index) => `<div class="film-match ${index ? '' : 'closest-film'}" data-film="${esc(row.film.id)}"><strong>${esc(row.film.title)}</strong><span class="feature-tags">${row.matchedTags.map(tag => `<span class="tag-matched">${esc(tag)}</span>`).join(' ')}</span></div>`).join('')}</div></div>`;
    }
    if (card.art === 'minimax') {
      const square = ['top left','top middle','top right','middle left','centre','middle right','bottom left','bottom middle','bottom right'];
      return `<div class="model-detail game-lookahead" aria-label="Compare the consequences of possible moves">${gameOptions(card).map(option => `<div><strong>O: ${square[option.moveIndex]}</strong>${optionBoard(card, option)}<span>${option.replyIndex == null ? 'Three in a row' : 'Then X: '+square[option.replyIndex]}</span><strong class="${option.outcome === 'O wins' ? 'outcome-best' : 'outcome-loses'}">${esc(option.outcome)}</strong></div>`).join('')}</div>`;
    }
    if (card.art === 'doodle-model') return `<div class="model-detail doodle-matching" aria-label="Illustration of comparing stroke patterns"><span class="model-demo-note">Stroke patterns · illustration</span><span class="doodle-current">${art(sourceCard(card, 'input'))}</span><span class="picture-arrow" aria-hidden="true">→</span><span class="pattern-candidates">${card.labelCandidates.map((candidate, index) => `<span class="${index ? '' : 'pattern-nearest'}">${doodlePattern(candidate.pattern)}<strong>${index+1}. ${esc(candidate.label)}</strong></span>`).join('')}</span></div>`;
    return `<div class="model-detail diffusion-process" aria-label="Illustration of prompt-guided diffusion"><span class="model-demo-note">${esc(sourceCard(card, 'input').caption)} · illustration</span><span>${noisePattern()}<strong>Noise</strong></span><span class="picture-arrow" aria-hidden="true">→</span><span>${outlinePattern()}<strong>Outline</strong></span><span class="picture-arrow" aria-hidden="true">→</span><span><img class="moon-picture" src="${esc(sourceCard(card, 'output').src)}" alt="A yellow bicycle on the Moon."><strong>Picture</strong></span></div>`;
  }

  function art(card, {compact = false, describe = false} = {}) {
    if (!card) return '';
    const kind = card.art;
    if (kind === 'doodle-output') return compact
      ? figure(`<rect x="14" y="12" width="192" height="56" rx="12" fill="#f8f3ff" stroke="#b9a8d0" stroke-width="2"/><text x="110" y="50" text-anchor="middle" font-size="30" font-weight="bold" font-family="sans-serif" fill="#4d32b6">${esc(card.caption)}</text>`)
      : `<span class="caption-picture prediction-guess">${esc(card.caption)}</span>`;
    if (kind === 'doodle-input') return figure('<rect x="12" y="3" width="196" height="74" rx="6" fill="#fffdf8" stroke="#d8cfbb"/><g transform="translate(33 3)" color="#88796b">'+bicycle+'</g>');
    if (['doodle-model', 'minimax', 'movie-model', 'image-model'].includes(kind)) return modelMini(card);
    if (kind === 'doodle-game') return figure('<circle cx="29" cy="29" r="12" fill="#d9b99c"/><path d="M10 76V56c0-22 38-22 38 0v20" fill="#b6a5ca"/><rect x="62" y="7" width="148" height="66" rx="7" fill="#f3ebfb" stroke="#b39cc8"/><g transform="translate(66 26) scale(.56)" color="#8c7d6d">'+bicycle+'</g><rect x="126" y="15" width="76" height="25" rx="7" fill="white"/><text x="164" y="32" text-anchor="middle" font-size="14" font-family="system-ui,sans-serif" fill="#77618e">'+esc(sourceCard(card, 'output')?.caption || '')+'</text>');
    if (kind === 'classifier') return `<span class="classifier-picture"><span class="classifier-photos">${ui.petArt('cat')}${ui.petArt('dog')}</span><span class="picture-arrow">→</span><span class="animal-labels"><span>Cat</span><span>Dog</span></span></span>`;
    if (kind === 'game-board' || kind === 'winning-move') return gameBoard(card);
    if (kind === 'game-screen') return `<span class="game-screen-frame">${gameBoard(sourceCard(card, 'output'))}</span>`;
    if (kind === 'win-guess') return `<span class="caption-picture">${esc(card.caption)}</span>`;
    if (kind === 'movie-taste') return `<span class="movie-taste-picture">${filmStill('kiki')}<span>♥ ${esc(filmStills.kiki.title)}</span></span>`;
    if (kind === 'movie-pick') return filmStill('totoro');
    if (kind === 'movie-app') return figure('<rect x="35" y="5" width="150" height="69" rx="7" fill="#f4eef9" stroke="#b7a0cb" stroke-width="2"/><rect x="47" y="14" width="126" height="35" rx="4" fill="#e0d2ee"/><path d="m105 23 16 9-16 9Z" fill="#b7a0cb"/><rect x="66" y="57" width="37" height="7" rx="3" fill="#b79ccf"/><rect x="115" y="57" width="37" height="7" rx="3" fill="#ded0e9"/>');
    if (kind === 'moon-prompt') return compact ? figure('<rect x="17" y="11" width="186" height="58" rx="8" fill="#fffdf5" stroke="#b8a0cd"/><path d="M34 29h147M34 43h124M34 57h140" stroke="#c7b5d9" stroke-width="3"/>') : `<span class="caption-picture prompt-picture">${esc(card.caption)}</span>`;
    if (kind === 'moon-picture') return `<img class="moon-picture" src="${esc(card.src)}" alt="${describe ? 'A yellow bicycle on the Moon, with Earth in the sky.' : ''}" decoding="async">`;
    if (kind === 'art-wall') return `<span class="art-wall-picture">${art(sourceCard(card, 'output'))}</span>`;
    if (kind === 'line-colour') return figure('<rect x="74" y="6" width="72" height="68" rx="12" fill="#88796b"/>');
    if (kind === 'film-views') return figure('<g fill="#b29aca"><rect x="67" y="40" width="22" height="30" rx="3"/><rect x="98" y="23" width="22" height="47" rx="3"/><rect x="129" y="8" width="22" height="62" rx="3"/></g>');
    if (kind.endsWith('-goal')) {
      const detail = kind === 'copy-goal' ? '<g stroke="#aa91bf" stroke-width="2" fill="#f7f2fd"><rect x="122" y="10" width="48" height="46" rx="5"/><rect x="136" y="23" width="48" height="46" rx="5"/></g><g transform="translate(135 32) scale(.30)" color="#82708c">'+bicycle+'</g>'
        : kind === 'winner-goal' ? '<text x="154" y="48" text-anchor="middle" font-size="26" fill="#8b6bb0" font-weight="bold">O or X?</text>'
        : kind === 'popular-goal' ? '<path d="m153 7 11 20 23 4-17 17 4 22-21-11-21 11 4-22-17-17 23-4Z" stroke="#b69ec9" stroke-width="2" fill="#f2e8fb"/>'
        : kind === 'describe-goal' ? '<path d="M118 12h74v46h-53l-16 11V58h-5z" fill="#eee4f7" stroke="#af94c3" stroke-width="2"/><path d="M129 26h51m-51 10h51m-51 10h32" stroke="#9979ad" stroke-width="3"/>'
        : kind === 'move-goal' ? '<g fill="none" stroke="#b69ec9" stroke-width="2.5"><path d="M141 15v50m25-50v50m-43-33h62m-62 17h62"/><circle cx="154" cy="23" r="6"/></g>'
        : kind === 'movie-goal' ? '<rect x="122" y="17" width="76" height="49" rx="5" fill="#e7dcf1" stroke="#b69ec9" stroke-width="2"/><path d="m152 29 20 12-20 12Z" fill="#b69ec9"/>'
        : kind === 'doodle-goal' ? '<g transform="translate(99 14) scale(.63)" color="#a08ab2">'+bicycle+'</g>'
        : '<rect x="119" y="12" width="83" height="58" rx="4" fill="#ded1ec" stroke="#b69ec9" stroke-width="2"/><circle cx="180" cy="26" r="8" fill="#fff5d5"/><path d="m121 61 24-26 21 18 12-11 23 25" fill="#b39cc9"/>';
      return figure('<circle cx="53" cy="37" r="27" fill="#eee4f7" stroke="#b7a0cb" stroke-width="2"/><circle cx="53" cy="37" r="17" fill="none" stroke="#b7a0cb" stroke-width="2"/><circle cx="53" cy="37" r="6" fill="#a183bb"/><path d="m53 37 28-26m-11 0h11v11" stroke="#9775b2" stroke-width="3" fill="none"/>'+detail);
    }
    return movieTicket();
  }

  const artHasCaption = card => ['doodle-output', 'win-guess', 'moon-prompt'].includes(card.art);
  function examplePair(input, output, {mini = false, label = '', notes = []} = {}) {
    const side = (name, image, note) => `<span class="example-side">
      ${mini ? '' : `<strong class="example-label">${name}</strong>`}
      <span class="example-art">${image}</span>
      ${note ? `<span class="example-note">${esc(note)}</span>` : ''}
    </span>`;
    return `<span class="example-pair${mini ? ' model-example' : ''}" role="img" aria-label="${esc(label)}">
      ${side('Input', input, notes[0])}
      <svg class="example-arrow" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 12h25m-9-9 9 9-9 9" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      ${side('Output', output, notes[1])}
    </span>`;
  }

  function systemExample(problem, {full = false} = {}) {
    const input = P.getCard(problem.expected.input);
    const output = P.getCard(problem.expected.output);
    const label = `Input: ${pieceLabel(input)} → Output: ${pieceLabel(output)}`;
    if (input.art === 'movie-taste') {
      const liked = filmStills[input.likedFilm.id], suggestion = filmStills[output.film.id];
      return examplePair(filmStill(input.likedFilm.id), filmStill(output.film.id), {
        label: `Input: Mina liked ${liked.title}. Output: Try ${suggestion.title}.`,
        notes: full ? [liked.title, suggestion.title] : ['Liked film', 'Suggested film']
      });
    }
    return examplePair(art(input), art(output), {label});
  }

  function modelExample(card) {
    const mini = (input, output, label) => examplePair(input, output, {mini: true, label});
    switch (card.art) {
      case 'doodle-model':
        return mini(doodlePattern('bicycle').replace('0 0 220 80', '45 0 130 80'), 'Bicycle', 'A sketch of a bicycle becomes the word “Bicycle”.');
      case 'classifier':
        return mini(ui.petArt('cat'), 'Cat', 'A cat photo gets the label “Cat”.');
      case 'win-predictor':
        return mini(gameBoard(sourceCard(card, 'input')), 'O may win', 'A game board leads to a guess about the winner.');
      case 'popular-films':
        return mini(art(P.getCard('film-views')).replace('0 0 220 80', '60 0 100 80'), 'Top film', 'View counts show which film is most popular.');
      case 'minimax':
        return mini(gameBoard(sourceCard(card, 'input')), gameBoard(sourceCard(card, 'output')), 'A game board and the winning move for O.');
      case 'movie-model':
        return mini(filmStill(sourceCard(card, 'input').likedFilm.id), filmStill(sourceCard(card, 'output').film.id), 'A film Mina likes leads to a similar film.');
      case 'image-model':
        return mini('“Bike on the Moon”', art(sourceCard(card, 'output')), 'The words “Bike on the Moon” become a picture.');
      default:
        return art(card);
    }
  }

  function cardFace(card) {
    if (card.role === 'model') return `<span class="piece-caption">${esc(card.caption)}</span>
      ${modelExample(card)}<span class="model-capability">${esc(card.capability)}</span>`;
    return `<span class="piece-art ${card.art === 'moon-prompt' ? 'prompt-art' : ''}">${art(card)}</span>${artHasCaption(card) ? '' : `<span class="piece-caption">${esc(card.caption)}</span>`}`;
  }

  let saved = {};
  let storage = null;
  let sessionOnly = new Set();
  let celebratePending = false;
  let exportBusy = false;
  let exportMessage = '';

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
    const team = problem.portrait === 'team';
    const people = team
      ? face(76, 37, '#d9b99c', '#8e7466', '#b8a9c8', 'bun') + face(143, 37, '#b99176', '#5f5553', '#a4a8c4', 'short')
      : problem.portrait === 'sam'
        ? face(110, 37, '#d9b99c', '#8c776d', '#b0a1c9', 'ponytail')
        : problem.portrait === 'alex'
          ? face(110, 37, '#b99176', '#584b48', '#a5b5bf', 'short')
          : problem.portrait === 'mina'
            ? face(110, 37, '#cda68b', '#6f625d', '#a99cc3', 'curls')
            : face(110, 37, '#d9b99c', '#63594d', '#c4afd0', 'bob');
    return figure(`<ellipse cx="110" cy="43" rx="${team ? 66 : 40}" ry="40" fill="${happy ? '#e6dcf4' : '#eee6f8'}"/>${people}`)
      .replace('viewBox="0 0 220 80"', `viewBox="${team ? '38 0 144 82' : '65 0 90 82'}"`)
      .replace('<svg ', `<svg data-avatar="${problem.id}" data-avatar-state="${happy ? 'complete' : 'ready'}" `);
  }

  function completionMedal({showLabel = true} = {}) {
    return `<span class="request-done"><svg class="completion-medal" aria-hidden="true" focusable="false" viewBox="0 0 32 40">
      <path d="M8 22 4 37l7-3 5 6 3-18Z" fill="#6f4fe0" stroke="#4d32b6" stroke-width="1.2"/>
      <path d="m17 22 1 18 5-6 7 3-5-15Z" fill="#9674df" stroke="#4d32b6" stroke-width="1.2"/>
      <circle cx="16" cy="14" r="12" fill="#ffca3a" stroke="#b57e16" stroke-width="1.5"/>
      <circle cx="16" cy="14" r="8.7" fill="#ffe29a" stroke="#e4ac32" stroke-width="1.2"/>
      <path d="m16 7 2.1 4.3 4.8.7-3.5 3.4.8 4.8L16 18l-4.2 2.2.8-4.8L9.1 12l4.8-.7Z" fill="#bd861d"/>
    </svg>${showLabel ? '<span class="sr-only">Completed</span>' : ''}</span>`;
  }

  function requestBoard() {
    return `<div class="wrap puzzle-wrap request-board" data-puzzle-lab>
      <section class="request-noticeboard" aria-labelledby="request-board-title"><header class="puzzle-heading"><h1 id="request-board-title">Request board</h1><p>Choose a request. Pick one card for each of the five parts.</p></header>
      <div class="request-cards">${P.problems.map(problem => {
        const completed = Boolean(saved[problem.id]);
        return `<button id="puzzle-request-${problem.id}" class="request-card ${completed ? 'request-completed' : ''}"
          data-puzzle-action="${completed ? 'view' : 'problem'}" data-value="${problem.id}">
          ${completed ? `<span class="request-award">${completionMedal()}</span>` : ''}
          <span class="request-card-heading"><span class="author-avatar">${avatar(problem, completed)}</span><strong>${esc(problem.title)}</strong></span>
          <span class="request-brief">${esc(problem.brief)}</span>
          ${systemExample(problem)}
          <span class="request-footer"><span class="request-open">${completed ? 'View system' : 'Start building'}</span></span>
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
      return `<li data-component="${slot}" class="${isCurrent ? 'current' : completed ? 'completed' : 'not-started'}"><button id="puzzle-progress-${index}" data-puzzle-action="step" data-value="${index}"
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
      <p><strong>Environment:</strong> ${D.environment.text}</p>
      <p><strong>Context:</strong> ${D.context.text}</p></div>`;
    const sentence = slot === 'objective'
      ? 'An objective is ' + D.objective.text.charAt(0).toLowerCase() + D.objective.text.slice(1)
      : D[slot].text;
    return `<p class="make-definition">${sentence}</p>`;
  }

  function playCard(card, placed = false) {
    const face = cardFace(card);
    return `<article class="puzzle-piece ${placed ? 'placed-card' : S.selected === card.id ? 'card-selected' : ''}"${placed ? ` data-placed-card="${esc(card.id)}"` : ' role="listitem"'}>
      ${placed ? `<div id="puzzle-active-slot" class="piece-pick placed-card-content" role="group" aria-label="${esc(pieceLabel(card))}">${face}</div>`
        : `<button type="button" id="puzzle-card-${card.id}" class="piece-pick" data-puzzle-action="card" data-value="${card.id}" draggable="true" data-drag-piece="${card.id}" aria-label="Place ${esc(pieceLabel(card))}" aria-describedby="puzzle-question${S.selected === card.id ? ' puzzle-placement-feedback' : ''}">${face}</button>`}
    </article>`;
  }

  function activeArea() {
    const problem = P.getProblem(S.problemId);
    const slot = P.current(S);
    const card = P.getCard(S.placements[slot]);
    const hint = String(S.feedback || '').replace(/^Try again\.\s*/i, '').trim();
    const feedback = S.feedback ? `<strong>Try again.</strong>${hint ? ` <span>${esc(hint)}</span>` : ''}` : card ? '✓ Correct!' : '';
    const feedbackNotice = `<p id="puzzle-placement-feedback" class="placement-feedback ${hint ? 'incorrect' : 'correct'}" role="status" tabindex="-1">${feedback}</p>`;
    return `<section class="make-active" data-component="${slot}" aria-labelledby="puzzle-question">
      <div class="step-heading"><h2 id="puzzle-question" class="current-question" tabindex="-1"><span class="current-step-number">${S.step + 1}.</span> <span class="question-line"><strong class="component-term">${names[slot]}</strong> <span class="question-prompt">${esc(problem.questions[slot])}</span></span></h2><details class="step-definition"><summary>Definition</summary>${definition(slot)}</details></div>
      <div class="card-play-area">
        <div class="active-drop ${card ? 'piece-landed' : ''} ${S.feedback ? 'try-again' : ''}" data-active-drop>
          ${card ? playCard(card, true) : `<div id="puzzle-active-slot" class="active-drop-target" role="group" aria-label="Drop area for ${names[slot]}">
            ${hint ? feedbackNotice : '<span class="drop-instruction instruction-mouse">Click a card or drag it here.</span><span class="drop-instruction instruction-touch">Tap a card to place it here.</span>'}
          </div>`}
          ${card ? feedbackNotice : ''}
          ${card ? `<button type="button" class="text-link return-active" data-puzzle-action="return">Return card</button>` : ''}
        </div>
        ${tray()}
      </div>
      ${slot === 'model' && card ? `<details id="puzzle-model-help" class="step-model-details"><summary>How it works</summary><p class="model-detail-caption">${esc(card.detail)}</p>${modelDetail(card)}</details>` : ''}
      <div class="step-controls"><button type="button" id="puzzle-back" class="text-link" data-puzzle-action="back" ${S.step === 0 ? 'disabled' : ''}>Back</button>
        ${S.step < 4 ? `<button type="button" id="puzzle-next" class="btn primary" data-puzzle-action="next"${card ? ' aria-describedby="puzzle-placement-feedback"' : ' disabled'}>Next</button>` : `<button type="button" id="puzzle-finish" class="btn primary" data-puzzle-action="finish"${card ? ' aria-describedby="puzzle-placement-feedback"' : ' disabled'}>Finish</button>`}
      </div>
    </section>`;
  }

  function tray() {
    const cards = P.pool(S);
    if (!cards.length) return '';
    return `<section class="make-tray" aria-label="Cards for ${names[P.current(S)]}"><div class="make-card-pool" role="list">${cards.map(id => playCard(P.getCard(id))).join('')}</div></section>`;
  }

  const summaryLabel = card => card.art === 'doodle-output' ? 'The game’s guess'
    : card.role === 'output' ? card.short : card.caption;

  function assembled() {
    return `<section class="completed-system" aria-label="Completed five-part system">${P.slots.map(slot => {
      const card = P.getCard(S.placements[slot]);
      return `<div data-component="${slot}"><h3>${names[slot]}</h3><span class="assembled-art">${art(card, {compact: card.art !== 'doodle-output'})}</span><p>${esc(summaryLabel(card))}</p></div>`;
    }).join('')}</section>`;
  }

  function completion() {
    const problem = P.getProblem(S.problemId);
    const choiceCase = {quickdraw: 'kai', movies: 'mina', tictactoe: 'alex'}[problem.id];
    const statusMessage = exportMessage || (sessionOnly.has(problem.id) ? 'Available for this visit only.' : '');
    return `<div class="make-finish"><div id="make-confetti" aria-hidden="true"></div>
      <div class="completion-award" aria-hidden="true">${completionMedal({showLabel: false})}</div>
      <h1 id="puzzle-complete-heading" tabindex="-1">${problem.completedTitle}</h1>
      <div class="completed-example"><span class="completed-speaker"><span class="completed-person">${avatar(problem, true)}<strong>${esc(problem.person)}</strong></span></span>
        <section class="completed-result output-${outputSlug(problem)}" aria-labelledby="completed-output-heading">
          <h2 id="completed-output-heading" class="output-kind-label">${esc(problem.outputHeading)}</h2>${systemExample(problem, {full: true})}
          <p class="output-effect">${esc(problem.effect)}</p>
        </section>
      </div>${assembled()}
      <div class="completion-actions">
        <button type="button" id="puzzle-save-image" class="btn primary" data-puzzle-action="save-image"${statusMessage ? ' aria-describedby="puzzle-download-status"' : ''} ${exportBusy ? 'disabled' : ''}>${exportBusy ? 'Preparing download…' : 'Download system card'}</button>
        <p id="puzzle-download-status" class="saved-note" role="status"${statusMessage ? '' : ' hidden'}>${esc(statusMessage)}</p>
        <div class="completion-secondary">
          <button type="button" class="text-link" data-puzzle-action="replay">Replay request</button>${choiceCase ? `<a class="text-link" href="#choices/${choiceCase}">My Choices!</a>` : ''}
        </div>
      </div>
      ${problem.externalLink ? `<a class="quickdraw-link" href="${esc(problem.externalLink)}" target="_blank" rel="noopener">Play Google Quick, Draw! ↗</a>` : ''}
    </div>`;
  }

  function taskHeader(problem) {
    // Keep the chosen input in view when comparing models and outputs.
    const step = P.current(S);
    const role = step === 'context' ? 'output' : (step === 'model' || step === 'output') ? 'input' : null;
    const chosen = role && P.getCard(S.placements[role]);
    const preview = chosen ? `<span class="task-reference" data-reference="${role}">
      <strong>${names[role]}</strong>
      <span class="reference-art" role="img" aria-label="${esc(pieceLabel(chosen))}">
        ${chosen.art === 'movie-taste' ? filmStill(chosen.likedFilm.id) : art(chosen)}
      </span></span>` : '';
    return `<header class="request-to-handle">
      <span class="author-avatar">${avatar(problem)}</span>
      <div><h1>${esc(problem.title)}</h1><p><strong>${esc(problem.person)}</strong> asks, ${esc(problem.request)}</p></div>
      ${preview}
    </header>`;
  }

  function render() {
    if (S.stage === 'board') return requestBoard();
    const problem = P.getProblem(S.problemId);
    return `<div class="wrap puzzle-wrap make-request" data-puzzle-lab>
      ${S.stage === 'complete' ? completion() : `${taskHeader(problem)}<div class="make-workbench">${progress()}${activeArea()}</div><div class="request-reset"><button id="puzzle-reset" class="text-link" data-puzzle-action="reset">Reset</button></div>`}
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
    const keepPlayContext = () => {
      const heading = document.querySelector('.request-to-handle');
      if (!heading?.scrollIntoView) return false;
      const start = heading.getBoundingClientRect?.();
      const end = document.querySelector('.make-workbench')?.getBoundingClientRect?.();
      if (!start || !end || start.top < 0 || end.bottom > window.innerHeight) heading.scrollIntoView({block: 'start', behavior: 'instant'});
      return true;
    };
    if (reveal === 'top') {
      if (!(S.stage === 'play' && window.innerWidth <= 600 && keepPlayContext())) window.scrollTo?.({top: 0, left: 0, behavior: 'instant'});
    } else if (reveal === 'active' || reveal === 'feedback' || reveal === 'question') {
      const area = reveal === 'feedback' ? document.getElementById('puzzle-placement-feedback') : document.querySelector('.make-active');
      if (reveal === 'question' && window.innerWidth <= 600) {
        if (!keepPlayContext()) area?.scrollIntoView?.({block: 'nearest', behavior: 'instant'});
        return;
      }
      const rect = area?.getBoundingClientRect?.();
      if (!rect || !window.innerHeight || (rect.top >= 0 && rect.bottom <= window.innerHeight)) return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      area.scrollIntoView?.({block: 'nearest', behavior: reduced ? 'instant' : 'smooth'});
    }
  }


  function tryPiece(id) {
    const before = S;
    S = P.place(S, id);
    if (S === before) return;
    const placed = Boolean(S.placements[P.current(S)]) && !S.feedback;
    paint(placed ? S.step === 4 ? 'puzzle-finish' : 'puzzle-next' : 'puzzle-placement-feedback', placed ? 'active' : 'feedback');
  }

  function act(action, value) {
    exportMessage = '';
    if (action === 'card') { tryPiece(value); return; }
    if (action === 'save-image') { saveImage(); return; }
    celebratePending = false;
    const before = S;
    if (action === 'view') {
      S = P.openSaved(S, saved[value]);
    } else if (action === 'problem') S = P.chooseProblem(S, value);
    else if (action === 'reset' || action === 'replay') S = P.reset(S);
    else if (action === 'next' && S.step < 4) S = P.next(S);
    else if (action === 'finish' && S.step === 4) S = P.next(S);
    else if (action === 'back') S = P.back(S);
    else if (action === 'return') S = P.removeCurrent(S);
    else if (action === 'step') S = P.goTo(S, Number(value));
    if ((action === 'next' || action === 'finish') && !before.complete && S.complete) {
      const value = P.snapshot(S);
      if (value) {
        saved[value.problemId] = value;
        if (P.storeSnapshot(value, storage)) sessionOnly.delete(value.problemId);
        else sessionOnly.add(value.problemId);
        celebratePending = true;
      }
    }
    const reveal = S.stage === 'complete' || ['view', 'problem', 'reset', 'replay'].includes(action) ? 'top'
      : ['next', 'back', 'return', 'step'].includes(action) ? 'question' : null;
    const firstCard = S.stage === 'play' ? P.pool(S)[0] : null;
    paint(S.stage === 'play' ? firstCard ? 'puzzle-card-' + firstCard : S.step === 4 ? 'puzzle-finish' : 'puzzle-next' : S.stage === 'complete' ? 'puzzle-complete-heading' : null, reveal);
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

  async function drawImageContained(context, source, x, y, width, height, ratioHint) {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve; image.onerror = reject; image.src = source;
    });
    const ratio = ratioHint || image.naturalWidth / image.naturalHeight;
    const drawWidth = Math.min(width, height * ratio);
    const drawHeight = drawWidth / ratio;
    context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  }

  async function drawInlineSvg(context, markup, x, y, width, height) {
    const viewBox = markup.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    const source = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    await drawImageContained(context, source, x, y, width, height, viewBox[2] / viewBox[3]);
  }

  async function paintExportModel(context, card, x, y, width, height) {
    if (card.art === 'movie-model') {
      context.fillStyle = '#71568b';
      context.font = '650 18px ' + exportFont;
      context.fillText('Shared with Kiki', x + 4, y + 18);
      for (const [index, row] of card.rankedFilms.slice(0, 2).entries()) {
        context.fillStyle = index ? '#8b7a97' : '#4d32b6';
        context.font = '750 20px ' + exportFont;
        context.fillText(row.film.title, x + 4, y + 46 + index * 56);
        context.font = '18px ' + exportFont;
        wrapText(context, row.matchedTags.join(' · '), x + 4, y + 69 + index * 56, width - 8, 22);
      }
      return;
    }
    if (card.art === 'minimax') {
      const options = gameOptions(card);
      for (const [index, option] of options.entries()) {
        await drawInlineSvg(context, optionBoard(card, option), x + index * width / 2, y, width / 2 - 5, height - 35);
        context.fillStyle = option.outcome === 'O wins' ? '#4d32b6' : '#996472';
        context.font = '750 20px ' + exportFont;
        context.fillText(option.outcome, x + 21 + index * width / 2, y + height - 5);
      }
      return;
    }
    if (card.art === 'doodle-model') {
      for (const [index, candidate] of card.labelCandidates.entries()) {
        const cellWidth = width / card.labelCandidates.length;
        await drawInlineSvg(context, doodlePattern(candidate.pattern), x + index * cellWidth, y, cellWidth - 4, height - 50);
        context.fillStyle = index ? '#8b7a97' : '#4d32b6'; context.font = '650 18px ' + exportFont;
        wrapText(context, (index + 1) + '. ' + candidate.label, x + 3 + index * cellWidth, y + height - 30, cellWidth - 5, 23);
      }
      return;
    }
    const stages = [noisePattern(), outlinePattern(), null];
    for (let index = 0; index < stages.length; index++) {
      const cellWidth = width / 3;
      if (stages[index]) await drawInlineSvg(context, stages[index], x + index * cellWidth, y, cellWidth - 6, height - 45);
      else await drawImageContained(context, root.moonBicyclePrint, x + index * cellWidth, y, cellWidth - 6, height - 45);
      context.fillStyle = '#71568b'; context.font = '650 18px ' + exportFont;
      context.fillText(['Noise', 'Outline', 'Picture'][index], x + 8 + index * cellWidth, y + height - 10);
    }
  }

  async function paintExportArt(context, card, x, y, width, height) {
    if (['doodle-model', 'minimax', 'movie-model', 'image-model'].includes(card.art)) {
      await paintExportModel(context, card, x, y, width, height);
      return;
    }
    const filmKey = card.art === 'movie-taste' ? 'kiki' : card.art === 'movie-pick' ? 'totoro' : null;
    if (filmKey) {
      if (!root.filmStillsPrint?.[filmKey]) throw new Error('Embedded film still unavailable');
      await drawImageContained(context, root.filmStillsPrint[filmKey], x, y, width, height);
      return;
    }
    if (['moon-picture', 'art-wall'].includes(card.art)) {
      // The embedded copy is the same artwork as the page. A data URL also exports on file://.
      if (!root.moonBicyclePrint) throw new Error('Embedded illustration unavailable');
      await drawImageContained(context, root.moonBicyclePrint, x, y, width, height);
      return;
    }
    const pictures = art(card, {compact: true}).match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    if (pictures.length) {
      for (let index = 0; index < pictures.length; index++) {
        await drawInlineSvg(context, pictures[index], x + index * width / pictures.length, y,
          width / pictures.length, height);
      }
      return;
    }
    context.fillStyle = '#f3edf9'; context.strokeStyle = '#c6b3d8'; context.lineWidth = 2;
    context.beginPath(); context.roundRect(x + 10, y + 8, width - 20, height - 16, 12); context.fill(); context.stroke();
    context.fillStyle = '#a08bb5'; context.font = '750 42px ' + exportFont;
    context.fillText('Aa', x + width / 2 - 28, y + height / 2 + 14);
  }

  async function paintExportResult(context, problem, card) {
    const input = sourceCard(card, 'input');
    context.save();
    context.textAlign = 'center';
    for (const [index, part] of [input, card].entries()) {
      const centre = 950 + index * 390;
      context.fillStyle = '#087e69';
      context.font = '800 26px ' + exportFont;
      context.fillText(index ? 'Output' : 'Input', centre, 242);
      if (part.art === 'moon-prompt') {
        context.fillStyle = '#4d32b6';
        context.font = '700 26px ' + exportFont;
        wrapText(context, part.caption, centre, 337, 260, 38);
      } else {
        const film = problem.outputType === 'Recommendation';
        await paintExportArt(context, part, centre - 152, 260, 304, film ? 154 : 194);
        if (film) {
          const key = index ? part.film.id : part.likedFilm.id;
          context.fillStyle = '#3f3252';
          context.font = '650 23px ' + exportFont;
          context.fillText(filmStills[key].title, centre, 446);
        }
      }
    }
    context.fillStyle = '#4d32b6';
    context.font = '700 48px ' + exportFont;
    context.fillText('→', 1145, 366);
    context.restore();
  }

  async function saveImage() {
    if (exportBusy || !S.complete) return;
    const system = P.snapshot(S);
    const problem = P.getProblem(system.problemId);
    const output = P.getCard(system.placements.output);
    exportBusy = true; paint();
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 1120;
      const context = canvas.getContext('2d');
      context.fillStyle = '#fffdf9'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#3f3252'; context.font = '900 50px ' + exportFont;
      context.fillText(problem.title, 48, 78);
      context.font = '27px ' + exportFont; context.fillStyle = '#796786';
      wrapText(context, problem.brief, 48, 126, 1490, 35);

      context.fillStyle = '#f1e9fa'; context.strokeStyle = '#bba5cf'; context.lineWidth = 2;
      context.beginPath(); context.roundRect(48, 184, 1504, 304, 16); context.fill(); context.stroke();
      context.fillStyle = '#4d32b6'; context.font = '850 34px ' + exportFont;
      context.fillText(problem.outputHeading, 76, 235);
      context.fillStyle = '#3f3252'; context.font = '750 32px ' + exportFont;
      const resultText = output.caption;
      const afterResult = wrapText(context, resultText, 76, 286, 670, 42);
      context.fillStyle = '#71568b'; context.font = '26px ' + exportFont;
      wrapText(context, problem.effect, 76, Math.max(384, afterResult + 14), 680, 34);
      await paintExportResult(context, problem, output);

      for (let index = 0; index < P.slots.length; index++) {
        const slot = P.slots[index], card = P.getCard(system.placements[slot]);
        const x = 48 + index * 304, width = 288;
        context.fillStyle = '#fff'; context.strokeStyle = '#d6c9e2'; context.lineWidth = 2;
        context.beginPath(); context.roundRect(x, 518, width, 522, 14); context.fill(); context.stroke();
        context.fillStyle = '#775a91'; context.font = '750 25px ' + exportFont;
        wrapText(context, names[slot], x + 18, 560, width - 36, 33);
        await paintExportArt(context, card, x + 16, 628, width - 32, 144);
        context.fillStyle = '#3f3252'; context.font = '600 27px ' + exportFont;
        const afterCaption = wrapText(context, summaryLabel(card),
          x + 20, 818, width - 40, 36);
        const extra = card.capability || (card.details || []).join(' · ');
        if (extra) {
          context.fillStyle = '#8a7698'; context.font = '23px ' + exportFont;
          wrapText(context, extra, x + 20, Math.max(938, afterCaption + 12), width - 40, 30);
        }
      }
      context.fillStyle = '#8b7b95'; context.font = '24px ' + exportFont;
      context.fillText('AI Systems Lab · Completed system', 48, 1090);
      if (problem.outputType === 'Recommendation') {
        context.font = '16px ' + exportFont;
        context.fillText(filmStills.kiki.title + ' ' + filmStills.kiki.credit, 590, 1076);
        context.fillText(filmStills.totoro.title + ' ' + filmStills.totoro.credit, 590, 1100);
      }
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('No PNG produced');
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = system.problemId + '-ai-system.png'; document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (S.complete && S.problemId === system.problemId) exportMessage = 'PNG download started.';
    } catch (_) {
      if (S.complete && S.problemId === system.problemId) exportMessage = 'The download didn’t start. Try again.';
    } finally {
      exportBusy = false;
      if (S.complete && document.getElementById('puzzle-save-image')) {
        paint(S.problemId === system.problemId ? 'puzzle-save-image' : null);
      }
    }
  }

  function init(options) {
    ui = options;
    try { storage = window.localStorage; } catch (_) { storage = null; }
    saved = P.readSaved(storage);
    const app = document.getElementById('app');
    let pointerDrag = null;
    let ignoreClickUntil = 0;
    let lastDraggedId = null;
    const clearDrag = () => document.querySelectorAll('.drag-over, .piece-dragging').forEach(node => node.classList.remove('drag-over', 'piece-dragging'));
    const release = event => {
      const drag = pointerDrag; pointerDrag = null; clearDrag();
      if (!drag?.moved || S.stage !== 'play') return;
      ignoreClickUntil = performance.now() + 250;
      lastDraggedId = drag.id;
      if (document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-active-drop]')) tryPiece(drag.id);
    };
    app.addEventListener('click', event => {
      if (!event.target.closest('[data-puzzle-lab]')) return;
      const draggedPiece = event.target.closest('[data-drag-piece]');
      if (event.detail > 0 && performance.now() < ignoreClickUntil && draggedPiece?.dataset.dragPiece === lastDraggedId) return;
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
      pointerDrag.moved = true;
      pointerDrag.element.classList.add('piece-dragging');
      const target = app.querySelector('[data-active-drop]');
      target?.classList.toggle('drag-over', target.contains(document.elementFromPoint(event.clientX, event.clientY)));
    });
    window.addEventListener('pointerup', release);
    app.addEventListener('dragstart', event => {
      const piece = event.target.closest('[data-drag-piece]');
      if (!piece || S.stage !== 'play') return;
      event.dataTransfer.setData('text/plain', piece.dataset.dragPiece); event.dataTransfer.effectAllowed = 'move';
      piece.classList.add('piece-dragging');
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
      pointerDrag = null; lastDraggedId = id; ignoreClickUntil = performance.now() + 250; clearDrag(); tryPiece(id);
    });
    app.addEventListener('dragend', () => {
      pointerDrag = null;
      clearDrag();
    });
  }

  function teacherNotes() {
    return `<section class="panel review-wide"><h2>Four kinds of output</h2>
      <p>Students reconstruct one of four prepared AI systems through five choices: Objective, Input, AI model, Output, then Environment and context. Each step offers three shuffled cards of the same kind. Ask students which one fits the request and why. Each model card shows what the model takes in and what it produces. Clicking, tapping or dragging a correct card places the same complete card in the drop area. A wrong choice keeps the card order and gives a short hint. Next advances after confirmation. The fifth card also stays visible until Finish shows and saves the completed system. Definitions and extra model detail are available on demand.</p>
      <ol><li><strong>Prediction:</strong> The stroke-pattern diagram illustrates ranking possible labels, with Bicycle ahead of Clock and Cat. It shows no confidence numbers and is not Google’s actual internal ranking. “Bicycle!” is the example guess. The external link opens Google’s actual Quick, Draw! game.</li>
      <li><strong>Decision:</strong> local game-tree search evaluates legal moves and the opponent’s best reply. Compare O at top right (O wins immediately) with O at middle right (X can win at top right). The actual output uses the search’s best move. “O may win” predicts an outcome without choosing a move.</li>
      <li><strong>Recommendation:</strong> the local catalogue excludes the already-liked Kiki’s Delivery Service, then counts shared tags. My Neighbor Totoro shares Animated and Studio Ghibli (2); Toy Story shares Animated (1). The actual suggestion is the highest-ranked unseen film. Mina chooses whether to watch it; autoplay is a deliberate action distractor.</li>
      <li><strong>Content:</strong> the text-to-image diffusion illustration shows noise, an emerging outline and the original Moon-bicycle picture, guided by the prompt. These are prepared teaching stages, not recorded denoising steps from an online model. Compare a new picture with the doodle recogniser’s label guess.</li></ol>
      <p>The Output step gives the course definition. Ask students to compare their finished systems, then introduce the four output types from slide 20.</p>
      <p>The movie ranking and game-tree search run locally on the supplied small catalogue and board. Doodle recognition and diffusion are illustrative prepared examples; this page does not call Google’s recogniser or an image generator, and it does not train a model. The Moon illustration is an original teaching asset. The film task uses official Studio Ghibli stills to make the two films recognisable; the recommendation does not start playback. Saved five-part snapshots, keyboard/tap/drag controls, safe placed-card actions, replay and reduced-motion behaviour remain. PNG export includes the result and five chosen pieces, including when opened offline.</p>
      <p class="film-source-notes">${Object.values(filmStills).map(film => `<a href="${film.url}" target="_blank" rel="noopener">${esc(film.title)}</a> — ${esc(film.credit)}`).join('<br>')}</p>
      <a class="btn primary" href="#puzzle">Open Request board</a></section>`;
  }

  function showBoard() {
    celebratePending = false;
    saved = {...saved, ...P.readSaved(storage)};
    S = P.requestBoard();
    exportMessage = '';
  }

  root.PuzzleLab = {init, render, afterRender, showBoard, teacherNotes, isPlaying: () => S.stage === 'play', isBoard: () => S.stage === 'board'};
})(window);
