(function (root) {
  'use strict';

  const slots = ['objective', 'input', 'model', 'output', 'context'];
  const cards = [
  {
    "id": "purpose",
    "role": "objective",
    "task": "announcement",
    "caption": "Help classmates read the announcement.",
    "short": "Read the announcement",
    "art": "target"
  },
  {
    "id": "announcement",
    "role": "input",
    "task": "announcement",
    "caption": "The announcement",
    "short": "School audio",
    "art": "audio",
    "audio": "assets/school-announcement-v1.wav",
    "waveform": [
      6,
      26,
      22,
      3,
      5,
      6,
      31,
      30,
      9,
      3,
      22,
      32,
      20,
      12,
      26,
      25,
      20,
      16,
      10,
      7,
      7,
      13,
      31,
      24,
      20,
      18,
      12,
      10,
      14,
      10,
      7,
      7,
      5,
      5,
      4,
      3
    ]
  },
  {
    "id": "recogniser",
    "role": "model",
    "task": "announcement",
    "caption": "Speech recogniser",
    "capability": "Sound → words",
    "short": "Sound → words",
    "art": "recogniser"
  },
  {
    "id": "captions",
    "role": "output",
    "task": "announcement",
    "caption": "The trip is on Friday.",
    "short": "Friday caption",
    "art": "text"
  },
  {
    "id": "classroom",
    "role": "context",
    "task": "announcement",
    "caption": "Classmates reading",
    "short": "Classroom captions",
    "art": "classroom"
  },
  {
    "id": "sign-goal",
    "role": "objective",
    "task": "sign",
    "caption": "Translate the sign into English.",
    "short": "Understand the sign",
    "art": "sign-goal"
  },
  {
    "id": "sign-photo",
    "role": "input",
    "task": "sign",
    "caption": "Station sign photo",
    "accessible": "Cropped Hong Kong station sign showing 出口",
    "sourceText": "出口",
    "sourceLanguage": "zh-Hant-HK",
    "short": "出口 sign photo",
    "art": "sign-photo"
  },
  {
    "id": "translator",
    "role": "model",
    "task": "sign",
    "caption": "Image translator",
    "capability": "Sign → English",
    "short": "Sign → translation",
    "art": "translator"
  },
  {
    "id": "translation",
    "role": "output",
    "task": "sign",
    "caption": "EXIT",
    "short": "EXIT",
    "art": "translation"
  },
  {
    "id": "station",
    "role": "context",
    "task": "sign",
    "caption": "Alex at the Hong Kong station",
    "short": "Station translation",
    "art": "station"
  },
  {
    "id": "pet-goal",
    "role": "objective",
    "task": "pets",
    "caption": "Organise pet photos by animal.",
    "short": "Organise pet photos",
    "art": "pet-goal"
  },
  {
    "id": "pet-photos",
    "role": "input",
    "task": "pets",
    "caption": "Pet photos",
    "short": "Unlabelled photos",
    "art": "pet-photos"
  },
  {
    "id": "classifier",
    "role": "model",
    "task": "pets",
    "caption": "Cat/dog classifier",
    "capability": "Photos → Cat / Dog",
    "short": "Photos → Cat / Dog",
    "art": "classifier"
  },
  {
    "id": "pet-labels",
    "role": "output",
    "task": "pets",
    "caption": "Cat and Dog labels",
    "short": "Labelled photos",
    "art": "pet-labels"
  },
  {
    "id": "album",
    "role": "context",
    "task": "pets",
    "caption": "Staff organising the album",
    "short": "Shelter photo album",
    "art": "album"
  },
  {
    "id": "doodle-goal",
    "role": "objective",
    "task": "quickdraw",
    "caption": "Recognise what Kai is drawing.",
    "short": "Recognise the drawing",
    "art": "doodle-goal"
  },
  {
    "id": "doodle-strokes",
    "role": "input",
    "task": "quickdraw",
    "caption": "Kai’s drawing strokes",
    "short": "Drawing strokes",
    "art": "doodle-input"
  },
  {
    "id": "doodle-recogniser",
    "role": "model",
    "task": "quickdraw",
    "caption": "Doodle recogniser",
    "capability": "Trained on doodles",
    "short": "Doodle recogniser",
    "art": "doodle-model"
  },
  {
    "id": "bicycle-guess",
    "role": "output",
    "task": "quickdraw",
    "caption": "Bicycle!",
    "short": "Bicycle!",
    "art": "doodle-output"
  },
  {
    "id": "quickdraw-screen",
    "role": "context",
    "task": "quickdraw",
    "caption": "Kai playing Quick, Draw!",
    "short": "Kai’s game screen",
    "art": "doodle-game"
  }
];
  const problems = [
  {
    "id": "announcement",
    "person": "Sam",
    "title": "Caption the announcement",
    "request": "“I can’t hear the announcement. I need to read it.”",
    "completedTitle": "You have completed the announcement captioner!",
    "expected": {
      "objective": "purpose",
      "input": "announcement",
      "model": "recogniser",
      "output": "captions",
      "context": "classroom"
    },
    "decoys": [
      "classifier",
      "sign-photo"
    ]
  },
  {
    "id": "sign",
    "person": "Alex",
    "title": "Translate a station sign",
    "request": "“What does ‘出口’ mean in English?”",
    "completedTitle": "You have completed the sign translator!",
    "expected": {
      "objective": "sign-goal",
      "input": "sign-photo",
      "model": "translator",
      "output": "translation",
      "context": "station"
    },
    "decoys": [
      "classifier",
      "announcement"
    ]
  },
  {
    "id": "pets",
    "person": "Shelter team",
    "title": "Sort the shelter photos",
    "request": "“Our pet photos are mixed up. Sort them by animal.”",
    "completedTitle": "You have completed the shelter photo sorter!",
    "expected": {
      "objective": "pet-goal",
      "input": "pet-photos",
      "model": "classifier",
      "output": "pet-labels",
      "context": "album"
    },
    "decoys": [
      "recogniser",
      "translation"
    ]
  },
  {
    "id": "quickdraw",
    "person": "Kai",
    "title": "Guess a doodle",
    "request": "“Can Quick, Draw! guess what I’m drawing?”",
    "completedTitle": "You have completed the doodle recogniser!",
    "expected": {
      "objective": "doodle-goal",
      "input": "doodle-strokes",
      "model": "doodle-recogniser",
      "output": "bicycle-guess",
      "context": "quickdraw-screen"
    },
    "decoys": [
      "classifier",
      "captions"
    ]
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
    return {
      ...create(), problemId: id, stage: 'play',
      order: shuffle([...Object.values(problem.expected), ...problem.decoys], rng,
        state.problemId === id ? state.order : [])
    };
  }

  const current = state => slots[state.step];
  const pool = state => state.order.filter(id => !Object.values(state.placements).includes(id));
  const filled = state => Object.values(state.placements).filter(Boolean).length;
  const validSystem = (problem, placements) => Boolean(problem && placements &&
    slots.every(slot => placements[slot] === problem.expected[slot]));

  function hint(state, card) {
    const slot = current(state);
    const task = state.problemId;
    if (slot === 'objective') return card.role === 'output'
      ? 'That is a result. What should the system do?'
      : 'Choose the goal for this request.';
    if (slot === 'input') return {
      announcement: 'What sound does the system receive?',
      sign: 'What does Alex give the system to translate?',
      pets: 'For this task, which photos need labels?',
      quickdraw: 'What does Kai send into the game while drawing?'
    }[task];
    if (slot === 'model') return {
      announcement: 'This task needs sound turned into words.',
      sign: 'This task needs a sign translated into English.',
      pets: 'This task needs pet photos classified by animal.',
      quickdraw: 'This task needs a recogniser trained on doodles.'
    }[task];
    if (slot === 'output') return 'Choose the result this system produces.';
    return 'Choose where and how people use this system.';
  }

  function place(state, id) {
    if (state.stage !== 'play' || !state.order.includes(id)) return state;
    const problem = getProblem(state.problemId);
    const slot = current(state);
    if (id !== problem.expected[slot]) {
      return {...state, selected: id, feedback: hint(state, getCard(id))};
    }
    const placements = {...state.placements, [slot]: id};
    const complete = state.step === slots.length - 1 && validSystem(problem, placements);
    return {
      ...state, placements, selected: null, feedback: '', complete,
      stage: complete ? 'complete' : 'play'
    };
  }

  function next(state) {
    if (state.stage !== 'play' || state.step >= slots.length - 1 || !state.placements[current(state)]) return state;
    return {...state, step: state.step + 1, selected: null, feedback: ''};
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
    if (state.stage !== 'play') return state;
    return {...state, placements: {...state.placements, [current(state)]: null}, selected: null, feedback: ''};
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
    slots, cards, problems, getCard, getProblem, shuffle, create, chooseProblem,
    current, pool, filled, place, next, goTo, back, removeCurrent, reset,
    snapshot, validateSnapshot, readSaved, storeSnapshot, openSaved, storagePrefix,
    requestBoard: () => create()
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PuzzleEngine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
