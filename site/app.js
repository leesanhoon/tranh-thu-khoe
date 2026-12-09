// Khung app: lưu trữ, điều hướng, tiện ích, màn tập, nhắc giờ.
(function () {
  const KEY = 'tranhthu-v1';
  const E = window.Engine, EX = window.EX;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const DOW_FULL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

  const Store = {
    s: null,
    load() {
      try { this.s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { this.s = null; }
      if (!this.s || this.s.v !== 1) this.s = { v: 1, onboarded: false, profile: null, log: {}, seeds: {} };
      return this.s;
    },
    save() { localStorage.setItem(KEY, JSON.stringify(this.s)); },
    reset() { localStorage.removeItem(KEY); this.load(); }
  };
  Store.load();
  // Nhận dữ liệu chuyển từ địa chỉ cũ (tranhthu.tanninh.id.vn) qua #nhan=<base64>
  (function importFromOldDomain() {
    const m = location.hash.match(/^#nhan=([^&]+)(?:&to=(.*))?$/); if (!m) return;
    let ok = false;
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1])))));
      const mine = Store.s, theirs = Object.keys(data.log || {}).length;
      if (data && data.v === 1 && (!mine.onboarded || Object.keys(mine.log || {}).length < theirs)) { Store.s = data; Store.save(); ok = true; }
    } catch (e) { }
    history.replaceState(null, '', location.pathname + location.search + (m[2] ? decodeURIComponent(m[2]) : ''));
    if (ok) setTimeout(() => toast('Đã chuyển lịch và lịch sử tập từ địa chỉ cũ ✓', 4000), 600);
  })();

  function defaultProfile(preset) {
    return { name: '', preset: preset || 'hanh-chinh', week: E.presetWeek(preset || 'hanh-chinh'), overrides: {}, targetMin: 20, maxSessions: 3,
      level: 1, limits: [], goal: 'khoe', place: 'h', micro: true, windDown: true, remind: false, voice: true };
  }
  const todayKey = () => E.dateKey(new Date());
  const addDays = (key, n) => { const d = E.parseKey(key); d.setDate(d.getDate() + n); return E.dateKey(d); };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const dayLabel = key => { const d = E.parseKey(key); const t = todayKey(); return (key === t ? 'Hôm nay, ' : key === addDays(t, 1) ? 'Ngày mai, ' : key === addDays(t, -1) ? 'Hôm qua, ' : '') + DOW_FULL[d.getDay()].toLowerCase() + ' ' + d.getDate() + '/' + (d.getMonth() + 1); };
  // Vị trí của "bây giờ" trên trục phút của ngày (ngày ca đêm kéo qua nửa đêm)
  function nowOnAxis(p) {
    const t = todayKey(); let n = nowMin();
    if (p.key === t) return n < p.nd.wake && p.nd.sleep > 1440 ? null : n;
    if (p.key === addDays(t, -1) && p.nd.sleep > 1440 && n + 1440 < p.nd.sleep) return n + 1440;
    return null;
  }
  const axis = (p, hhmm) => { const m = E.toMin(hhmm); return m < p.nd.wake ? m + 1440 : m; };
  function planFor(key) { return E.plan(Store.s.profile, key); }
  function routine(sess) { return E.buildRoutine(sess, Store.s.profile, EX.LIST, Store.s.seeds[sess.id] || 0); }
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  function toast(msg, ms) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms || 2600);
  }

  // ===== Âm thanh, giọng đọc =====
  let actx = null;
  function beep(freq, len) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq || 880; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + (len || 0.18));
      o.start(); o.stop(actx.currentTime + (len || 0.18));
    } catch (e) { }
  }
  function say(text) {
    if (!Store.s.profile.voice || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'vi-VN'; u.rate = 1.05;
      const v = speechSynthesis.getVoices().find(v => /^vi/i.test(v.lang)); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { }
  }

  // ===== Màn tập theo giờ =====
  let P = null;
  function openPlayer(sess) {
    const r = routine(sess);
    P = { sess, steps: r.steps, i: 0, left: r.steps[0].secs, total: r.total, elapsed: 0, paused: false, timer: null, lock: null };
    const el = document.createElement('div'); el.className = 'player'; el.id = 'player'; document.body.appendChild(el);
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { P && (P.lock = l); }).catch(() => { }); } catch (e) { }
    announce(); drawPlayer();
    P.timer = setInterval(tick, 1000);
  }
  function stepInfo(st) {
    if (st.ex === 'nghi') return { n: 'Nghỉ', e: '😮‍💨', st: ['Thở đều, uống ngụm nước.', 'Chuẩn bị cho bài tiếp theo.'] };
    return EX.byId[st.ex];
  }
  const KLBL = { warm: 'Khởi động', work: 'Tập', rest: 'Nghỉ ngắn', cool: 'Giãn cơ' };
  function announce() {
    const st = P.steps[P.i], x = stepInfo(st);
    beep(st.kind === 'rest' ? 520 : 880, 0.25);
    if (navigator.vibrate) navigator.vibrate(st.kind === 'rest' ? 120 : [80, 60, 80]);
    say(st.kind === 'rest' ? 'Nghỉ. Tiếp theo: ' + (P.steps[P.i + 1] ? stepInfo(P.steps[P.i + 1]).n : '') : x.n + ', ' + st.secs + ' giây');
  }
  function drawPlayer() {
    const el = $('#player'); if (!el || !P) return;
    const st = P.steps[P.i], x = stepInfo(st), nx = P.steps[P.i + 1];
    el.classList.toggle('rest', st.kind === 'rest');
    el.innerHTML = `
      <div class="top"><button data-a="close">✕ Dừng</button><span class="small">Bước ${P.i + 1}/${P.steps.length} · còn ${mmss(Math.max(0, P.total - P.elapsed))}</span></div>
      <div class="bar"><i style="width:${(P.elapsed / P.total * 100).toFixed(1)}%"></i></div>
      <div class="mid">
        <div class="kind">${KLBL[st.kind]}</div>
        <div class="emo">${x.e}</div>
        <div class="ex">${esc(x.n)}</div>
        <div class="clock">${mmss(P.left)}</div>
        <ol>${x.st.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        ${nx ? `<div class="nxt">Tiếp theo: ${esc(stepInfo(nx).n)}</div>` : '<div class="nxt">Bài cuối, cố lên!</div>'}
      </div>
      <div class="ctl"><button data-a="prev">⏮ Lùi</button><button class="main" data-a="pause">${P.paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}</button><button data-a="next">Bỏ qua ⏭</button></div>`;
    el.onclick = e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'close') { if (confirm('Dừng buổi tập? Phần đã tập không được tính.')) closePlayer(); }
      if (a.dataset.a === 'pause') { P.paused = !P.paused; drawPlayer(); }
      if (a.dataset.a === 'next') go(P.i + 1);
      if (a.dataset.a === 'prev') go(Math.max(0, P.i - 1));
    };
  }
  function go(i) {
    if (i >= P.steps.length) return finish();
    P.elapsed = P.steps.slice(0, i).reduce((t, s) => t + s.secs, 0);
    P.i = i; P.left = P.steps[i].secs; announce(); drawPlayer();
  }
  function tick() {
    if (!P || P.paused) return;
    P.left--; P.elapsed++;
    if (P.left > 0 && P.left <= 3) beep(660, 0.08);
    if (P.left <= 0) return go(P.i + 1);
    drawPlayer();
  }
  function finish() {
    const s = P.sess; closePlayer();
    mark(s, 'done'); beep(1046, 0.4); say('Xong rồi. Giỏi lắm!');
    toast('🎉 Xong buổi ' + s.dur + ' phút!');
  }
  function closePlayer() {
    if (!P) return; clearInterval(P.timer); try { P.lock && P.lock.release(); } catch (e) { }
    try { speechSynthesis.cancel(); } catch (e) { }
    P = null; const el = $('#player'); el && el.remove(); render();
  }
  function mark(sess, status) {
    if (status) Store.s.log[sess.id] = { status, at: Date.now(), dur: sess.dur, type: sess.type };
    else delete Store.s.log[sess.id];
    Store.save(); render();
  }

  // ===== Nhắc giờ (khi trang đang mở) =====
  const notified = new Set();
  function checkReminders() {
    const s = Store.s; if (!s.onboarded || !s.profile.remind || (window.NATIVE && window.NATIVE.isNative)) return;
    const keys = [todayKey(), addDays(todayKey(), -1)];
    for (const k of keys) {
      const p = planFor(k), n = nowOnAxis(p); if (n == null) continue;
      for (const x of p.sessions) {
        const a = axis(p, x.start);
        if (n >= a && n < a + 2 && !s.log[x.id] && !notified.has(x.id)) {
          notified.add(x.id);
          const msg = `${x.start} · ${x.title} (${x.dur} phút)`;
          toast('⏰ Tới giờ: ' + msg, 6000); beep(880, 0.3);
          try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Tới giờ vận động', { body: msg, icon: 'icon-192.png', tag: x.id }); } catch (e) { }
        }
      }
    }
  }
  setInterval(() => { checkReminders(); if (location.hash.startsWith('#/hom-nay') || location.hash === '' || location.hash === '#/') { if (!P && !document.querySelector('.sheet-bg') && !document.activeElement.matches('input,select')) render(); } }, 30000);

  // ===== Xuất lịch .ics để điện thoại tự nhắc =====
  function icsFor(days) {
    const pad = n => String(n).padStart(2, '0');
    const stamp = d => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//tranhthu//vi', 'CALSCALE:GREGORIAN'];
    const now = stamp(new Date());
    for (let i = 0; i < days; i++) {
      const k = addDays(todayKey(), i), p = planFor(k);
      for (const x of p.sessions.filter(x => x.type !== 'micro')) {
        const d = E.parseKey(k); d.setMinutes(axis(p, x.start)); const e = new Date(d.getTime() + x.dur * 60000);
        L.push('BEGIN:VEVENT', 'UID:' + x.id + '@tranhthu', 'DTSTAMP:' + now, 'DTSTART:' + stamp(d), 'DTEND:' + stamp(e),
          'SUMMARY:🏃 ' + x.title + ' (' + x.dur + ' phút)', 'DESCRIPTION:Mở https://suckhoe.tanninh.id.vn để tập theo hướng dẫn.',
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Tới giờ vận động', 'TRIGGER:-PT0M', 'END:VALARM', 'END:VEVENT');
      }
    }
    L.push('END:VCALENDAR');
    const blob = new Blob([L.join('\r\n')], { type: 'text/calendar' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'suc-khoe-' + todayKey() + '.ics';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ===== Điều hướng =====
  const routes = {};
  function render() {
    const s = Store.s; let h = location.hash.replace(/^#\/?/, '') || 'hom-nay';
    let [name, arg] = h.split('/');
    if (!s.onboarded && name !== 'bat-dau') { location.replace('#/bat-dau'); name = 'bat-dau'; }
    const tabs = $('#tabs'); tabs.hidden = !s.onboarded || name === 'bat-dau';
    tabs.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.t === name));
    const fn = routes[name] || routes['hom-nay'];
    const app = $('#app'); app.onclick = app.onchange = app.onkeydown = null;
    if (app._edC) { app.removeEventListener('click', app._edC); app.removeEventListener('change', app._edG); app._edC = null; }
    app.innerHTML = fn(arg) || '';
    fn.after && fn.after(arg);
  }
  window.addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); });
  window.addEventListener('storage', e => { if (e.key === KEY) { Store.load(); render(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !P) render(); });

  window.A = { Store, E, EX, $, esc, DOW, DOW_FULL, defaultProfile, todayKey, addDays, nowMin, nowOnAxis, axis, dayLabel, planFor, routine, mmss,
    toast, openPlayer, mark, icsFor, routes, render, stepInfo };
  window.addEventListener('DOMContentLoaded', render);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
