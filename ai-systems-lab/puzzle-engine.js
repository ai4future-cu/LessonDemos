(function (root) {
  'use strict';

  const slots = ['objective', 'input', 'model', 'output', 'context'];
  const currentBoard = [
    'O', 'O', '',
    'X', 'X', '',
    'X', '', ''
  ];
  const winningLines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  // Search alternating turns. A quicker win scores more for the player moving.
  function searchMoves(board, player) {
    const options = [];
    const opponent = player === 'O' ? 'X' : 'O';
    for (const [moveIndex, cell] of board.entries()) {
      if (cell) continue;
      const nextBoard = board.slice();
      nextBoard[moveIndex] = player;
      const won = winningLines.some(line => line.every(index => nextBoard[index] === player));
      const spaces = nextBoard.filter(mark => !mark).length;
      const reply = !won && spaces ? searchMoves(nextBoard, opponent)[0] : null;
      const score = won ? spaces + 1 : -(reply?.score ?? 0);
      const outcome = won ? player + ' wins' : reply?.outcome || 'Draw';
      options.push({moveIndex, board: nextBoard, outcome, score, replyIndex: reply?.moveIndex ?? null});
    }
    return options.sort((first, second) => second.score - first.score);
  }
  const moveOptions = searchMoves(currentBoard, 'O');
  const winningMove = moveOptions[0];

  const filmCatalogue = [
    {id: 'kiki', title: 'Kiki’s Delivery Service', tags: ['Animated', 'Studio Ghibli']},
    {id: 'toy-story', title: 'Toy Story', tags: ['Animated', 'Pixar']},
    {id: 'totoro', title: 'My Neighbor Totoro', tags: ['Animated', 'Studio Ghibli']}
  ];

  function rankSimilarFilms(likedId, catalogue) {
    const liked = catalogue.find(film => film.id === likedId);
    if (!liked) return [];
    const likedTags = new Set(liked.tags);
    return catalogue
      .filter(film => film.id !== likedId)
      .map(film => {
        const matchedTags = [...new Set(film.tags)].filter(tag => likedTags.has(tag));
        return {film, matchedTags, score: matchedTags.length};
      })
      .sort((first, second) => second.score - first.score);
  }

  const likedFilm = filmCatalogue[0];
  const rankedFilms = rankSimilarFilms(likedFilm.id, filmCatalogue);
  const suggestedFilm = rankedFilms[0].film;
  const cards = [
    {
      id: 'doodle-goal', role: 'objective', task: 'quickdraw', art: 'doodle-goal',
      caption: 'Recognise what Kai is drawing.', short: 'Recognise the drawing'
    },
    {
      id: 'doodle-strokes', role: 'input', task: 'quickdraw', art: 'doodle-input',
      caption: 'Kai’s drawing strokes', short: 'Drawing strokes'
    },
    {
      id: 'doodle-recogniser', role: 'model', task: 'quickdraw', art: 'doodle-model',
      caption: 'Doodle recogniser', capability: 'Scores possible labels from stroke patterns', short: 'Doodle recogniser',
      // Example labels for the classroom diagram; these are not recogniser scores.
      labelCandidates: [
        {label: 'Bicycle', pattern: 'bicycle'},
        {label: 'Clock', pattern: 'clock'},
        {label: 'Cat', pattern: 'cat'}
      ]
    },
    {
      id: 'bicycle-guess', role: 'output', task: 'quickdraw', art: 'doodle-output',
      caption: 'Bicycle!', short: 'Bicycle!'
    },
    {
      id: 'quickdraw-screen', role: 'context', task: 'quickdraw', art: 'doodle-game',
      caption: 'Kai playing Quick, Draw!', short: 'Kai’s game screen'
    },
    {
      id: 'classifier', role: 'model', task: 'pet-photos', art: 'classifier',
      caption: 'Cat/dog classifier', capability: 'Pet photo → animal label', short: 'Cat/dog classifier'
    },
    {
      id: 'move-goal', role: 'objective', task: 'tictactoe', art: 'move-goal',
      caption: 'Win the game for O.', short: 'Win for O'
    },
    {
      id: 'game-board', role: 'input', task: 'tictactoe', art: 'game-board', board: currentBoard,
      caption: 'The board on O’s turn', short: 'Current board',
      accessible: 'O’s turn. Top row: O, O, empty. Middle: X, X, empty. Bottom: X, empty, empty.'
    },
    {
      id: 'minimax', role: 'model', task: 'tictactoe', art: 'minimax',
      caption: 'Game tree search', capability: 'Tests legal moves and the other player’s replies',
      short: 'Game tree search', moveOptions
    },
    {
      id: 'winning-move', role: 'output', task: 'tictactoe', art: 'winning-move',
      board: winningMove.board, moveIndex: winningMove.moveIndex,
      caption: 'Place O in the top-right square', short: 'Play O at top right'
    },
    {
      id: 'game-screen', role: 'context', task: 'tictactoe', art: 'game-screen',
      caption: 'Alex’s tic-tac-toe game', short: 'Game screen'
    },
    {
      id: 'win-guess', role: 'output', task: 'tictactoe', art: 'win-guess',
      caption: 'O may win', short: 'O may win'
    },
    {
      id: 'movie-goal', role: 'objective', task: 'movies', art: 'movie-goal',
      caption: 'Suggest a film Mina would like.', short: 'Suggest a film'
    },
    {
      id: 'movie-taste', role: 'input', task: 'movies', art: 'movie-taste',
      caption: 'Mina’s liked film and the catalogue', likedFilm, catalogue: filmCatalogue,
      short: 'Likes and catalogue'
    },
    {
      id: 'movie-model', role: 'model', task: 'movies', art: 'movie-model',
      caption: 'Film recommender', capability: 'Finds the film with the most matching tags', short: 'Film recommender', rankedFilms
    },
    {
      id: 'film-suggestion', role: 'output', task: 'movies', art: 'movie-pick',
      film: suggestedFilm, caption: 'Try ' + suggestedFilm.title, short: 'Try ' + suggestedFilm.title
    },
    {
      id: 'movie-app', role: 'context', task: 'movies', art: 'movie-app',
      caption: 'Mina browsing a film app', short: 'Film app'
    },
    {
      id: 'autoplay-film', role: 'output', task: 'movies', art: 'movie-app',
      caption: 'Play ' + suggestedFilm.title + ' now', short: 'Play the film now'
    },
    {
      id: 'image-goal', role: 'objective', task: 'image', art: 'image-goal',
      caption: 'Make a picture from Sam’s idea.', short: 'Make a picture'
    },
    {
      id: 'moon-prompt', role: 'input', task: 'image', art: 'moon-prompt',
      caption: 'Draw a bicycle on the Moon.', short: 'Sam’s text prompt'
    },
    {
      id: 'image-model', role: 'model', task: 'image', art: 'image-model',
      caption: 'Text-to-image diffusion model', capability: 'Refines noise into an image using the prompt', short: 'Diffusion model'
    },
    {
      id: 'moon-picture', role: 'output', task: 'image', art: 'moon-picture',
      src: 'assets/moon-bicycle.jpg', caption: 'A bicycle on the Moon', short: 'Moon bicycle picture',
      accessible: 'An illustration of a bicycle on the Moon'
    },
    {
      id: 'art-wall', role: 'context', task: 'image', art: 'art-wall',
      caption: 'Sam’s class art wall', short: 'Class art wall'
    }
  ];

  // The four output definitions use the wording on slide 20, “What Is an Output?”
  const problems = [
    {
      id: 'quickdraw', person: 'Kai', portrait: 'kai', title: 'Guess a doodle',
      request: '“Can the computer guess what I’m drawing?”',
      completedTitle: 'You have completed the doodle recogniser!',
      outputHeading: 'The computer’s guess',
      outputType: 'Prediction', outputDefinition: 'an estimate of something unknown, now or in the future',
      effect: 'The game guesses what Kai is drawing.',
      externalLink: 'https://quickdraw.withgoogle.com/',
      expected: {
        objective: 'doodle-goal', input: 'doodle-strokes', model: 'doodle-recogniser',
        output: 'bicycle-guess', context: 'quickdraw-screen'
      },
      distractors: {
        objective: ['bicycle-guess', 'image-goal'],
        input: ['bicycle-guess', 'moon-prompt'],
        model: ['bicycle-guess', 'classifier'],
        output: ['quickdraw-screen', 'moon-picture'],
        context: ['art-wall', 'moon-picture']
      },
      hints: {
        input: 'What does Kai send into the game while drawing?',
        inputResult: 'The guess comes later. What does Kai draw?',
        model: 'Which model scores object labels using Kai’s strokes?',
        output: 'Which card guesses what Kai is drawing?',
        context: 'Where does Kai see the game’s guess?'
      },
      outputMistake: {card: 'moon-picture', hint: 'Kai supplied a drawing. Which card guesses what it shows?'}
    },
    {
      id: 'tictactoe', person: 'Alex', portrait: 'alex', title: 'Play the winning move',
      request: '“It’s O’s turn. Can the computer play a winning move?”',
      completedTitle: 'You have completed the tic-tac-toe player!',
      outputHeading: 'The computer’s move',
      outputType: 'Decision', outputDefinition: 'an action selected for the system, a person or another device to carry out',
      effect: 'The game places O. Three in a row!',
      expected: {
        objective: 'move-goal', input: 'game-board', model: 'minimax',
        output: 'winning-move', context: 'game-screen'
      },
      distractors: {
        objective: ['win-guess', 'doodle-goal'],
        input: ['winning-move', 'doodle-strokes'],
        model: ['game-screen', 'movie-model'],
        output: ['win-guess', 'quickdraw-screen'],
        context: ['quickdraw-screen', 'win-guess']
      },
      hints: {
        input: 'What shows the squares O can still play in?',
        inputResult: 'That move comes later. What does the board look like now?',
        model: 'Which model tries legal moves and checks how X can reply?',
        output: 'Which card chooses a square for O?',
        context: 'Where does Alex see the computer play O?'
      },
      outputMistake: {card: 'win-guess', hint: '“O may win” leaves the board as it is. Which square does the system choose?'}
    },
    {
      id: 'movies', person: 'Mina', portrait: 'mina', title: 'Find a film to watch',
      request: '“I liked Kiki’s Delivery Service. What could I watch next?”',
      completedTitle: 'You have completed the film recommender!',
      outputHeading: 'The system recommends',
      outputType: 'Recommendation', outputDefinition: 'a suggested option or action',
      effect: 'Mina chooses whether to watch it.',
      expected: {
        objective: 'movie-goal', input: 'movie-taste', model: 'movie-model',
        output: 'film-suggestion', context: 'movie-app'
      },
      distractors: {
        objective: ['film-suggestion', 'image-goal'],
        input: ['film-suggestion', 'moon-prompt'],
        model: ['movie-app', 'doodle-recogniser'],
        output: ['autoplay-film', 'art-wall'],
        context: ['game-screen', 'autoplay-film']
      },
      hints: {
        input: 'Which card shows the film Mina liked and the films on offer?',
        inputResult: 'That film was suggested to Mina. Which film did she like first?',
        model: 'Which model ranks films by the tags they share with Mina’s liked film?',
        output: 'Which card suggests a film Mina could watch?',
        context: 'Where does Mina see her film suggestion?'
      },
      outputMistake: {card: 'autoplay-film', hint: 'Mina wants to choose. Which card suggests a film?'}
    },
    {
      id: 'image', person: 'Sam', portrait: 'sam', title: 'Draw a bicycle on the Moon',
      request: '“Can you turn my idea into a picture for the class art wall?”',
      completedTitle: 'You have completed the image generator!',
      outputHeading: 'The picture the system made',
      outputType: 'Content', outputDefinition: 'generated text, images, sound or video',
      effect: 'Sam can put the new picture on the class art wall.',
      expected: {
        objective: 'image-goal', input: 'moon-prompt', model: 'image-model',
        output: 'moon-picture', context: 'art-wall'
      },
      distractors: {
        objective: ['moon-picture', 'doodle-goal'],
        input: ['image-model', 'doodle-strokes'],
        model: ['moon-picture', 'doodle-recogniser'],
        output: ['art-wall', 'bicycle-guess'],
        context: ['quickdraw-screen', 'doodle-strokes']
      },
      hints: {
        input: 'Which card tells the system what Sam wants to see?',
        model: 'Which model uses Sam’s words to turn noise into a picture?',
        output: 'Which card shows the picture Sam asked for?',
        context: 'Where will the class see Sam’s picture?'
      },
      outputMistake: {card: 'bicycle-guess', hint: 'Sam asked for a picture. Which card shows one?'}
    }
  ];

  const snapshotVersion = 1;
  const storagePrefix = 'ai-system-make-v13:';
  const getCard = id => cards.find(card => card.id === id);
  const getProblem = id => problems.find(problem => problem.id === id);

  function shuffle(values, rng = Math.random, avoid = []) {
    const order = [...values];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let rotations = 0;
    while (rotations < order.length && order.length > 1 &&
      ((order.length > 2 && order.join() === values.join()) || order.join() === avoid.join())) {
      order.push(order.shift());
      rotations++;
    }
    return order;
  }

  function create() {
    return {
      problemId: null,
      stage: 'board',
      step: 0,
      order: [],
      placements: Object.fromEntries(slots.map(slot => [slot, null])),
      selected: null,
      feedback: '',
      complete: false
    };
  }

  function chooseProblem(state, id, rng = Math.random) {
    const problem = getProblem(id);
    if (!problem) return state;
    const previous = state.problemId === id ? state.order : [];
    const oldPositions = previous.slice(0, 3).map((hand, i) => hand.indexOf(problem.expected[slots[i]]));
    const first = shuffle([0, 1, 2], rng, oldPositions);
    const last = shuffle([0, 1, 2], rng);
    if (last[0] === first[2]) last.push(last.shift());
    const positions = [...first, ...last];
    // Deal each hand once so hints, Back and Change never move a card under a learner's finger.
    const order = slots.map((slot, index) => {
      const hand = shuffle(problem.distractors[slot], rng);
      hand.splice(positions[index], 0, problem.expected[slot]);
      return hand;
    });
    return {...create(), problemId: id, stage: 'play', order};
  }

  const current = state => slots[state.step];
  function pool(state) {
    if (state.stage !== 'play' || state.placements[current(state)]) return [];
    const used = Object.values(state.placements);
    return state.order[state.step].filter(id => !used.includes(id));
  }
  const filled = state => Object.values(state.placements).filter(Boolean).length;
  const validSystem = (problem, placements) => Boolean(problem && placements &&
    slots.every(slot => placements[slot] === problem.expected[slot]));

  function hint(state, card) {
    const slot = current(state);
    const problem = getProblem(state.problemId);
    if (slot === 'objective') return card.role === 'output'
      ? 'That is a result. What should the system do?'
      : 'Choose the goal for this request.';
    if (slot === 'input' && card.id === problem.expected.output) return problem.hints.inputResult;
    if (slot === 'input' && card.id === problem.expected.model) return 'That is the model. What information goes into it?';
    if (slot === 'model' && card.id === problem.expected.context) return 'That shows where it is used. Which model does the work?';
    if (slot === 'model' && card.id === problem.expected.output) return 'That is the result. Which model worked it out?';
    if (slot === 'output' && card.id === problem.expected.context) return 'That is where the result is used. What did the system produce?';
    if (slot === 'output' && card.id === problem.outputMistake?.card) return problem.outputMistake.hint;
    return problem.hints[slot];
  }

  function place(state, id) {
    if (!pool(state).includes(id)) return state;
    const problem = getProblem(state.problemId);
    const slot = current(state);
    if (id !== problem.expected[slot]) {
      return {...state, selected: id, feedback: hint(state, getCard(id))};
    }
    return {...state, placements: {...state.placements, [slot]: id}, selected: null, feedback: ''};
  }

  function next(state) {
    if (state.stage !== 'play' || !state.placements[current(state)]) return state;
    if (state.step === slots.length - 1) {
      if (!validSystem(getProblem(state.problemId), state.placements)) return state;
      return {...state, stage: 'complete', complete: true, selected: null, feedback: ''};
    }
    return goTo(state, state.step + 1);
  }

  function goTo(state, step) {
    if (state.stage !== 'play' || !Number.isInteger(step) || step < 0 || step >= slots.length) return state;
    const firstEmpty = slots.findIndex(slot => !state.placements[slot]);
    if (firstEmpty >= 0 && step > firstEmpty) return state;
    return {...state, step, selected: null, feedback: ''};
  }

  function back(state) {
    return state.stage === 'play' && state.step > 0 ? goTo(state, state.step - 1) : state;
  }

  function removeCurrent(state) {
    const slot = current(state);
    if (state.stage !== 'play' || !state.placements[slot]) return state;
    return {...state, placements: {...state.placements, [slot]: null}, selected: null, feedback: ''};
  }

  function reset(state, rng = Math.random) {
    return state.problemId ? chooseProblem(state, state.problemId, rng) : create();
  }

  function snapshot(state) {
    const problem = getProblem(state.problemId);
    if (!state.complete || !validSystem(problem, state.placements)) return null;
    return {version: snapshotVersion, problemId: problem.id, placements: {...state.placements}};
  }

  function validateSnapshot(value, expectedId) {
    if (!value || value.version !== snapshotVersion || value.problemId !== expectedId) return null;
    const problem = getProblem(expectedId);
    if (!validSystem(problem, value.placements)) return null;
    return {version: snapshotVersion, problemId: expectedId,
      placements: Object.fromEntries(slots.map(slot => [slot, value.placements[slot]]))};
  }

  function readSaved(storage) {
    const saved = {};
    for (const problem of problems) {
      try {
        const raw = storage?.getItem(storagePrefix + problem.id);
        if (!raw) continue;
        const value = validateSnapshot(JSON.parse(raw), problem.id);
        if (value) saved[problem.id] = value;
      } catch (_) {
        // A corrupt record or blocked storage must not hide the other requests.
      }
    }
    return saved;
  }

  function storeSnapshot(value, storage) {
    const valid = value && validateSnapshot(value, value.problemId);
    if (!valid) return false;
    try {
      if (!storage) return false;
      storage.setItem(storagePrefix + valid.problemId, JSON.stringify(valid));
      return true;
    } catch (_) {
      return false;
    }
  }

  function openSaved(state, value) {
    const valid = value && validateSnapshot(value, value.problemId);
    if (!valid) return state;
    return {...create(), problemId: valid.problemId, stage: 'complete', step: 4,
      placements: {...valid.placements}, complete: true};
  }

  root.PuzzleEngine = {
    slots, cards, problems, getCard, getProblem, rankSimilarFilms, shuffle, create, chooseProblem,
    current, pool, filled, place, next, goTo, back, removeCurrent, reset,
    snapshot, validateSnapshot, readSaved, storeSnapshot, openSaved, storagePrefix,
    requestBoard: () => create()
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PuzzleEngine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
