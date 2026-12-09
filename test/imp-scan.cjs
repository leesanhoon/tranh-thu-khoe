// node test/imp-scan.cjs  — chuyển từng màn hình qua CDP 9411 rồi chạy impeccable detect, in tóm tắt
const { chromium } = require(process.env.PW_CORE);
const { execFileSync } = require('child_process');
const routes = (process.env.ROUTES || 'hom-nay,lich,tien-do,cai-dat,bat-dau').split(',');
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9411');
  const p = b.contexts()[0].pages()[0];
  await p.reload({ waitUntil: 'networkidle' });
  let total = 0;
  for (const r of routes) {
    await p.evaluate(h => { location.hash = h; }, '#/' + r); await p.waitForTimeout(600);
    let out = '';
    try { out = execFileSync('npx', ['-y', 'impeccable', 'detect', '--json', '--cdp', '9411', '--target', '#/' + r], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { out = (e.stdout || '') + ''; if (!out.includes('[')) { console.log(r, 'ERR', (e.stderr || '').slice(0, 300)); continue; } }
    const d = JSON.parse(out.slice(out.indexOf('[')));
    console.log(`== ${r}: ${d.length}`); total += d.length;
    d.forEach(f => { delete f.description; delete f.name; delete f.category; console.log('  ', JSON.stringify(f).slice(0, 420)); });
  }
  console.log('TOTAL', total); await b.close().catch(() => { }); process.exit(0);
})();
