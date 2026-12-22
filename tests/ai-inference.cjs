// Optional integration test. Downloads the public ~786 MB model on first use.
const {chromium} = require('playwright');
const fs = require('node:fs');
const server = require('./server.cjs');
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  let browser;
  try {
    browser = await chromium.launch({headless: true,
      executablePath: process.env.PLAYWRIGHT_BROWSER_EXECUTABLE ||
        (process.platform === 'win32' && fs.existsSync(edge) ? edge : undefined)});
    const page = await browser.newPage();
    await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', {value: undefined}));
    page.on('pageerror', error => console.error('Browser error', error.message));
    await page.goto('http://127.0.0.1:' + server.address().port + '/test', {waitUntil: 'domcontentloaded'});
    await page.evaluate(() => ask('What is 2 + 2?'));
    const timer = setInterval(async () => {
      try { console.log('AI status:', await page.locator('#ai-status').textContent()); } catch {}
    }, 15000);
    try {
      await page.waitForFunction(() => {
        const b = document.querySelector('#am .m.a:last-child');
        return b && b.getAttribute('aria-busy') === 'false';
      }, null, {timeout: 900000});
      const answer = await page.locator('#am .m.a:last-child').textContent();
      console.log('Answer:', answer);
      if (!/\b4\b|\bfour\b/i.test(answer)) throw Error('Unexpected answer: ' + answer);
    } finally { clearInterval(timer); }
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
