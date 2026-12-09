// Mở Chrome có cổng CDP 9411, nạp sẵn hồ sơ demo để quét các màn hình bằng impeccable.
// PW_CORE=... CHROME=... node test/imp-browser.cjs <base>
const { chromium } = require(process.env.PW_CORE);
const BASE = process.argv[2] || 'http://127.0.0.1:8110/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--remote-debugging-port=9411', '--window-size=1920,1080'] });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  const p = await ctx.newPage();
  await p.goto(BASE + 'manifest.webmanifest');
  await p.evaluate(() => {
    localStorage.setItem('tranhthu-v1', JSON.stringify({ v: 1, onboarded: true, log: {}, seeds: {}, profile: null }));
  });
  await p.goto(BASE + '#/bat-dau', { waitUntil: 'networkidle' });
  await p.evaluate(() => { const s = A.Store.s; s.profile = A.defaultProfile('hanh-chinh'); s.onboarded = true; A.Store.save(); });
  console.log('READY'); setInterval(() => { }, 1e6);
})();
