import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = new URL('my-choices.html', import.meta.url);
const target = process.argv[2];
if (!target || path.resolve(target) === fileURLToPath(source)) {
  throw new Error('Pass a separate .html output path for the single-file classroom copy.');
}

const mime = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
let html = readFileSync(source, 'utf8');
html = html.replace(/<link\b[^>]*\brel="stylesheet"[^>]*>/g, tag => {
  const href = tag.match(/\bhref="([^"]+)"/)[1];
  return '<style>\n' + readFileSync(new URL(href, source), 'utf8') + '\n</style>';
});
const imageSources = new Map();
html = html.replace(/(<img\b[^>]*?\bsrc=")(assets\/[^"]+)(")/g, (_, prefix, src, end) => {
  if (!imageSources.has(src)) {
    const type = mime[path.extname(src)];
    if (!type) throw new Error('Unknown image type: ' + src);
    const image = readFileSync(new URL(src, source)).toString('base64');
    imageSources.set(src, 'data:' + type + ';base64,' + image);
  }
  return prefix + imageSources.get(src) + end;
});
// The four games use native inputs. The standalone file only needs navigation within the activity.
html = html
  .replace(/\s*<script\b[^>]*>[\s\S]*?<\/script>/g, '')
  .replace(/\s*<nav class="lab-nav"[^>]*>[\s\S]*?<\/nav>/, '')
  .replace(/\s*<a href="\.\.\/index\.html">Back to home<\/a>/, '')
  .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; form-action \'none\'">');
writeFileSync(target, html);
