import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://localhost:8000';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
let failed = false;
for (const width of [1280, 390]) {
  for (const board of ['overview', 'energy', 'ev-charging', 'weather', 'mobile', 'system']) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/examples/demo/demo.html?board=${board}`);
    await page.waitForTimeout(2500);
    const cards = await page.locator('#cards > *').count();
    if (!cards || errors.length) failed = true;
    console.log(width, board, cards, 'tarjetas', errors.slice(0, 3));
    await page.close();
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
