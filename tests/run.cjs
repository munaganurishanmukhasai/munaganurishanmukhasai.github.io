const {chromium, devices} = require('playwright');
const fs = require('node:fs');
const server = require('./server.cjs');
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/test';
  let browser;
  let failed = false;
  try {
    const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
    const executablePath = process.env.PLAYWRIGHT_BROWSER_EXECUTABLE || (process.platform === 'win32' && fs.existsSync(edge) ? edge : undefined);
    browser = await chromium.launch({headless: true, executablePath});
    for (const profile of ['desktop', 'mobile']) {
      const context = await browser.newContext(profile === 'mobile' ? devices['Pixel 7'] : {});
      try {
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        if (profile === 'mobile') await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
        await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 60000});
        await page.waitForFunction(() => typeof window.runOmniTests === 'function', null, {timeout: 60000});
        const results = await page.evaluate(() => window.runOmniTests());
        for (const result of results) {
          console.log(profile, result.ok ? 'PASS' : 'FAIL', result.name, result.ms + 'ms', result.error || '');
          if (!result.ok) failed = true;
        }
        const help = await page.evaluate(async () => {
          const fallback = local('What is photosynthesis?');
          if (fallback.join(' ').includes('Shanmuk') || fallback[1] === 'ig') return false;
          let asked = '';
          window.generalAI = {ready: true, answer: async (q, context, update) => {
            asked = q; update('Plants use sunlight.'); return 'Plants use sunlight.';
          }};
          await ask('What is photosynthesis?');
          return asked === 'What is photosynthesis?' &&
            document.querySelector('#am').lastElementChild.textContent === 'Plants use sunlight.' &&
            !document.querySelector('#ai a[href*="instagram"]');
        });
        console.log(profile, help ? 'PASS' : 'FAIL', 'General AI help routing');
        if (!help) failed = true;
        for (const condition of ['low-light', 'blurred']) {
          console.log(profile, 'photo benchmark', await page.evaluate(c => window.benchmarkPhoto(c), condition));
        }
      } catch (error) {
        failed = true;
        console.error(profile, error);
      } finally { await context.close(); }
    }
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
  if (failed) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
