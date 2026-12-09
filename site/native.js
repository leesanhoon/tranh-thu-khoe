// Chỉ chạy khi mở trong app Android (Capacitor). Trên web file này không làm gì.
(function () {
  const C = window.Capacitor;
  const isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  window.NATIVE = { isNative, resync: () => { } };
  if (!isNative) return;
  document.documentElement.classList.add('native');
  const LN = C.Plugins.LocalNotifications, App = C.Plugins.App;
  const hash = s => { let h = 0; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return Math.abs(h) % 2000000000 + 1; };
  let busy = false, again = false;

  // Đặt lịch thông báo cho các buổi trong 7 ngày tới. Điện thoại tự báo kể cả khi đóng app.
  async function resync() {
    if (busy) { again = true; return; } busy = true;
    try {
      const A = window.A, s = A.Store.s;
      const pend = await LN.getPending();
      if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      if (!s.onboarded || !s.profile.remind) return;
      const perm = await LN.checkPermissions();
      if (perm.display !== 'granted') return;
      const now = Date.now(), list = [];
      for (let i = -1; i < 7; i++) {
        const k = A.addDays(A.todayKey(), i), p = A.planFor(k);
        for (const x of p.sessions) {
          if (x.type === 'micro' || s.log[x.id]) continue;
          const d = A.E.parseKey(k); d.setMinutes(A.axis(p, x.start));
          if (d.getTime() <= now + 30000) continue;
          list.push({ id: hash(x.id), title: 'Tới giờ vận động · ' + x.dur + ' phút', body: x.start + ' · ' + x.title + '. Mở app để tập theo hướng dẫn.',
            schedule: { at: d, allowWhileIdle: true }, extra: { sid: x.id }, smallIcon: 'ic_stat_notify', iconColor: '#0f766e', channelId: 'buoi-tap' });
        }
      }
      list.sort((a, b) => a.schedule.at - b.schedule.at);
      if (list.length) await LN.schedule({ notifications: list.slice(0, 60) });
    } catch (e) { console.warn('resync', e); }
    finally { busy = false; if (again) { again = false; resync(); } }
  }
  async function askPermission() {
    try {
      let p = await LN.checkPermissions();
      if (p.display !== 'granted') p = await LN.requestPermissions();
      return p.display === 'granted';
    } catch (e) { return false; }
  }
  window.NATIVE.resync = resync;
  window.NATIVE.askPermission = askPermission;

  window.addEventListener('DOMContentLoaded', async () => {
    try { await LN.createChannel({ id: 'buoi-tap', name: 'Nhắc giờ tập', description: 'Báo khi tới buổi tập đã xếp', importance: 4, visibility: 1, vibration: true }); } catch (e) { }
    // Lưu dữ liệu = đặt lại thông báo
    const save = window.A.Store.save.bind(window.A.Store);
    window.A.Store.save = function () { save(); clearTimeout(window.A._rs); window.A._rs = setTimeout(resync, 400); };
    resync();
  });
  // Bấm vào thông báo → mở đúng buổi tập
  LN.addListener('localNotificationActionPerformed', ev => {
    const sid = ev.notification && ev.notification.extra && ev.notification.extra.sid; if (!sid) return;
    location.hash = '#/hom-nay/' + sid.split('@')[0];
    setTimeout(() => window.A.openSheet && window.A.openSheet(sid), 300);
  });
  App.addListener('appStateChange', st => { if (st.isActive) { window.A.render(); resync(); } });
  // Nút Back của Android: đóng màn tập / bảng chi tiết trước, rồi mới lùi trang / thoát
  App.addListener('backButton', () => {
    const pl = document.getElementById('player');
    if (pl) { const b = pl.querySelector('[data-a=close]'); b && b.click(); return; }
    const sh = document.querySelector('.sheet-bg'); if (sh) { sh.remove(); return; }
    const h = location.hash;
    if (h && !/^#\/(hom-nay)?$/.test(h) && !h.startsWith('#/bat-dau')) { location.hash = '#/hom-nay'; return; }
    App.minimizeApp ? App.minimizeApp() : App.exitApp();
  });
})();
