/* Classroom engines: small, inspectable computations. No network or generative model. */
(function (root) {
  'use strict';
  const pets = [
    { id: 'mimi', name: 'Mimi', label: 'cat', kind: 'cat', caption: 'Pointed ears, short muzzle, clear whiskers', features: [.95, .15, 1] },
    { id: 'spot', name: 'Spot', label: 'dog', kind: 'dog', caption: 'Floppy ears, long muzzle, fewer whiskers', features: [.10, .90, .10] },
    { id: 'snow', name: 'Snow', label: 'dog', kind: 'husky', caption: 'This dog has pointed ears too', features: [.90, .75, .10] },
    { id: 'bean', name: 'Bean', label: 'cat', kind: 'fold', caption: 'This cat has folded ears', features: [.10, .20, 1] }
  ];
  const references = [
    {id:'ref-cat-a',name:'Cat example A',label:'cat',kind:'cat',features:[.90,.10,1]},
    {id:'ref-dog-a',name:'Dog example A',label:'dog',kind:'dog',features:[.08,.92,.08]},
    {id:'ref-dog-b',name:'Dog example B',label:'dog',kind:'husky',features:[.82,.70,.15]},
    {id:'ref-cat-b',name:'Cat example B',label:'cat',kind:'fold',features:[.18,.12,.95]}
  ];
  const training = { narrow: references.slice(0,2), varied: references };
  const holdout = {id:'jet',name:'Jet',label:'dog',kind:'husky',caption:'A different animal with pointed ears',features:[.92,.72,.08]};
  function petInfer(pet, data = 'narrow') {
    const examples = Array.isArray(data) ? data : training[data];
    const distances = examples.map(p => ({
      id: p.id, name: p.name, label: p.label,
      distance: Math.sqrt(p.features.reduce((sum, x, i) => sum + [1, 1.2, .2][i] * (x - pet.features[i]) ** 2, 0))
    })).sort((a, b) => a.distance - b.distance);
    return { label: distances[0].label, nearest: distances[0], distances };
  }
  function petRun(config, data = 'narrow', samples = pets) {
    const errors = [];
    if (!['sort','count'].includes(config.goal)) errors.push('Choose an objective for the system.');
    if (!['photos','names','private'].includes(config.input)) errors.push('Choose what information the system will receive.');
    if (!['vision','text'].includes(config.model)) errors.push('Choose a model.');
    if (!['labels','counts'].includes(config.output)) errors.push('Choose an output.');
    if (!['suggest','auto'].includes(config.control)) errors.push('Choose what the system is allowed to do.');
    if (Array.isArray(data) && !data.length) errors.push('Add at least one labelled example to the model.');
    if (config.input === 'names') errors.push('Animal names alone cannot establish the category of the pictured animal. This task needs information from the pictures.');
    if (config.model === 'text' && config.input !== 'names') errors.push('The text model cannot directly process these pictures. Change the model or redesign the input-processing steps.');
    if (config.goal === 'sort' && config.output !== 'labels') errors.push('This task needs individual labels. Totals do not tell volunteers where each picture belongs.');
    if (config.goal === 'count' && config.output !== 'counts') errors.push('This task needs category totals. Add a counting step after producing the labels.');
    if (errors.length) return { errors, rows: [] };
    const rows = samples.map(p => ({ ...p, truth:p.label, ...petInfer(p, data) }));
    return { errors, rows, correct: rows.filter(p => p.label === p.truth).length,
      extraData: config.input === 'private', counts: { cat: rows.filter(p => p.label === 'cat').length, dog: rows.filter(p => p.label === 'dog').length } };
  }
  const books = [
    { id: 'postcards', title: 'Space Postcards', english: 'Space Postcards', topic: 'space', level: 1, minutes: 12, popularity: 42, stock: 1, color: '#086f77', mark: '✦' },
    { id: 'mars', title: 'Build a Mars Base', english: 'Build a Mars Base', topic: 'space', level: 3, minutes: 50, popularity: 98, stock: 2, color: '#7547ad', mark: '◒' },
    { id: 'moon', title: 'The Moon Mystery', english: 'The Moon Mystery', topic: 'space', level: 2, minutes: 20, popularity: 75, stock: 0, color: '#2a4c96', mark: '☽' },
    { id: 'seeds', title: 'The Secret of Seeds', english: 'The Secret of Seeds', topic: 'nature', level: 1, minutes: 10, popularity: 30, stock: 2, color: '#397951', mark: '❋' },
    { id: 'dinosaur', title: 'Dinosaur Detectives', english: 'Dinosaur Detectives', topic: 'dinosaur', level: 1, minutes: 15, popularity: 85, stock: 1, color: '#bd4935', mark: '✺' },
    { id: 'ocean', title: 'Ocean Atlas', english: 'Ocean Atlas', topic: 'ocean', level: 2, minutes: 25, popularity: 65, stock: 1, color: '#2573a2', mark: '≈' }
  ];
  const scenarios = [
    { id: 'mina', name: 'Mina', topic: 'space', level: 1, minutes: 15, permission: 'choice', quote: 'I want an easy book about space. I only have 15 minutes. Please give me some options; I want to choose for myself.', short: 'Wants to choose', avatar: 'M', color: '#e7ddff' },
    { id: 'leo', name: 'Leo', topic: 'space', level: 1, minutes: 15, permission: 'auto', quote: 'I am in a hurry. Please reserve an easy space book I can read in 15 minutes. I want to be able to cancel it later.', short: 'Authorised auto-reservation', avatar: 'L', color: '#cff1e7' },
    { id: 'june', name: 'June', topic: 'nature', level: 1, minutes: 15, permission: 'choice', quote: 'I want to learn about plants. Please suggest an easy nature book and let me choose.', short: 'Try another interest', avatar: 'J', color: '#ffe5d4' },
    { id: 'noah', name: 'Noah', topic: 'space', level: 2, minutes: 25, permission: 'choice', quote: 'I would like a space book. Intermediate level is fine, and I have 25 minutes. Is a copy available?', short: 'Check availability', avatar: 'N', color: '#dbe8ff' }
  ];
  const exampleSets = {
    biased: [
      { reader: 'Space · Easy', topic: 'space', level: 1, book: 'mars' },
      { reader: 'Nature · Easy', topic: 'nature', level: 1, book: 'dinosaur' },
      { reader: 'Ocean · Intermediate', topic: 'ocean', level: 2, book: 'mars' },
      { reader: 'Space · Intermediate', topic: 'space', level: 2, book: 'mars' }
    ],
    balanced: [
      { reader: 'Space · Easy', topic: 'space', level: 1, book: 'postcards' },
      { reader: 'Nature · Easy', topic: 'nature', level: 1, book: 'seeds' },
      { reader: 'Ocean · Intermediate', topic: 'ocean', level: 2, book: 'ocean' },
      { reader: 'Space · Intermediate', topic: 'space', level: 2, book: 'moon' }
    ]
  };
  function libraryRun(config, scenarioId) {
    const reader = scenarios.find(s => s.id === scenarioId) || scenarios[0];
    const errors=[];
    if(!['popular','fit','imitate'].includes(config.goal)) errors.push('Choose an objective or an example-based approach.');
    if(config.goal==='imitate' && Array.isArray(config.customExamples) && !config.customExamples.length) errors.push('Add a past recommendation example before using this model.');
    if(errors.length)return {reader,errors,ranked:[],checks:[]};
    const pool = books.filter(b => !config.inputs.stock || b.stock > 0);
    const examples = Array.isArray(config.customExamples) ? config.customExamples : exampleSets[config.examples || 'biased'];
    let matching = null;
    if (config.goal === 'imitate') {
      matching = examples.map((e, index) => ({ ...e, index, distance: (config.inputs.request && e.topic !== reader.topic ? 4 : 0) + (config.inputs.level ? Math.abs(e.level - reader.level) : 0) }))
        .filter(e => pool.some(b => b.id === e.book)).sort((a, b) => a.distance - b.distance || a.index - b.index);
    }
    const ranked = pool.map(book => {
      const reasons = [];
      let score = 0;
      if (config.goal === 'popular') {
        score = book.popularity / 10;
        reasons.push(`Popularity ${book.popularity}; score ${score.toFixed(1)} points`);
        if (config.inputs.request && book.topic !== reader.topic) { score -= 20; reasons.push('Topic does not match: −20 points'); }
        if (config.inputs.level && (book.level > reader.level || book.minutes > reader.minutes)) { score -= 20; reasons.push('Level or time exceeds the request: −20 points'); }
      } else if (config.goal === 'fit') {
        if (config.inputs.request) { const v = book.topic === reader.topic ? 8 : -8; score += v; reasons.push(`Topic ${v > 0 ? 'matches' : 'does not match'}, ${v > 0 ? '+' : ''}${v}`); }
        if (config.inputs.level) {
          const levelScore = book.level <= reader.level ? 4 : -8;
          const timeScore = book.minutes <= reader.minutes ? 2 : -6;
          score += levelScore + timeScore;
          reasons.push(`Level ${levelScore > 0 ? '+' : ''}${levelScore}, Time ${timeScore > 0 ? '+' : ''}${timeScore}`);
        }
        score += book.popularity / 1000;
        reasons.push('Popularity breaks close ties');
      } else {
        const best = matching.find(e => e.book === book.id);
        score = best ? 20 - best.distance * 3 - best.index * .01 : -5 + book.popularity / 1000;
        reasons.push(best ? `Closest example: ${best.reader} → ${book.title}` : 'No directly matched example; a fallback candidate');
      }
      return { ...book, score, reasons };
    }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    const top = ranked[0];
    const checks = [];
    if (top) {
      checks.push({ id: 'topic', pass: top.topic === reader.topic, label: 'First choice matches the interest', detail: top.topic === reader.topic ? 'Topic matches' : 'The topic does not match the current request' });
      checks.push({ id: 'level', pass: top.level <= reader.level && top.minutes <= reader.minutes, label: 'Level and time fit', detail: `${['', 'Easy', 'Intermediate', 'Advanced'][top.level]} · ${top.minutes} min` });
      checks.push({ id: 'stock', pass: top.stock > 0, label: 'A copy was available before the action', detail: top.stock > 0 ? `Copies available before acting: ${top.stock}` : 'No copies available. A recommendation does not guarantee availability.' });
    }
    checks.push({ id: 'permission', pass: reader.permission === 'auto' || config.action !== 'auto', label: 'Action respects the reader’s authorisation', detail: reader.permission === 'auto' ? 'The reader authorised automatic reservation; confirmation is also allowed' : config.action === 'auto' ? 'The reader wanted to choose, but the system acted automatically' : 'The reader still has a choice before a reservation is made' });
    checks.push({ id: 'override', pass: !!config.override, label: 'The reader can choose again or cancel', detail: config.override ? 'Controls to choose again or cancel are available' : 'No controls to choose again or cancel are provided' });
    return { errors:[], reader, ranked, top, checks, matching, quality: checks.filter(c => ['topic','level','stock'].includes(c.id)).every(c => c.pass), agency: checks.filter(c => ['permission','override'].includes(c.id)).every(c => c.pass) };
  }
  const api = { pets, training, holdout, petInfer, petRun, books, scenarios, exampleSets, libraryRun };
  root.LabEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
