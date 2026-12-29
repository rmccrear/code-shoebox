// Exercises the touchUi prototype with touch emulation and a simulated
// on-screen keyboard. Chromium only: it can't prove iOS keyboard behavior.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const KEYBOARD = 300;
const out = new URL('../output/playwright/touch-ui/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const server = await createServer({ configFile: new URL('../tests/touch-ui/vite.config.mjs', import.meta.url).pathname, server: { port: 5199 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

const open = async (size, query) => {
  const context = await browser.newContext({ viewport: size, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('console', message => { if (message.type() === 'error') console.log('console:', message.text().slice(0, 200)); });
  await page.addInitScript(keyboard => {
    const real = window.visualViewport;
    const fake = new EventTarget();
    let shown = false;
    Object.defineProperties(fake, {
      height: { get: () => window.innerHeight - (shown ? keyboard : 0) },
      width: { get: () => real.width }, scale: { value: 1 }, offsetTop: { value: 0 },
    });
    Object.defineProperty(window, 'visualViewport', { value: fake });
    const show = value => {
      if (shown === value) return;
      shown = value;
      let cover = document.getElementById('fake-keyboard');
      if (!cover) {
        cover = document.createElement('div');
        cover.id = 'fake-keyboard';
        cover.textContent = 'on-screen keyboard (simulated)';
        cover.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${keyboard}px;background:#cfd3da;color:#555;display:none;place-items:center;font:14px system-ui;z-index:99999;pointer-events:none`;
        document.body.append(cover);
      }
      cover.style.display = value ? 'grid' : 'none';
      fake.dispatchEvent(new Event('resize'));
    };
    document.addEventListener('focusin', event => { if (event.target.isContentEditable) show(true); });
    document.addEventListener('focusout', event => { if (event.target.isContentEditable) show(false); });
  }, KEYBOARD);
  await page.goto(`http://localhost:5199/?${query}`);
  await page.locator('.cm-content').waitFor();
  return page;
};
const tapEnd = async (page, text) => {
  const line = page.locator('.cm-line', { hasText: text }).first();
  const box = await line.boundingBox();
  await page.touchscreen.tap(box.x + box.width - 4, box.y + 12);
};
const assertFullScreen = async (page, height, message) => {
  const box = await page.locator('[data-docked]').boundingBox();
  assert.ok(Math.abs(box.y) < 2 && Math.abs(box.height - height) < 2, `${message} (${box.y}, ${box.height})`);
};
const shot = (page, name) => page.screenshot({ path: `${out}${name}.png` });
const phone = { width: 393, height: 659 };
const tablet = { width: 1180, height: 820 };

const run = {
  async before() {
    const page = await open(phone, 'touch=off');
    await page.locator('.sandbox').scrollIntoViewIfNeeded();
    await shot(page, 'phone-before');
    await tapEnd(page, 'const students');
    await shot(page, 'phone-before-typing');
  },
  async beforeTablet() {
    const page = await open(tablet, 'touch=off&lesson=page');
    await shot(page, 'tablet-before');
  },
  async phone() {
    const page = await open(phone, 'touch=always');
    assert.equal(await page.locator('.cm-content').evaluate(el => el === document.activeElement), false, 'no autofocus');
    await shot(page, 'phone-after');
    await tapEnd(page, 'const students');
    const row = page.getByRole('toolbar', { name: 'Coding keys' });
    await row.waitFor();
    const box = await row.boundingBox();
    assert.ok(Math.abs(box.y + box.height - (phone.height - KEYBOARD)) < 2, `row sits on the keyboard (${box.y + box.height})`);
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await page.keyboard.type('console.log');
    await page.getByRole('button', { name: '(', exact: true }).tap();
    await page.getByRole('button', { name: "'", exact: true }).tap();
    await page.keyboard.type('hi');
    assert.equal(await page.locator('.cm-line').nth(1).innerText(), "console.log('hi')");
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await page.keyboard.insertText('\u201c');
    assert.equal(await page.locator('.cm-line').nth(2).innerText(), '""', 'smart quote is made plain and paired');
    await page.getByRole('button', { name: 'Undo' }).tap();
    assert.equal((await page.locator('.cm-line').nth(2).innerText()).trim(), '');
    await shot(page, 'phone-after-typing');
    await page.getByRole('button', { name: 'RUN CODE' }).tap();
    await page.getByText('Hello, Grace!').waitFor();
    assert.equal(await row.count(), 0, 'keyboard closes on Run');
    await shot(page, 'phone-after-output');
    await assertFullScreen(page, phone.height, 'Run stays full screen');
    await page.getByRole('button', { name: 'Code', exact: true }).tap();
    assert.ok(await page.locator('.cm-content').isVisible());
    await assertFullScreen(page, phone.height, 'Code stays full screen');
    assert.equal(await row.count(), 0, 'Code leaves the keyboard closed');
    await shot(page, 'phone-after-code');
    await tapEnd(page, 'const students');
    await row.waitFor();
    await assertFullScreen(page, phone.height - KEYBOARD, 'typing again fits above the keyboard');
    await page.getByRole('button', { name: 'Output', exact: true }).tap();
    await row.waitFor({ state: 'detached' });
    await assertFullScreen(page, phone.height, 'Output stays full screen');
    const close = page.getByRole('button', { name: 'Close full screen' });
    await close.tap();
    await page.locator('[data-docked]').waitFor({ state: 'detached' });
    assert.equal(await close.count(), 0);
    assert.ok(await page.getByText('Hello, Grace!').isVisible(), 'closing keeps the pane');
    await page.getByRole('button', { name: 'Code', exact: true }).tap();
    assert.equal(await page.locator('[data-docked]').count(), 0, 'Code alone does not reopen full screen');
    // Closing while typing also puts the keyboard away.
    await tapEnd(page, 'const students');
    await row.waitFor();
    await close.tap();
    await page.locator('[data-docked]').waitFor({ state: 'detached' });
    assert.equal(await row.count(), 0, 'closing puts the keyboard away');
    await shot(page, 'phone-after-close');
  },
  async phonePage() {
    const page = await open(phone, 'touch=always&lesson=page&theme=dark');
    await page.getByRole('button', { name: 'script.js' }).tap();
    assert.equal(await page.getByRole('toolbar').count(), 0, 'switching files leaves the keyboard closed');
    await tapEnd(page, 'let total');
    await shot(page, 'phone-page-typing');
    await page.getByRole('button', { name: 'RUN CODE' }).tap();
    const add = page.frameLocator('iframe[title="Code Output"]').frameLocator('iframe').getByRole('button', { name: 'Add one' });
    try { await add.tap(); } finally { await shot(page, 'phone-page-output'); }
    await shot(page, 'phone-page-output');
  },
  async tablet() {
    const page = await open(tablet, 'touch=always&lesson=page');
    const divider = page.getByTestId('pane-divider');
    const before = await divider.boundingBox();
    const client = await page.context().newCDPSession(page);
    const y = before.y + 150;
    const touch = (type, x) => client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', before.x + 10);
    for (const x of [before.x + 60, before.x + 120, before.x + 160]) await touch('touchMove', x);
    await touch('touchEnd');
    const after = await divider.boundingBox();
    assert.ok(after.x - before.x > 100, `divider follows a finger (${after.x - before.x}px)`);
    await tapEnd(page, '<title>');
    await page.locator('[data-docked]').waitFor();
    await shot(page, 'tablet-after-typing');
    assert.equal(await page.getByRole('button', { name: 'Close full screen' }).count(), 0);
    await page.getByRole('button', { name: 'RUN CODE' }).tap();
    await page.evaluate(() => document.activeElement.blur());
    await page.locator('[data-docked]').waitFor({ state: 'detached' });
  },
};
run.detection = async () => {
  // Phone: automatic, and the switch goes both ways.
  const page = await open(phone, 'touch=auto');
  const root = page.locator('[data-touch]');
  await page.locator('[data-touch="phone"]').waitFor();
  await shot(page, 'phone-auto');
  await page.getByRole('button', { name: 'Use desktop layout' }).tap();
  assert.equal(await root.count(), 0);
  await page.reload();
  await page.getByRole('button', { name: 'Use touch layout' }).waitFor();
  assert.equal(await root.count(), 0, 'choice survives a reload');
  await page.getByRole('button', { name: 'Use touch layout' }).tap();
  await page.locator('[data-touch="phone"]').waitFor();
  // A narrow window on a laptop is not touch.
  const laptop = await browser.newPage({ viewport: phone });
  await laptop.goto('http://localhost:5199/?touch=auto');
  await laptop.locator('.cm-content').waitFor();
  assert.equal(await laptop.locator('[data-touch]').count(), 0);
  assert.equal(await laptop.getByRole('button', { name: 'Use touch layout' }).count(), 0);
};
const results = await Promise.allSettled(Object.entries(run).map(async ([name, test]) => { await test(); return name; }));
await browser.close();
await server.close();
results.forEach((result, index) => console.log(Object.keys(run)[index], result.status, result.reason?.message ?? ''));
process.exit(results.some(result => result.status === 'rejected') ? 1 : 0);
