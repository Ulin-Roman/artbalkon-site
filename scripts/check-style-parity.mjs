import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve('dist');
const cfg = JSON.parse(await readFile(resolve(root, 'site-config.json'), 'utf8'));
const id = 113425011;
assert.equal(cfg.metrikaId, id);
assert.equal(cfg.webvisor, true);
assert.equal(cfg.basePath, '/');
assert.match(cfg.leadEndpoint, /^\/api\/leads(?:\.php)?$/);
const origin = 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: process.env.TEST_BROWSER_CHANNEL || undefined });
try {
  for (const [width, path, mode] of [[1280, '/', 'phone'], [375, '/osteklenie-balkonov/', 'messenger']]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 }, serviceWorkers: 'block', reducedMotion: 'reduce'
    });
    page.setDefaultTimeout(10000);
    const errors = [], sent = [], scripts = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      window.calls = [];
      window.ym = (...args) => window.calls.push(args);
    });
    // Virtual local server. Never pass requests through to a network, including POSTs.
    await page.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url());
      if (url.origin !== origin) {
        if (req.resourceType() === 'script') {
          scripts.push(url.href);
          return route.fulfill({ contentType: 'application/javascript', body: '' });
        }
        return route.abort();
      }
      if (req.method() === 'POST' && url.pathname === cfg.leadEndpoint) {
        sent.push(req.postDataJSON());
        return sent.length === 1
          ? route.fulfill({ status: 503, json: { ok: false, message: 'Mock unavailable' } })
          : route.fulfill({ json: { ok: true, mode: 'live', id: sent.at(-1).requestId } });
      }
      const file = resolve(root, '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
      if (req.method() !== 'GET' || !file.startsWith(root + sep) || file.endsWith('.php')) return route.abort();
      try { await route.fulfill({ path: file }); }
      catch { if (!page.isClosed()) await route.fulfill({ status: 404, body: '' }); }
    });
    await page.goto(origin + path + '?utm_source=ci&yclid=123456');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    assert.equal(scripts.filter(s => s === 'https://cdn.callibri.ru/callibri.js').length, 1);
    assert.equal(scripts.filter(s => s.startsWith('https://mc.yandex.ru/metrika/tag.js')).length, 1);
    const init = await page.evaluate(() => window.calls.filter(c => c[1] === 'init'));
    assert.equal(init.length, 1);
    assert.equal(init[0][0], id);
    assert.equal(init[0][2].webvisor, true);
    assert.equal(await page.locator('header a.phone').first().getAttribute('href'), 'tel:+74951653905');
    const style = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      display: getComputedStyle(document.querySelector('.ab-hero')).display,
      heading: parseFloat(getComputedStyle(document.querySelector('#ab-h1')).fontSize)
    }));
    assert.ok(style.overflow <= 1, JSON.stringify(style));
    assert.equal(style.display, width < 768 ? 'flex' : 'grid');
    assert.ok(style.heading >= 20);
    const accept = page.locator('[data-cookie-dismiss]');
    if (await accept.isVisible()) await accept.click();
    const goals = () => page.evaluate(() => window.calls.filter(c => c[1] === 'reachGoal' && c[2] === 'form_submit'));
    await page.locator('#ab-quick [data-ab-route="' + mode + '"]').click();
    const form = page.locator('#ab-contact-form'), submit = form.locator('[type=submit]');
    assert.ok(await submit.isDisabled());
    await form.locator('[name=name]').fill('Тест');
    await form.locator('[name=phone]').pressSequentially('9991234567');
    assert.deepEqual(await goals(), []);
    await submit.click();
    await form.getByText('Mock unavailable').waitFor();
    assert.deepEqual(await goals(), []);
    await submit.click();
    await form.locator('.thank-you').waitFor();
    assert.deepEqual(await goals(), [[id, 'reachGoal', 'form_submit']]);
    assert.equal(await page.evaluate(() => (window.dataLayer || []).filter(c => c.event === 'form_submit').length), 0);
    assert.equal(sent.length, 2);
    assert.ok(sent[0].requestId && sent[0].requestId === sent[1].requestId);
    const data = sent[1];
    assert.equal(data.form, 'callback');
    assert.equal(data.page, path);
    assert.equal(data.phone.replace(/\D/g, ''), '79991234567');
    assert.equal(data.consent, true);
    assert.ok(data.channel && data.calculation.includes(data.channel));
    assert.equal(data.attribution.utm_source, 'ci');
    assert.equal(data.attribution.yclid, '123456');
    assert.deepEqual(errors, []);
    console.log('PASS', path, width, mode, 'responsive layout, mocked analytics, failed request and retry');
    await page.close();
  }
} finally {
  await browser.close();
}
