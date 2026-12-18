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
      caption: 'Guess what a drawing shows.', short: 'Recognise the drawing'
    },
    {
      id: 'doodle-strokes', role: 'input', task: 'quickdraw', art: 'doodle-input',
      caption: 'The lines in the drawing', short: 'Drawing strokes'
    },
    {
      id: 'doodle-recogniser', role: 'model', task: 'quickdraw', art: 'doodle-model',
      caption: 'Drawing recogniser', short: 'Drawing recogniser',
      capability: 'Uses lines to guess what a sketch shows.',
      detail: 'The model compares stroke patterns and picks the most likely label.',
      // Example labels for the classroom diagram, not recogniser scores.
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
      caption: 'A player in a drawing game', short: 'Drawing game'
    },
    {
      id: 'classifier', role: 'model', task: 'pet-photos', art: 'classifier',
      caption: 'Pet classifier', short: 'Pet classifier',
      capability: 'Labels a photo as a cat or dog.',
      detail: 'The model compares features in a pet photo to choose between two labels.'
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
      caption: 'Game search model', short: 'Game search model', moveOptions,
      capability: 'Tests possible moves and picks the best one.',
      detail: 'Minimax checks each move for O and how X could reply.'
    },
    {
      id: 'winning-move', role: 'output', task: 'tictactoe', art: 'winning-move',
      board: winningMove.board, moveIndex: winningMove.moveIndex,
      caption: 'Place O at the top right', short: 'Play O at top right'
    },
    {
      id: 'game-screen', role: 'context', task: 'tictactoe', art: 'game-screen',
      caption: 'A player in a tic-tac-toe game', short: 'Tic-tac-toe game'
    },
    {
      id: 'movie-goal', role: 'objective', task: 'movies', art: 'movie-goal',
      caption: 'Suggest a similar film.', short: 'Suggest a film'
    },
    {
      id: 'movie-taste', role: 'input', task: 'movies', art: 'movie-taste',
      caption: 'A favourite film and a film list', likedFilm, catalogue: filmCatalogue,
      short: 'Liked film and film list'
    },
    {
      id: 'movie-model', role: 'model', task: 'movies', art: 'movie-model',
      caption: 'Film matcher', short: 'Film matcher', rankedFilms,
      capability: 'Compares film tags to find a similar film.',
      detail: 'The model compares each film’s tags with the tags of the film Mina liked.'
    },
    {
      id: 'film-suggestion', role: 'output', task: 'movies', art: 'movie-pick',
      film: suggestedFilm, caption: 'Try ' + suggestedFilm.title, short: 'Try ' + suggestedFilm.title
    },
    {
      id: 'movie-app', role: 'context', task: 'movies', art: 'movie-app',
      caption: 'A viewer browsing a film app', short: 'Film app'
    },
    {
      id: 'image-goal', role: 'objective', task: 'image', art: 'image-goal',
      caption: 'Make a picture from words.', short: 'Make a picture'
    },
    {
      id: 'moon-prompt', role: 'input', task: 'image', art: 'moon-prompt',
      caption: 'Draw a bicycle on the Moon.', short: 'Written request'
    },
    {
      id: 'image-model', role: 'model', task: 'image', art: 'image-model',
      caption: 'Text-to-image model', short: 'Text-to-image model',
      capability: 'Creates a picture from a written description.',
      detail: 'A diffusion model uses the words to turn random dots into a picture, step by step.'
    },
    {
      id: 'moon-picture', role: 'output', task: 'image', art: 'moon-picture',
      src: 'assets/moon-bicycle.jpg', caption: 'A bicycle on the Moon', short: 'Moon bicycle picture',
      accessible: 'An illustration of a bicycle on the Moon'
    },
    {
      id: 'art-wall', role: 'context', task: 'image', art: 'art-wall',
      caption: 'A class viewing its art wall', short: 'Class art wall'
    },

    // Near misses use the same subject but change the goal, omit a clue or give a different result.
    {
      id: 'copy-goal', role: 'objective', task: 'quickdraw', art: 'copy-goal',
      caption: 'Copy an existing drawing.'
    },
    {
      id: 'line-colour', role: 'input', task: 'quickdraw', art: 'line-colour',
      caption: 'The colour of the lines'
    },
    {
      id: 'drawing-copy', role: 'output', task: 'quickdraw', art: 'doodle-input',
      caption: 'A copy of the sketch'
    },
    {
      id: 'win-predictor', role: 'model', task: 'tictactoe', art: 'win-predictor',
      caption: 'Win predictor', capability: 'Looks at the board to guess who will win.'
    },
    {
      id: 'popular-films', role: 'model', task: 'movies', art: 'popular-films',
      caption: 'Film popularity ranker', capability: 'Puts the most watched film first.'
    },
    {
      id: 'winner-goal', role: 'objective', task: 'tictactoe', art: 'winner-goal',
      caption: 'Predict who will win.'
    },
    {
      id: 'turn-only', role: 'input', task: 'tictactoe', art: 'win-guess',
      caption: '“It’s O’s turn.”'
    },
    {
      id: 'empty-board', role: 'input', task: 'tictactoe', art: 'game-board',
      board: Array(9).fill(''), caption: 'An empty board'
    },
    {
      id: 'win-guess', role: 'output', task: 'tictactoe', art: 'win-guess',
      caption: 'O may win', short: 'O may win'
    },
    {
      id: 'corner-move', role: 'output', task: 'tictactoe', art: 'game-board',
      board: moveOptions.find(option => option.moveIndex === 8).board, moveIndex: 8,
      caption: 'Place O at the bottom right'
    },
    {
      id: 'popular-goal', role: 'objective', task: 'movies', art: 'popular-goal',
      caption: 'Suggest the most popular film.'
    },
    {
      id: 'film-views', role: 'input', task: 'movies', art: 'film-views',
      caption: 'Views per film'
    },
    {
      id: 'autoplay-film', role: 'output', task: 'movies', art: 'movie-app',
      caption: 'Play ' + suggestedFilm.title + ' now', short: 'Play the film now'
    },
    {
      id: 'repeat-film', role: 'output', task: 'movies', art: 'movie-taste',
      caption: 'Watch the same film again'
    },
    {
      id: 'describe-goal', role: 'objective', task: 'image', art: 'describe-goal',
      caption: 'Describe a picture in words.'
    },
    {
      id: 'partial-prompt', role: 'input', task: 'image', art: 'moon-prompt',
      caption: 'Draw a bicycle.'
    }
  ];

  // Each step pairs its two alternatives with feedback for that particular choice.
  // The four output definitions use the wording on slide 20, “What Is an Output?”
  const problems = [
    {
      id: 'quickdraw', person: 'Kai', portrait: 'kai', title: 'Doodle Predictor',
      brief: 'Build an AI system to predict what Kai’s sketch shows.',
      request: '“Can the game guess what I’m drawing?”',
      questions: {
        objective: 'What should the game do for Kai?',
        input: 'What shows the shape of Kai’s doodle?',
        model: 'Which model can name a drawing?',
        output: 'What guess should Kai see?',
        context: 'Where does Kai see the guess?'
      },
      completedTitle: 'You built a Doodle Predictor!',
      outputHeading: 'The computer’s guess',
      outputType: 'Prediction', outputDefinition: 'an estimate of something unknown, now or in the future',
      effect: 'Kai sees the guess in the drawing game.',
      externalLink: 'https://quickdraw.withgoogle.com/',
      expected: {
        objective: 'doodle-goal', input: 'doodle-strokes', model: 'doodle-recogniser',
        output: 'bicycle-guess', context: 'quickdraw-screen'
      },
      hints: {
        objective: {
          'copy-goal': 'Copying the lines won’t tell Kai what they show.',
          'image-goal': 'Kai has already drawn the picture. What should the game guess?'
        },
        input: {
          'line-colour': 'A clock and a bicycle can be the same colour.',
          'moon-prompt': 'Those words ask for a new drawing. What did Kai draw?'
        },
        model: {
          classifier: 'This model can only guess cat or dog.',
          'image-model': 'This model needs words. Kai gave it lines.'
        },
        output: {
          'drawing-copy': 'That repeats the drawing. What object does it show?',
          'moon-picture': 'That is a new picture. Kai wants a guess.'
        },
        context: {
          'art-wall': 'An art wall displays pictures. Where can Kai play?',
          'game-screen': 'This game uses Xs and Os. Which game uses drawings?'
        }
      }
    },
    {
      id: 'tictactoe', person: 'Alex', portrait: 'alex', title: 'Tic-Tac-Toe Player',
      brief: 'Build an AI system to help Alex win at tic-tac-toe.',
      request: '“I’m playing O. Can the computer win this turn?”',
      questions: {
        objective: 'What should the computer do for Alex?',
        input: 'What does it need to see before it plays?',
        model: 'Which model can choose a move?',
        output: 'Which move wins for O?',
        context: 'Where does Alex see the move?'
      },
      completedTitle: 'You built a Tic-Tac-Toe Player!',
      outputHeading: 'The computer’s move',
      outputType: 'Decision', outputDefinition: 'an action selected for the system, a person or another device to carry out',
      effect: 'The game places O. Three in a row!',
      expected: {
        objective: 'move-goal', input: 'game-board', model: 'minimax',
        output: 'winning-move', context: 'game-screen'
      },
      hints: {
        objective: {
          'winner-goal': 'Predicting a winner leaves the board unchanged.',
          'doodle-goal': 'Alex needs the computer to play a move on the board.'
        },
        input: {
          'turn-only': 'It’s O’s turn, but which squares are empty?',
          'empty-board': 'Alex has already played. Where are the Xs and Os now?'
        },
        model: {
          'doodle-recogniser': 'Reading an O is different from choosing where to place it.',
          'win-predictor': 'It guesses who will win. Alex needs it to make a move.'
        },
        output: {
          'win-guess': '“O may win” leaves the board unchanged. Which square wins?',
          'corner-move': 'Count the Os. Which move makes three in a row?'
        },
        context: {
          'quickdraw-screen': 'This game guesses drawings. Where can Alex place an O?',
          'movie-app': 'A film app plays videos. Where does the board change?'
        }
      }
    },
    {
      id: 'movies', person: 'Mina', portrait: 'mina', title: 'Film Recommender',
      brief: 'Build an AI system to recommend a film like Mina’s favourite.',
      request: '“I loved Kiki’s Delivery Service. Can I try a similar film?”',
      questions: {
        objective: 'What does Mina want the app to do?',
        input: 'What helps the app find a similar film?',
        model: 'Which model can find a similar film?',
        output: 'Which suggestion lets Mina decide?',
        context: 'Where does Mina choose a film?'
      },
      completedTitle: 'You built a Film Recommender!',
      outputHeading: 'The system recommends',
      outputType: 'Recommendation', outputDefinition: 'a suggested option or action',
      effect: 'Mina chooses whether to watch it.',
      expected: {
        objective: 'movie-goal', input: 'movie-taste', model: 'movie-model',
        output: 'film-suggestion', context: 'movie-app'
      },
      hints: {
        objective: {
          'popular-goal': 'A popular film might be very different from the one Mina liked.',
          'image-goal': 'Mina wants to choose a film that already exists.'
        },
        input: {
          'film-views': 'View counts show what is popular. What did Mina like?',
          'moon-prompt': 'These words describe a picture. Which film did Mina enjoy?'
        },
        model: {
          'popular-films': 'Lots of views tell us a film is popular. Is it like Mina’s favourite?',
          'image-model': 'This model makes new pictures. Which model compares films?'
        },
        output: {
          'autoplay-film': 'This starts the film. Mina wants to choose for herself.',
          'repeat-film': 'Mina has seen this film. Find a different one like it.'
        },
        context: {
          'game-screen': 'Mina wants to browse films. This screen shows a board game.',
          'art-wall': 'An art wall shows pictures. Where can Mina choose a film?'
        }
      }
    },
    {
      id: 'image', person: 'Sam', portrait: 'sam', title: 'Picture Generator',
      brief: 'Build an AI system to turn Sam’s words into a picture.',
      request: '“Can you draw a bicycle on the Moon for our class art wall?”',
      questions: {
        objective: 'What does Sam want the system to do?',
        input: 'Which card gives the full request?',
        model: 'Which model can draw from words?',
        output: 'Which result matches Sam’s request?',
        context: 'Where will the class see the picture?'
      },
      completedTitle: 'You built a Picture Generator!',
      outputHeading: 'The picture the system made',
      outputType: 'Content', outputDefinition: 'generated text, images, sound or video',
      effect: 'Sam can put the new picture on the class art wall.',
      expected: {
        objective: 'image-goal', input: 'moon-prompt', model: 'image-model',
        output: 'moon-picture', context: 'art-wall'
      },
      hints: {
        objective: {
          'doodle-goal': 'Sam has words and needs a new picture.',
          'describe-goal': 'That turns pictures into words. Which way does Sam need?'
        },
        input: {
          'partial-prompt': 'Where does Sam want the bicycle to be?',
          'doodle-strokes': 'These lines show a bicycle. What words describe the whole scene?'
        },
        model: {
          'doodle-recogniser': 'This model names a drawing. What can make a new one?',
          classifier: 'This model labels pet photos. Which model can draw from words?'
        },
        output: {
          'bicycle-guess': 'That is a word. Sam needs a picture to display.',
          'drawing-copy': 'The bicycle is there. Where is the Moon?'
        },
        context: {
          'quickdraw-screen': 'This player is drawing. Where will the class see Sam’s picture?',
          'movie-app': 'This app shows films. Where does the class display art?'
        }
      }
    }
  ].map(problem => ({
    ...problem,
    distractors: Object.fromEntries(slots.map(slot => [slot, Object.keys(problem.hints[slot])]))
  }));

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

  function place(state, id) {
    if (!pool(state).includes(id)) return state;
    const problem = getProblem(state.problemId);
    const slot = current(state);
    if (id !== problem.expected[slot]) {
      return {...state, selected: id, feedback: problem.hints[slot][id]};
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
