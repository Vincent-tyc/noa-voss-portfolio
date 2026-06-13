const { readFileSync, existsSync } = require('node:fs');
const { test } = require('node:test');
const assert = require('node:assert/strict');

test('site includes the expected creator portfolio structure', () => {
  assert.equal(existsSync('index.html'), true);
  assert.equal(existsSync('src/main.js'), true);
  assert.equal(existsSync('src/styles.css'), true);

  const html = readFileSync('index.html', 'utf8');
  const script = readFileSync('src/main.js', 'utf8');
  const css = readFileSync('src/styles.css', 'utf8');

  assert.match(html, /id="fluid-stage"/);
  assert.match(html, /Selected Cuts/);
  assert.match(html, /Process Wall/);
  assert.match(script, /from 'three'/);
  assert.match(script, /requestAnimationFrame/);
  assert.match(css, /@media \(max-width: 760px\)/);
});
