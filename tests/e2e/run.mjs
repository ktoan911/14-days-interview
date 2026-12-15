#!/usr/bin/env node
// Real-browser walkthrough (Chromium via Playwright) at desktop and phone widths.
// Reading-only curriculum (2026-12-15): lessons only, "Đã học xong" moves on.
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
const title = (page) => page.textContent('#step-title');
const waitTitle = (page, t) => page.waitForFunction((x) => document.querySelector('#step-title')?.textContent === x, t, { timeout: 8000 });

// ---------------------------------------------------------------------------
for (const vp of [{ name: 'desktop', width: 1280, height: 860 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
  const page = await newPage(ctx);
  const email = `${vp.name}@e2e.local`;

  await check(`[${vp.name}] fresh start opens the Day 1 algorithms lesson: theory + LeetCode Easy example, no question`, async () => {
    await signUp(page, FULL, email);
    assert.equal(await title(page), 'Big O và đếm bằng dict');
    assert.equal(await page.locator('.lesson-page').count(), 1);
    assert.equal(await page.locator('#answer-text, #answer-code, #btn-submit').count(), 0, 'no answer field anywhere');
    assert.ok(await page.locator('.lesson-body pre').count() >= 3, 'lesson has worked code examples');
    assert.equal(await page.locator('.lesson-page a[href="https://leetcode.com/problems/valid-anagram/"]').count() >= 1, true, 'links the LeetCode example');
    assert.match(await page.textContent('.note'), /242\. Valid Anagram \(Easy\)/);
    assert.match(await page.textContent('.stepper'), /Thuật toán[\s\S]*AI[\s\S]*SE/);
    await page.screenshot({ path: `test-results/${vp.name}-01-day1.png`, fullPage: true });
  });

  await check(`[${vp.name}] no horizontal scrolling; the done button is a large touch target`, async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `page overflows horizontally by ${overflow}px`);
    const btn = await page.locator('#btn-lesson-done').boundingBox();
    assert.ok(btn.height >= 40, 'touch target');
  });

  await check(`[${vp.name}] "Đã học xong" opens the AI lesson; reload stays there`, async () => {
    await page.click('#btn-lesson-done');
    await waitTitle(page, 'AI, ML, DL và các loại bài toán');
    assert.match(await page.textContent('.day-count'), /1\/3/);
    await page.reload();
    await waitTitle(page, 'AI, ML, DL và các loại bài toán');
  });

  await check(`[${vp.name}] a read lesson can be reopened: marked read, no done button, next-lesson link`, async () => {
    await page.click('.stepper li:first-child button');
    await waitTitle(page, 'Big O và đếm bằng dict');
    assert.match(await page.textContent('.lesson-meta'), /Đã học/);
    assert.equal(await page.locator('#btn-lesson-done').count(), 0);
    await page.click('text=Bài tiếp: Day 1 · AI →');
    await waitTitle(page, 'AI, ML, DL và các loại bài toán');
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

  await check(`[${vp.name}] finishing AI then SE closes the day with a summary and opens Day 2`, async () => {
    await page.click('#btn-lesson-done');
    await waitTitle(page, 'OOP: class, object và 4 trụ cột');
    await page.click('#btn-lesson-done');
    await page.waitForSelector('dialog .dialog-body');
    assert.match(await page.textContent('dialog'), /Xong Day 1/);
    assert.match(await page.textContent('dialog'), /LeetCode 242/);
    await page.screenshot({ path: `test-results/${vp.name}-02-day-summary.png` });
    await page.click('dialog button:has-text("Sang Day 2")');
    await waitTitle(page, 'Set, membership và dừng sớm');
  });

  await check(`[${vp.name}] roadmap lists 14 days with their LeetCode Easy example and no scores`, async () => {
    await page.click('text=Lộ trình');
    await page.waitForSelector('dialog .day-block');
    assert.equal(await page.locator('dialog .day-block').count(), 14);
    const text = await page.textContent('dialog');
    assert.match(text, /3\/3 bài đã học/);
    assert.match(text, /70\. Climbing Stairs \(Easy\)/);
    assert.doesNotMatch(text, /tổng: chưa đánh giá|Chưa đánh giá/);
    await page.keyboard.press('Escape');
  });

  await check(`[${vp.name}] sign out and back in returns to the same lesson`, async () => {
    await page.click('text=Cài đặt');
    await page.click('dialog button:has-text("Đăng xuất")');
    await page.waitForSelector('#auth-email');
    await page.fill('#auth-email', email);
    await page.fill('#auth-pw', 'password1234');
    await page.click('form.auth-form button[type=submit]');
    await waitTitle(page, 'Set, membership và dừng sớm');
  });

  await ctx.close();
}

// ---------------------------------------------------------------------------
await check('[local preview] labeled local-only; reading flow works; export works', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const page = await newPage(ctx);
  await page.goto(LOCAL);
  await page.waitForSelector('#btn-lesson-done');
  assert.match(await page.textContent('#banner'), /Chế độ xem trước cục bộ/);
  assert.match(await page.textContent('#banner'), /không đồng bộ/);
  assert.doesNotMatch(await page.textContent('#banner'), /AI chấm/);
  await page.click('#btn-lesson-done');
  await waitTitle(page, 'AI, ML, DL và các loại bài toán');
  await page.reload();
  await waitTitle(page, 'AI, ML, DL và các loại bài toán');
  await page.click('text=Cài đặt');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Xuất tiến độ (JSON)')]);
  const path = await dl.path();
  const doc = JSON.parse((await import('node:fs')).readFileSync(path, 'utf8'));
  assert.equal(doc.schema_version, 1);
  assert.equal(doc.source, 'local-browser');
  assert.ok(doc.data.step_states.some((x) => x.step_id === 'd01-concept' && x.status === 'completed'));
  await page.screenshot({ path: 'test-results/local-preview.png', fullPage: true });
  await ctx.close();
});

await check('[local preview] old saved progress from the question curriculum is moved to the first unread lesson', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await newPage(ctx);
  await page.goto(LOCAL);
  await page.waitForSelector('#btn-lesson-done');
  const version = await page.evaluate(async () => (await (await fetch('/api/curriculum')).json()).curriculum_version);
  await page.evaluate((v) => localStorage.setItem('bc-local-v1', JSON.stringify({
    curriculum_version: v,
    progress: { current_step_id: 'd01-code', revision: 3, status: 'active', started_at: new Date().toISOString() },
    step_states: { 'd01-concept': { status: 'completed' }, 'd01-q01': { status: 'completed' }, 'd01-code': { status: 'draft_saved' } },
    drafts: {}, attempts: [], hints: [], solution_views: [], review_items: [], sessions: [], mock_sessions: [],
  })), version);
  await page.reload();
  await waitTitle(page, 'AI, ML, DL và các loại bài toán');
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
