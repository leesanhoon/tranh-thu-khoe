// Kiểm chuyển địa chỉ: dữ liệu ở tranhthu.* đi theo sang suckhoe.*, đường dẫn con giữ nguyên.
const { chromium } = require(process.env.PW_CORE);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? '✓' : '✗', m); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  // Giả lập người dùng cũ: có dữ liệu ở địa chỉ cũ (đặt trên trang 404 của địa chỉ cũ, trước khi script chuyển chạy)
  await p.route('https://tranhthu.tanninh.id.vn/__seed', r => r.fulfill({ contentType: 'text/html', body: '<html></html>' }));
  await p.goto('https://tranhthu.tanninh.id.vn/__seed');
  const WEEK = require('../site/engine.js').presetWeek('tu-do');
  await p.evaluate(WEEK => {
    const s = { v: 1, onboarded: true, log: { '2026-12-08@0700': { status: 'done', dur: 15, type: 'main' } }, seeds: {},
      profile: { name: 'Hoon', preset: 'tu-do', week: WEEK, overrides: {}, targetMin: 25, maxSessions: 3, level: 2, limits: ['knee'], goal: 'lung', place: 'h', micro: true, windDown: true, remind: false, voice: true } };
    localStorage.setItem('tranhthu-v1', JSON.stringify(s));
  }, WEEK);
  await p.unroute('https://tranhthu.tanninh.id.vn/__seed');
  await p.goto('https://tranhthu.tanninh.id.vn/?x=' + Date.now());
  await p.waitForURL(/suckhoe\.tanninh\.id\.vn/, { timeout: 15000 }); await p.waitForLoadState('networkidle'); await p.waitForTimeout(800);
  const st = await p.evaluate(() => ({ url: location.href, s: JSON.parse(localStorage.getItem('tranhthu-v1') || 'null') }));
  ok(st.url.startsWith('https://suckhoe.tanninh.id.vn/') && !st.url.includes('nhan='), 'Địa chỉ cũ → suckhoe, link gọn: ' + st.url);
  ok(st.s && st.s.profile.name === 'Hoon' && st.s.profile.goal === 'lung' && st.s.log['2026-12-08@0700'], 'Dữ liệu (tên, mục tiêu, lịch sử) đã sang địa chỉ mới');
  ok(await p.locator('text=Đã chuyển lịch').count() === 1, 'Hiện thông báo đã chuyển dữ liệu');
  ok((await p.locator('body').innerText()).includes('Chào Hoon'), 'Trang mới hiện đúng người dùng');
  // Đường dẫn con
  const p2 = await ctx.newPage();
  await p2.goto('https://tranhthu.tanninh.id.vn/tai-app/'); await p2.waitForURL(/suckhoe\.tanninh\.id\.vn\/tai-app\//, { timeout: 15000 });
  ok(true, 'tranhthu/tai-app/ → suckhoe/tai-app/');
  // Người dùng mới (không có dữ liệu) → vào thẳng
  const c3 = await b.newContext(); const p3 = await c3.newPage();
  await p3.goto('https://tranhthu.tanninh.id.vn/'); await p3.waitForURL(/suckhoe\.tanninh\.id\.vn\/#\/bat-dau/, { timeout: 15000 });
  ok(true, 'Người mới → màn Bắt đầu ở địa chỉ mới');
  ok(errs.length === 0, 'Không lỗi JS ' + errs.join('|'));
  await b.close(); console.log(fails.length ? fails.length + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error('✗', e.message); process.exit(2); });
