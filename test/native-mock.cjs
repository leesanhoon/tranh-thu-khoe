// Kiểm native.js bằng Capacitor giả: đặt lịch thông báo, bấm thông báo, nút Back.
// PW_CORE=... CHROME=... node test/native-mock.cjs <base>
const { chromium } = require(process.env.PW_CORE);
const BASE = process.argv[2] || 'http://127.0.0.1:8110/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctx.addInitScript(() => {
    const L = {}, on = (n, f) => { (L[n] = L[n] || []).push(f); return Promise.resolve({ remove() { } }); };
    window.__mock = { pending: [], scheduled: [], perm: 'prompt', fire: (n, x) => (L[n] || []).forEach(f => f(x)), minimized: 0 };
    const M = window.__mock;
    window.Capacitor = { isNativePlatform: () => true, Plugins: {
      LocalNotifications: {
        createChannel: async () => { }, checkPermissions: async () => ({ display: M.perm }),
        requestPermissions: async () => { M.perm = 'granted'; return { display: 'granted' }; },
        getPending: async () => ({ notifications: M.pending.map(n => ({ id: n.id })) }),
        cancel: async ({ notifications }) => { const ids = new Set(notifications.map(n => n.id)); M.pending = M.pending.filter(n => !ids.has(n.id)); },
        schedule: async ({ notifications }) => { M.pending.push(...notifications); M.scheduled.push(notifications.length); },
        addListener: on },
      App: { addListener: on, minimizeApp: async () => { M.minimized++; } } } };
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? '✓' : '✗', m); };
  await p.goto(BASE, { waitUntil: 'networkidle' });
  ok(await p.evaluate(() => document.documentElement.classList.contains('native')), 'Nhận ra đang chạy trong app');
  ok(await p.locator('text=Tải app để được nhắc giờ').count() === 0, 'Trong app không hiện link tải app');
  for (let i = 0; i < 3; i++) await p.click('[data-a=next]');
  await p.click('[data-a=next]'); await p.waitForSelector('.tl'); await p.waitForTimeout(1200);
  const st = await p.evaluate(() => ({ perm: __mock.perm, n: __mock.pending.length, first: __mock.pending[0], remind: A.Store.s.profile.remind, allFuture: __mock.pending.every(x => new Date(x.schedule.at) > new Date()), uniq: new Set(__mock.pending.map(x => x.id)).size }));
  ok(st.perm === 'granted' && st.remind, 'Thiết lập xong → xin quyền và bật nhắc');
  ok(st.n >= 10 && st.allFuture && st.uniq === st.n, `Đặt ${st.n} thông báo 7 ngày, đều ở tương lai, không trùng id`);
  console.log('   ví dụ:', st.first && st.first.title, '|', st.first && st.first.body, '|', st.first && new Date(st.first.schedule.at).toLocaleString('vi-VN'));
  // Đánh dấu xong một buổi → thông báo buổi đó bị gỡ
  const sid = st.first.extra.sid;
  await p.evaluate(s => { A.Store.s.log[s] = { status: 'done', dur: 5 }; A.Store.save(); }, sid); await p.waitForTimeout(900);
  ok(await p.evaluate(s => !__mock.pending.some(x => x.extra.sid === s), sid), 'Đã tập → gỡ thông báo buổi đó');
  await p.evaluate(s => { delete A.Store.s.log[s]; A.Store.save(); }, sid); await p.waitForTimeout(900);
  // Bấm thông báo → mở buổi
  await p.evaluate(s => __mock.fire('localNotificationActionPerformed', { notification: { extra: { sid: s } } }), sid);
  await p.waitForTimeout(700);
  ok(await p.locator('.sheet').count() === 1 && p.url().includes(sid.split('@')[0]), 'Bấm thông báo → mở đúng ngày + buổi');
  // Back: đóng sheet
  await p.evaluate(() => __mock.fire('backButton')); await p.waitForTimeout(200);
  ok(await p.locator('.sheet').count() === 0, 'Back đóng bảng chi tiết');
  await p.goto(BASE + '#/cai-dat'); await p.waitForTimeout(300);
  ok(await p.locator('text=Tải app Android').count() === 0 && await p.locator('[data-a=ics]').count() === 0, 'Cài đặt trong app: ẩn tải app + file lịch');
  ok((await p.locator('text=Điện thoại tự báo').count()) === 1, 'Mô tả nhắc giờ kiểu app');
  await p.evaluate(() => __mock.fire('backButton')); await p.waitForTimeout(200);
  ok(p.url().endsWith('#/hom-nay'), 'Back ở trang khác → về Hôm nay');
  await p.evaluate(() => __mock.fire('backButton')); await p.waitForTimeout(200);
  ok(await p.evaluate(() => __mock.minimized) === 1, 'Back ở Hôm nay → thu nhỏ app');
  // Tắt nhắc → gỡ hết
  await p.goto(BASE + '#/cai-dat'); await p.waitForTimeout(300);
  await p.locator('.choice', { hasText: 'Thông báo khi tới giờ' }).click(); await p.waitForTimeout(1000);
  ok(await p.evaluate(() => __mock.pending.length) === 0, 'Tắt nhắc → gỡ hết thông báo');
  ok(errs.length === 0, 'Không lỗi JS ' + errs.join(' | '));
  await b.close(); console.log(fails.length ? fails.length + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exit(fails.length ? 1 : 0);
})();
