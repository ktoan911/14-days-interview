#!/usr/bin/env node
// Real-browser walkthrough (Chromium via Playwright) at desktop and phone widths.
// Starts: a fresh local Postgres DB, the mock Anthropic API, and two app
// servers (full mode and local-preview mode). Screenshots go to test-results/.
// Run: TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/bootcamp_e2e node tests/e2e/run.mjs
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { startMockAnthropic } from '../support/mock-anthropic.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const DB = process.env.TEST_DATABASE_URL;
if (!DB) {
  console.log('TEST_DATABASE_URL not set; skipping e2e');
  process.exit(0);
}
mkdirSync('test-results', { recursive: true });
execFileSync('scripts/setup-local-db.sh', ['--reset'], { env: { ...process.env, DATABASE_URL: DB }, stdio: 'ignore' });
const mock = await startMockAnthropic({ delayMs: 1200 });

function server(port, env) {
  const p = spawn('node', ['scripts/dev-server.mjs'], { env: { ...process.env, PORT: String(port), ENV_FILE: '.env.e2e-none', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((resolve, reject) => {
    p.stdout.on('data', (d) => String(d).includes('running at') && resolve(p));
    p.stderr.on('data', (d) => process.stderr.write(d));
    p.on('exit', (c) => reject(new Error(`server exited ${c}`)));
  });
}
const full = await server(3100, {
  BOOTCAMP_DEV_DATABASE_URL: DB, BOOTCAMP_DEV_AUTH_SECRET: 'e2e-secret-0123456789abcdef0123456789ab',
  ANTHROPIC_API_KEY: 'test-key', AI_MODEL: 'mock-model', ANTHROPIC_BASE_URL: `http://127.0.0.1:${mock.port}`, AI_TIMEOUT_MS: '10000',
});
const local = await server(3101, {});
const FULL = 'http://localhost:3100';
const LOCAL = 'http://localhost:3101';

const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push(['PASS', name]);
    console.log(`PASS  ${name}`);
  } catch (e) {
    results.push(['FAIL', name, e.message]);
    console.log(`FAIL  ${name}\n      ${e.message.split('\n')[0]}`);
  }
}

const browser = await chromium.launch();
const pageErrors = [];
async function newPage(ctx) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => pageErrors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text()) && pageErrors.push(m.text()));
  return p;
}
async function signUp(page, base, email) {
  await page.goto(base);
  await page.waitForSelector('#auth-email');
  await page.click('text=Chưa có tài khoản? Tạo tài khoản');
  await page.fill('#auth-email', email);
  await page.fill('#auth-pw', 'password1234');
  await page.click('form.auth-form button[type=submit]');
  await page.waitForSelector('#step-title');
}
const saved = (page) => page.waitForFunction(() => document.querySelector('.save-status')?.textContent === 'Đã lưu', null, { timeout: 8000 });

// ---------------------------------------------------------------------------
for (const vp of [{ name: 'desktop', width: 1280, height: 860 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
  const page = await newPage(ctx);
  const email = `${vp.name}@e2e.local`;

  await check(`[${vp.name}] fresh start opens the Day 1 theory lesson first (no question, no score)`, async () => {
    await signUp(page, FULL, email);
    assert.equal(await page.textContent('#step-title'), 'Big O và chi phí của thao tác');
    assert.equal(await page.locator('.lesson-page').count(), 1);
    assert.equal(await page.locator('#answer-text').count(), 0, 'the question waits until the lesson is read');
    assert.match(await page.textContent('.lesson-body'), /Big O/);
    assert.ok(await page.locator('.lesson-body pre').count() >= 3, 'lesson has worked code examples');
    assert.match(await page.textContent('.daybar'), /Day 1 \/ 14/);
    assert.equal(await page.locator('.step-chip').count(), 5);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `lesson overflows horizontally by ${overflow}px`);
    await page.screenshot({ path: `test-results/${vp.name}-00-lesson.png`, fullPage: false });
  });

  await check(`[${vp.name}] finishing the lesson reveals the empty question; reload stays on the question`, async () => {
    await page.click('#btn-lesson-done');
    await page.waitForSelector('#answer-text');
    assert.match(await page.textContent('.question-pane'), /nested loops/);
    assert.equal(await page.inputValue('#answer-text'), '');
    assert.equal(await page.locator('.fb-card').count(), 0);
    await page.reload();
    await page.waitForSelector('#answer-text');
    await page.click('text=Xem lại lý thuyết');
    await page.waitForSelector('.drawer');
    assert.match(await page.textContent('.drawer'), /Big O/);
    await page.keyboard.press('Escape');
    await page.screenshot({ path: `test-results/${vp.name}-01-day1.png`, fullPage: true });
  });

  await check(`[${vp.name}] no horizontal scrolling; answer field next to/below the question; controls below the editor`, async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `page overflows horizontally by ${overflow}px`);
    const q = await page.locator('.question-pane').boundingBox();
    const a = await page.locator('#answer-text').boundingBox();
    const btn = await page.locator('#btn-submit').boundingBox();
    if (vp.name === 'desktop') assert.ok(a.x > q.x + q.width - 5, 'answer beside question on desktop');
    else assert.ok(a.y >= q.y + q.height - 5, 'answer below question on mobile');
    assert.ok(btn.y >= a.y + a.height, 'controls do not cover the editor');
    assert.ok(btn.height >= 40, 'touch target');
  });

  await check(`[${vp.name}] typing autosaves; reload and sign-out/in restore draft and cursor`, async () => {
    await page.fill('#answer-text', 'nums[2] is O(1)');
    await saved(page);
    await page.reload();
    await page.waitForSelector('#answer-text');
    assert.equal(await page.inputValue('#answer-text'), 'nums[2] is O(1)');
    await page.click('text=Cài đặt');
    await page.click('text=Đăng xuất');
    await page.waitForSelector('#auth-email');
    await page.fill('#auth-email', email);
    await page.fill('#auth-pw', 'password1234');
    await page.click('form.auth-form button[type=submit]');
    await page.waitForSelector('#answer-text');
    assert.equal(await page.textContent('#step-title'), 'Big O và chi phí của thao tác');
    assert.match(await page.inputValue('#answer-text'), /is O\(1\)/);
  });

  await check(`[${vp.name}] timer starts only on Start, pauses on hidden tab`, async () => {
    assert.match(await page.textContent('#timer-slot'), /Chưa bắt đầu/);
    await page.click('#timer-slot button:has-text("Bắt đầu")');
    await page.waitForTimeout(2200);
    const t1 = await page.textContent('#timer-clock');
    assert.notEqual(t1.slice(0, 5), '00:00');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(300);
    assert.match(await page.textContent('#timer-slot'), /Tạm dừng vì rời tab/);
    const frozen = await page.textContent('#timer-clock');
    await page.waitForTimeout(1500);
    assert.equal(await page.textContent('#timer-clock'), frozen, 'clock frozen while hidden');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
  });

  await check(`[${vp.name}] submit (double-click) → one attempt, AI grading pauses timer, feedback replaces area`, async () => {
    await page.fill('#answer-text', 'nums[2] is O(1) because it reads by index; 7 in nums searches values in O(n); 7 in d is O(1) on average; nested loops are O(n²); the sum simplifies to O(n²), which is the correct result.');
    await page.dblclick('#btn-submit');
    await page.waitForFunction(() => /Đang chấm|Tạm dừng khi chờ AI/.test(document.body.textContent), null, { timeout: 5000 });
    await page.waitForSelector('.fb-card', { timeout: 20000 });
    assert.match(await page.textContent('.fb-card'), /Đúng/);
    assert.match(await page.textContent('.fb-card'), /Cách nói tiếng Anh gọn hơn/);
    assert.equal(await page.locator('.feedback-area .fb-card').count(), 1);
    await page.click('nav.menu >> text=Lịch sử');
    const attempts = await page.locator('dialog details.attempt').count();
    assert.equal(attempts, 1, `expected 1 attempt, got ${attempts}`);
    await page.keyboard.press('Escape');
    await page.screenshot({ path: `test-results/${vp.name}-02-feedback.png`, fullPage: true });
  });

  await check(`[${vp.name}] Continue moves to the next step only (not the whole day)`, async () => {
    await page.click('#btn-continue');
    await page.waitForFunction(() => document.querySelector('#step-title')?.textContent === 'Câu Big O đang dở');
    assert.match(await page.textContent('.question-pane'), /def calculate\(nums\)/);
    assert.match(await page.textContent('.step-chip.active'), /Big O/);
    assert.match(await page.textContent('.day-count'), /1\/5 bước xong/);
  });

  await check(`[${vp.name}] hints are incremental; no solution button before an attempt`, async () => {
    assert.equal(await page.locator('text=Xem lời giải').count(), 0);
    await page.click('#btn-hint');
    await page.waitForSelector('.hint');
    assert.equal(await page.locator('.hint').count(), 1);
    assert.match(await page.textContent('#btn-hint'), /cấp 2\/3/);
    await page.click('#btn-hint');
    await page.waitForFunction(() => document.querySelectorAll('.hint').length === 2);
  });

  await check(`[${vp.name}] lesson drawer opens and closes with Escape`, async () => {
    await page.click('text=Xem lại lý thuyết');
    await page.waitForSelector('.drawer');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.drawer').count(), 0);
  });

  await check(`[${vp.name}] offline edits show Offline, then save when back online`, async () => {
    await ctx.setOffline(true);
    await page.fill('#answer-text', 'Time is O(n) (written offline)');
    await page.waitForFunction(() => /Offline/.test(document.querySelector('.save-status')?.textContent || ''), null, { timeout: 8000 });
    await ctx.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await saved(page);
  });

  if (vp.name === 'desktop') {
    await check('[desktop] save conflict from another device is recoverable', async () => {
      const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 } });
      const p2 = await newPage(ctx2);
      await p2.goto(FULL);
      await p2.waitForSelector('#auth-email');
      await p2.fill('#auth-email', email);
      await p2.fill('#auth-pw', 'password1234');
      await p2.click('form.auth-form button[type=submit]');
      await p2.waitForSelector('#step-title');
      await p2.fill('#answer-text', 'Edited on the second device');
      await saved(p2);
      await page.fill('#answer-text', 'Edited on the first device');
      await page.waitForSelector('dialog >> text=Có hai phiên bản bản nháp', { timeout: 8000 });
      await page.screenshot({ path: 'test-results/desktop-03-conflict.png' });
      await page.click('dialog >> text=Giữ bản trên trang này');
      await saved(page);
      await p2.reload();
      await p2.waitForSelector('#step-title');
      assert.equal(await p2.inputValue('#answer-text'), 'Edited on the first device');
      await ctx2.close();
    });

    await check('[desktop] code editor keeps indentation; Tab indents; Esc releases focus', async () => {
      await page.click('text=Lộ trình');
      await page.click('dialog >> text=Algorithms · Bài coding đếm tần suất');
      await page.waitForSelector('#answer-code');
      const ta = page.locator('#answer-code');
      await ta.click();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.type('for x in nums:');
      await page.keyboard.press('Enter');
      await page.keyboard.type('y = x');
      await page.keyboard.press('Enter');
      await page.keyboard.type('z = y');
      await page.keyboard.press('Home');
      await page.keyboard.press('Tab');
      const v = await ta.inputValue();
      assert.match(v, /\nfor x in nums:\n {4}y = x\n {8}z = y$/, JSON.stringify(v));
      await page.keyboard.press('Escape');
      await page.keyboard.press('Tab');
      assert.notEqual(await page.evaluate(() => document.activeElement?.id), 'answer-code');
      assert.match(await page.textContent('.answer-pane'), /Chạy test đang tắt/);
      assert.ok(await page.locator('text=Chạy test').first().isVisible());
    });

    await check('[desktop] strict mock withholds feedback until the end, then shows mock rubric results', async () => {
      await page.click('text=Lộ trình');
      await page.click('dialog summary:has-text("Day 13")');
      await page.click('dialog >> text=Mock interview · Một câu thiết kế API');
      await page.waitForSelector('text=Bắt đầu mock');
      await page.click('text=Bắt đầu mock');
      await page.waitForSelector('text=Đang trong mock nghiêm túc.');
      assert.ok(await page.locator('#btn-hint').isDisabled());
      await page.fill('#answer-text', 'The first request may have succeeded before the timeout; POST is not idempotent, so the correct fix is an idempotency key with a unique constraint.');
      await page.click('#btn-submit');
      await page.waitForSelector('text=Nhận xét sẽ có sau khi kết thúc mock');
      assert.equal(await page.locator('.fb-card').count(), 0, 'no feedback during the mock');
      assert.equal(await page.locator('text=Xem lời giải').count(), 0);
      await page.screenshot({ path: 'test-results/desktop-04-mock.png', fullPage: true });
      await page.click('text=Kết thúc mock và xem nhận xét');
      await page.click('dialog >> button:has-text("Kết thúc mock")');
      await page.waitForSelector('dialog >> text=Kết quả mock Day 13', { timeout: 30000 });
      assert.match(await page.textContent('dialog'), /không phải dự đoán quyết định tuyển dụng/);
      await page.screenshot({ path: 'test-results/desktop-05-mock-results.png', fullPage: true });
      await page.click('dialog >> text=Đóng');
    });
  }

  if (vp.name === 'mobile') {
    await check('[mobile] code editor and controls fit; long code scrolls inside the editor only', async () => {
      await page.click('text=Lộ trình');
      await page.click('dialog >> text=Algorithms · Bài coding đếm tần suất');
      await page.waitForSelector('#answer-code');
      await page.fill('#answer-code', `def count_frequencies(nums):\n    counts = {}  # ${'a very long comment '.repeat(8)}\n    return counts`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 1, `page overflows by ${overflow}px`);
      const ed = await page.locator('#answer-code').boundingBox();
      const sub = await page.locator('#btn-submit').boundingBox();
      assert.ok(sub.y > ed.y + ed.height, 'submit is below the editor, not over it');
      await page.screenshot({ path: 'test-results/mobile-03-code.png', fullPage: true });
    });
  }
  await ctx.close();
}

// ---------------------------------------------------------------------------
await check('[local preview] labeled local-only; no fake AI feedback; self-assessment; export works', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const page = await newPage(ctx);
  await page.goto(LOCAL);
  await page.waitForSelector('#btn-lesson-done');
  assert.match(await page.textContent('#banner'), /Chế độ xem trước cục bộ/);
  assert.match(await page.textContent('#banner'), /không đồng bộ/);
  await page.click('#btn-lesson-done');
  await page.waitForSelector('#answer-text');
  await page.fill('#answer-text', 'nums[2] is O(1)');
  await page.click('#btn-submit');
  await page.waitForSelector('text=Chưa đánh giá.');
  assert.equal(await page.locator('.fb-card').count(), 0);
  await page.check('#sa-assisted');
  await page.click('text=Lưu tự đánh giá');
  await page.waitForSelector('text=Đã lưu tự đánh giá.');
  await page.reload();
  await page.waitForSelector('#answer-text');
  assert.equal(await page.textContent('#step-title'), 'Big O và chi phí của thao tác');
  await page.click('#btn-continue');
  await page.waitForFunction(() => document.querySelector('#step-title')?.textContent === 'Câu Big O đang dở');
  await page.click('text=Cài đặt');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Xuất tiến độ (JSON)')]);
  const path = await dl.path();
  const doc = JSON.parse((await import('node:fs')).readFileSync(path, 'utf8'));
  assert.equal(doc.schema_version, 1);
  assert.equal(doc.source, 'local-browser');
  assert.equal(doc.data.attempts.length, 1);
  await page.screenshot({ path: 'test-results/local-preview.png', fullPage: true });
  await ctx.close();
});

await check('no uncaught page errors during the walkthrough', async () => {
  assert.deepEqual(pageErrors, []);
});

await browser.close();
full.kill();
local.kill();
await mock.close();
const failed = results.filter((r) => r[0] === 'FAIL');
console.log(`\n${results.length - failed.length}/${results.length} browser checks passed`);
process.exit(failed.length ? 1 : 0);
