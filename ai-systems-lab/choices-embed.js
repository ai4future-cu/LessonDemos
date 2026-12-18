(function () {
  'use strict';
  // When keyboard play replaces a scene, read the next question and keep Tab in the game.
  let keyboardPlay = false;
  document.addEventListener('keydown', () => { keyboardPlay = true; }, true);
  document.addEventListener('pointerdown', () => { keyboardPlay = false; }, true);
  function focusNextScene(event) {
    if (!keyboardPlay) return;
    const deck = event.target.closest('.game-deck');
    if (!deck) return;
    const previous = document.activeElement;
    requestAnimationFrame(() => {
      if (previous !== document.body && previous.getClientRects().length) return;
      const question = [...deck.querySelectorAll('.scene-title')].find(el => el.getClientRects().length);
      if (question) {
        question.tabIndex = -1;
        question.focus({preventScroll: true});
      }
    });
  }
  document.addEventListener('change', focusNextScene);
  document.addEventListener('reset', focusNextScene);
  const embedded = new URLSearchParams(location.search).get('embedded') === '1' && window.parent !== window;
  if (!embedded) return; // Standalone navigation and all experiments stay native.

  const CHANNEL = 'ai-systems-lab:choices:v1';
  const cases = new Set(['film', 'kai', 'mina', 'alex']);
  const fileMode = location.protocol === 'file:';
  const parentOrigin = location.origin;
  const targetOrigin = fileMode ? '*' : parentOrigin;
  const main = document.getElementById('choices-lab');
  let measurementPending = false;
  document.documentElement.classList.add('choices-embedded');

  function send(message) {
    window.parent.postMessage({channel: CHANNEL, ...message}, targetOrigin);
  }

  function measure() {
    if (measurementPending) return;
    measurementPending = true;
    requestAnimationFrame(() => {
      measurementPending = false;
      // Do not use documentElement.scrollHeight: it cannot shrink below the
      // previous iframe viewport. Embedded body has no viewport minimum.
      const height = Math.max(
        document.body.getBoundingClientRect().height,
        main.getBoundingClientRect().bottom + window.scrollY
      );
      send({type: 'height', height: Math.max(1, Math.ceil(height) + 1)});
    });
  }

  window.addEventListener('message', event => {
    const allowedOrigin = fileMode ? event.origin === 'null' || event.origin === 'file://' : event.origin === parentOrigin;
    if (event.source !== window.parent || !allowedOrigin) return;
    const message = event.data;
    if (!message || message.channel !== CHANNEL || message.type !== 'sync' || !cases.has(message.case)) return;
    if (location.hash !== '#' + message.case) {
      // The parent already owns this history step. Replace, never push, here.
      location.replace('#' + message.case);
    }
    measure();
  });

  main.addEventListener('click', event => {
    const link = event.target.closest('.case-switch a[href]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const value = link.getAttribute('href').slice(1);
    if (!cases.has(value)) return;
    event.preventDefault();
    send({type: 'navigate', case: value});
  });

  for (const type of ['input', 'change', 'toggle', 'reset', 'load']) {
    document.addEventListener(type, measure, true);
  }
  window.addEventListener('resize', measure);
  window.addEventListener('hashchange', measure);
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    observer.observe(main);
  }
  document.fonts?.ready.then(measure).catch(() => {});
  send({type: 'ready'});
  measure();
})();
