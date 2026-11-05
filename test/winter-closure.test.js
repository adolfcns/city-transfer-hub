import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const html = fs.readFileSync('static/index.html', 'utf8');
const app = fs.readFileSync('static/app.js', 'utf8');
const css = fs.readFileSync('static/style.css', 'utf8');

test('暂停期所有页面统一显示冬窗封面', () => {
  assert.match(html, /<body class="site-closed">/);
  assert.match(html, /<title>冬窗见｜众志成城 C\.T\.I\.D<\/title>/);
  assert.match(html, /class="winter-closure"/);
  assert.match(html, /id="winter-closure-title">冬窗见<\/h1>/);
  const cover = html.match(/<main class="winter-closure"[\s\S]*?<\/main>/)?.[0] || '';
  assert.match(cover, /man-city-crest\.svg/);
  assert.match(cover, /众志成城 · C\.T\.I\.D/);
  assert.match(css, /body\.site-closed > :not\(\.winter-closure\):not\(script\)/);
  assert.match(css, /etihad-night-hero\.webp/);
});

test('暂停期不启动数据抓取和互动逻辑', () => {
  const startup = app.slice(app.lastIndexOf('// ---------------- 启动 ----------------'));
  assert.match(startup, /document\.body\.classList\.contains\('site-closed'\)/);
  assert.match(startup, /document\.body\.dataset\.page = 'closed'/);
  assert.match(startup, /else \{[\s\S]*loadData\(false\)/);
});
