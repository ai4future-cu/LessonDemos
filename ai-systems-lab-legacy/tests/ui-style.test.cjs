const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');
const { chromium } = require('playwright');

const repo = path.resolve(__dirname, '../..');
const local = relativePath => pathToFileURL(path.join(repo, relativePath)).href;

async function textStyle(locator) {
  return locator.evaluate(el => {
    const s = getComputedStyle(el);
    const keys = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color',
      'webkitTextStrokeWidth', 'webkitTextStrokeColor', 'paintOrder', 'textShadow'];
    return Object.fromEntries(keys.map(key => [key, s[key]]));
  });
}

test('ELIZA and both AI Systems Lab entry points share the classroom heading', async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const context = await browser.newContext({ offline: true, reducedMotion: 'reduce' });
    const reference = await context.newPage();
    const lab = await context.newPage();
    const standalone = await context.newPage();
    await reference.goto(local('eliza/index.html'));
    await reference.locator('#explained-tab').click();
    await reference.locator('#explained-panel').waitFor();
    await standalone.goto(local('ai-systems-lab/my-choices.html'));
    for (const width of [320, 468, 800, 1280]) {
      const viewport = { width, height: 850 };
      await Promise.all([reference, lab, standalone].map(page => page.setViewportSize(viewport)));
      const title = await textStyle(reference.locator('.page-heading .lab-title'));
      const subtitle = await textStyle(reference.locator('.page-heading .lab-subtitle'));
      const accent = await textStyle(reference.locator('.page-heading .lab-title-accent'));
      assert.equal(title.color, 'rgb(77, 50, 182)');
      assert.equal(accent.color, 'rgb(16, 157, 143)');
      assert.equal(title.fontWeight, '900');
      assert.ok(Math.abs(parseFloat(title.fontSize) - Math.max(43.2, Math.min(width * .075, 76))) < .02);
      assert.equal(title.webkitTextStrokeWidth, '2px');
      assert.equal(title.webkitTextStrokeColor, 'rgb(255, 255, 255)');
      assert.match(title.paintOrder, /^stroke/);
      assert.equal(title.textShadow, 'rgb(255, 255, 255) 3px 4px 0px, rgba(33, 27, 50, 0.2) 6px 8px 0px');
      assert.equal(subtitle.fontSize, '16px');
      assert.equal(subtitle.fontWeight, '550');
      assert.equal(subtitle.textShadow, 'none');
      await lab.goto('about:blank');
      await lab.goto(local('ai-systems-lab/index.html') + '#puzzle');
      await lab.locator('#request-board-title').waitFor();
      async function check(page, headerSelector) {
        const header = page.locator(headerSelector);
        assert.deepEqual(await textStyle(header.locator('.lab-title')), title);
        assert.deepEqual(await textStyle(header.locator('.lab-subtitle')), subtitle);
        assert.deepEqual(await textStyle(header.locator('.lab-title-accent')), accent);
        const [t, s, nav] = await Promise.all(['.lab-title', '.lab-subtitle', 'nav'].map(sel => header.locator(sel).boundingBox()));
        assert.ok(t && s && nav && s.y >= t.y + t.height - 1 && nav.y >= s.y + s.height + 1, 'Title, subtitle and tabs form one stack');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      }
      await check(lab, '.topbar');
      await check(standalone, '.page-header');
      await lab.locator('#puzzle-request-quickdraw').click();
      await lab.locator('#puzzle-question').waitFor();
      await check(lab, '.topbar');
      assert.equal(await lab.locator('#puzzle-board').count(), 0);
      await lab.locator('[data-nav=puzzle]').click();
      await lab.locator('#request-board-title').waitFor();
      await lab.locator('[data-nav=choices]').click();
      const embedded = lab.frameLocator('#choices-frame');
      await embedded.locator('#panel-film').waitFor();
      assert.equal(await embedded.locator('.page-header').isVisible(), false);
      await check(lab, '.topbar');
    }
  } finally {
    await browser.close();
  }
});

test('a completed poster holds its layout and a saved system has five separate cards', async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    for (const width of [320, 468, 800, 1280]) {
      const context = await browser.newContext({ offline: true, viewport: { width, height: 850 } });
      const page = await context.newPage();
      await page.goto(local('ai-systems-lab/index.html') + '#puzzle');
      const posters = page.locator('.request-card');
      await posters.first().waitFor();
      async function dimensions() {
        return posters.evaluateAll(cards => cards.map(card => {
          const rect = card.getBoundingClientRect();
          return [rect.width, rect.height, ...['.request-card-heading', '.request-brief', '.example-pair', '.request-footer'].map(
            sel => card.querySelector(sel).getBoundingClientRect().top - rect.top)];
        }));
      }
      assert.equal(await page.locator('.course-subtitle').innerText(), 'Build an AI system to solve everyday problems.');
      assert.deepEqual(await posters.locator('.request-card-heading strong').allTextContents(),
        ['Doodle Predictor', 'Tic-Tac-Toe Player', 'Film Recommender', 'Picture Generator']);
      assert.ok((await posters.locator('.request-brief').allTextContents()).every(text => /^Build an AI system to /.test(text)));
      assert.deepEqual(await posters.locator('.example-label').allTextContents(), Array(4).fill(['Input', 'Output']).flat());
      assert.equal(await posters.locator('.example-arrow').count(), 4);
      const before = await dimensions();
      const posterStyle = el => {
        const style = getComputedStyle(el);
        return {background: style.backgroundColor, border: style.borderTopColor};
      };
      const openPoster = await posters.first().evaluate(posterStyle);
      await page.evaluate(() => {
        const engine = window.PuzzleEngine;
        for (const problem of engine.problems) {
          const record = engine.snapshot({ complete: true, problemId: problem.id, placements: problem.expected });
          if (!engine.storeSnapshot(record, localStorage)) throw new Error('Could not create saved system for test');
        }
      });
      await page.reload();
      await page.locator('.request-completed').first().waitFor();
      assert.equal(await page.locator('.request-completed').count(), before.length);
      assert.deepEqual(await dimensions(), before);
      const completedPoster = await posters.first().evaluate(posterStyle);
      assert.equal(completedPoster.background, openPoster.background);
      assert.notEqual(completedPoster.border, openPoster.border);
      assert.ok(await posters.evaluateAll(cards => cards.every(card => {
        const poster = card.getBoundingClientRect();
        const badge = card.querySelector('.request-award').getBoundingClientRect();
        return badge.width >= 24 && badge.left - poster.left < 20 && badge.top - poster.top < 20;
      })));
      assert.equal(await page.getByRole('button', { name: /Completed/i }).count(), before.length);
      await page.locator('#puzzle-request-quickdraw').click();
      const parts = page.locator('.completed-system [data-component]');
      assert.deepEqual(await parts.locator('h3').allTextContents(),
        ['Objective', 'Input', 'AI model', 'Output', 'Environment and context']);
      assert.ok(await parts.evaluateAll(es => es.every(e => {
        const style = getComputedStyle(e);
        return parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none' &&
          style.backgroundColor !== 'rgba(0, 0, 0, 0)' && e.querySelector('.assembled-art') && e.querySelector('p');
      })));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.equal(await page.locator('#puzzle-board').count(), 0);
      await page.locator('[data-nav=puzzle]').click();
      await page.locator('#request-board-title').waitFor();
      await page.locator('#puzzle-request-movies').click();
      assert.equal(await page.locator('#completed-output-heading').innerText(), 'The system recommends');
      const model = await page.locator('.completed-system [data-component=model]').innerText();
      for (const tag of ['Kiki', 'Animated', 'Studio Ghibli']) assert.ok(model.includes(tag));
      const download = page.getByRole('button', {name: 'Download system card'});
      const replay = page.getByRole('button', {name: 'Replay request'});
      const choices = page.locator('.completion-secondary a[href="#choices/mina"]');
      const [primary, secondaryOne, secondaryTwo] = await Promise.all([download, replay, choices].map(el => el.boundingBox()));
      assert.ok(secondaryOne.y >= primary.y + primary.height);
      assert.ok(Math.abs(secondaryOne.y - secondaryTwo.y) < 1);
      await choices.click();
      await page.frameLocator('#choices-frame').locator('#panel-mina').waitFor();
      await page.locator('[data-nav=puzzle]').click();
      await page.locator('#request-board-title').waitFor();
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test('three-card steps support retry, undo and explicit keyboard completion across all four requests', async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const context = await browser.newContext({ offline: true, reducedMotion: 'reduce', viewport: { width: 1200, height: 900 } });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(local('ai-systems-lab/index.html') + '#puzzle');
    const { missions, slots, cards, prefix } = await page.evaluate(() => {
      const p = window.PuzzleEngine;
      return { missions: p.problems.map(({ id, expected }) => ({ id, expected })), slots: p.slots,
        cards: Object.fromEntries(p.cards.map(card => [card.id, { role: card.role, task: card.task }])), prefix: p.storagePrefix };
    });
    assert.equal(missions.length * slots.length, 20);
    const tray = page.locator('.make-card-pool [data-puzzle-action=card]');
    const feedback = page.locator('#puzzle-placement-feedback[role=status]');
    const readOrder = () => tray.evaluateAll(buttons => buttons.map(b => b.dataset.value));
    for (const mission of missions) {
      const key = prefix + mission.id;
      let firstStepOptions;
      await page.locator('#puzzle-request-' + mission.id).click();
      for (const slot of slots) {
        const correct = mission.expected[slot], ids = await readOrder();
        assert.match(await page.locator('.question-prompt').innerText(), /\?$/);
        if (['model', 'output', 'context'].includes(slot)) {
          assert.equal(await page.locator('.task-reference').getAttribute('data-reference'), slot === 'context' ? 'output' : 'input');
        }
        if (slot === slots[0]) firstStepOptions = ids;
        const last = slot === slots.at(-1);
        const proceed = page.locator(last ? '#puzzle-finish' : '#puzzle-next');
        const canProceed = async () => await proceed.isVisible() && await proceed.isEnabled();
        assert.equal(ids.length, 3, mission.id + ' / ' + slot);
        assert.equal(new Set(ids).size, ids.length);
        assert.ok(ids.every(id => cards[id]));
        assert.ok(ids.includes(correct));
        assert.ok(ids.every(id => cards[id].role === slot), 'compare three cards of the same kind');
        if (slot === 'model') {
          assert.equal(await page.locator('.make-card-pool .model-example').count(), 3);
          const capabilities = page.locator('.make-card-pool .model-capability');
          assert.equal(await capabilities.count(), 3);
          for (const capability of await capabilities.all()) {
            assert.ok(await capability.isVisible());
            assert.match(await capability.innerText(), /\S.{10,}/);
          }
        }
        assert.equal(await canProceed(), false);

        for (const wrong of ids.filter(id => id !== correct)) {
          await page.locator('#puzzle-card-' + wrong).click();
          assert.deepEqual(await readOrder(), ids, 'the incorrect card stays in its original position');
          assert.match(await feedback.innerText(), /try again[.!]?\s+\S.{8,}/i);
          assert.equal(await canProceed(), false);
        }

        const choice = page.locator('#puzzle-card-' + correct);
        const face = el => (el.matches('.piece-pick') ? el : el.querySelector('.piece-pick')).innerHTML.trim();
        const frame = el => {
          const card = el.closest('.puzzle-piece') || el.querySelector('.puzzle-piece');
          if (!card) return null;
          const style = getComputedStyle(card);
          return [style.borderTopStyle, style.borderTopWidth, style.borderTopLeftRadius, style.backgroundColor];
        };
        const original = await choice.evaluate(face);
        const originalFrame = await choice.evaluate(frame);
        if (mission.id === 'quickdraw' && slot === 'objective') {
          await choice.dragTo(page.locator('[data-active-drop]'));
        } else {
          await choice.click();
        }
        const placed = page.locator('[data-placed-card="' + correct + '"]');
        await placed.waitFor();
        assert.ok(await placed.isVisible());
        assert.equal(await placed.evaluate(face), original, 'the complete chosen card face lands in the slot');
        assert.ok(originalFrame);
        assert.deepEqual(await placed.evaluate(frame), originalFrame, 'the placed card retains its frame');
        assert.match(await feedback.innerText(), /Correct!/);
        if (slot === 'model') {
          await page.locator('#puzzle-model-help summary').click();
          assert.ok(await page.locator('#puzzle-model-help .model-detail').isVisible());
        }
        assert.equal(await canProceed(), true);

        if (last) {
          assert.equal(await page.locator('#puzzle-complete-heading').count(), 0);
          assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
          await page.locator('[data-puzzle-action=return]').click();
          assert.equal(await placed.count(), 0);
          assert.deepEqual(await readOrder(), ids);
          assert.equal(await canProceed(), false);
          await choice.focus();
          await page.keyboard.press('Space');
          await placed.waitFor();
          assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
          if (mission.id === 'movies') {
            await page.locator('#puzzle-progress-0').click();
            await page.locator('[data-puzzle-action=return]').click();
            const alreadyPlaced = slots.slice(1).map(part => mission.expected[part]);
            assert.deepEqual(await readOrder(), firstStepOptions.filter(id => !alreadyPlaced.includes(id)));
            await page.locator('#puzzle-card-' + mission.expected.objective).click();
            await page.locator('#puzzle-progress-4').click();
            await placed.waitFor();
          }
        }
        await proceed.focus();
        await page.keyboard.press('Enter');
      }
      await page.locator('#puzzle-complete-heading').waitFor();
      const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
      assert.deepEqual(record.placements, mission.expected);
      assert.deepEqual(await page.locator('.completed-result .example-label').allTextContents(), ['Input', 'Output']);
      await page.reload();
      await page.locator('#puzzle-request-' + mission.id + '[data-puzzle-action=view]').click();
      assert.equal(await page.locator('.completed-system [data-component]').count(), slots.length);
      await page.locator('[data-nav=puzzle]').click();
    }
  } finally {
    await browser.close();
  }
});

test('touch placement and unchanged v1 saves still work on a phone', async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const context = await browser.newContext({ offline: true, hasTouch: true, isMobile: true, reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(local('ai-systems-lab/index.html') + '#puzzle');
    await page.evaluate(() => localStorage.setItem('ai-system-make-v13:quickdraw', JSON.stringify({
      version: 1, problemId: 'quickdraw', placements: {
        objective: 'doodle-goal', input: 'doodle-strokes', model: 'doodle-recogniser',
        output: 'bicycle-guess', context: 'quickdraw-screen'
      }
    })));
    await page.reload();
    await page.locator('#puzzle-request-quickdraw[data-puzzle-action=view]').tap();
    await page.locator('#puzzle-complete-heading').waitFor();
    assert.match(await page.locator('.completed-system [data-component=output]').innerText(), /Bicycle!/);
    await page.locator('[data-nav=puzzle]').tap();
    await page.locator('#puzzle-request-image').tap();
    await page.locator('#puzzle-card-image-goal').tap();
    assert.ok(await page.locator('[data-placed-card=image-goal]').isVisible());
    assert.match(await page.locator('#puzzle-placement-feedback').innerText(), /Correct!/);
    await page.locator('#puzzle-next').tap();
    assert.equal(await page.locator('.make-active').getAttribute('data-component'), 'input');
  } finally {
    await browser.close();
  }
});
