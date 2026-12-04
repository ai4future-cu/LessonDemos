(function (root) {
  'use strict';
  const CHANNEL = 'ai-systems-lab:choices:v1';
  const cases = new Set(['film', 'kai', 'mina', 'alex']);
  const host = document.getElementById('choices-host');
  const frame = document.getElementById('choices-frame');
  const childURL = new URL('my-choices.html?embedded=1&v=choices-cards-1', location.href);
  const fileMode = childURL.protocol === 'file:';
  const childOrigin = childURL.origin;
  const targetOrigin = fileMode ? '*' : childOrigin;
  let currentCase = 'film';
  let loaded = false;
  let active = false;

  function sync() {
    if (!loaded || !frame.contentWindow) return;
    frame.contentWindow.postMessage({channel: CHANNEL, type: 'sync', case: currentCase}, targetOrigin);
  }

  function show(requestedCase) {
    currentCase = cases.has(requestedCase) ? requestedCase : 'film';
    const tab = document.querySelector('[data-nav="choices"]');
    if (tab) tab.setAttribute('href', '#choices/' + currentCase);
    active = true;
    host.hidden = false;
    if (!loaded) {
      loaded = true;
      const url = new URL(childURL);
      url.hash = currentCase;
      // Replace the iframe's initial about:blank entry; case navigation belongs
      // to the parent router, so Back never encounters a duplicate child step.
      try { frame.contentWindow.location.replace(url.href); }
      catch (_) { frame.src = url.href; }
    } else sync();
  }

  function hide() {
    active = false;
    host.hidden = true;
  }

  frame.addEventListener('load', sync);
  root.addEventListener('message', event => {
    const allowedOrigin = fileMode ? event.origin === 'null' || event.origin === 'file://' : event.origin === childOrigin;
    if (event.source !== frame.contentWindow || !allowedOrigin) return;
    const message = event.data;
    if (!message || message.channel !== CHANNEL) return;
    if (message.type === 'ready') {
      sync();
    } else if (message.type === 'height') {
      if (!active || !Number.isFinite(message.height) || message.height < 1 || message.height > 100000) return;
      frame.style.height = Math.ceil(message.height) + 'px';
      host.dataset.ready = 'true';
    } else if (message.type === 'navigate' && active && cases.has(message.case)) {
      if (message.case === currentCase) { sync(); return; }
      // One case click creates exactly one parent hash-history entry.
      location.hash = 'choices/' + message.case;
    }
  });

  root.ChoicesLab = {show, hide};
})(window);
