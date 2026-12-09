// Bộ não: đọc lịch trong ngày, tìm khoảng trống, xếp buổi tập và soạn bài.
// Thuần JS, không đụng DOM, để chạy được cả trong trình duyệt và Node (test).
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const toMin = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
  const fmt = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  const dateKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  function rng(seed) {
    let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    let x = (h >>> 0) || 1;
    return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  }

  const KIND = { work: 'Làm việc', study: 'Học', meal: 'Ăn uống', commute: 'Di chuyển', busy: 'Bận việc khác' };
  const B = (start, end, label, kind) => ({ start, end, label, kind });
  const off = (wake, sleep) => ({ wake, sleep, blocks: [B('07:30', '08:00', 'Ăn sáng', 'meal'), B('11:30', '12:15', 'Ăn trưa', 'meal'), B('18:30', '19:15', 'Ăn tối', 'meal')] });
  // Mẫu lịch có sẵn. Ngày theo getDay(): 0 = Chủ nhật.
  const PRESETS = {
    'hanh-chinh': { name: 'Giờ hành chính 8h–17h', work: [1, 2, 3, 4, 5], day: () => ({ wake: '06:30', sleep: '23:00', blocks: [
      B('06:45', '07:15', 'Ăn sáng', 'meal'), B('07:30', '08:00', 'Đi làm', 'commute'), B('08:00', '12:00', 'Làm việc', 'work'),
      B('12:00', '12:40', 'Ăn trưa', 'meal'), B('13:00', '17:00', 'Làm việc', 'work'), B('17:00', '17:40', 'Về nhà', 'commute'), B('18:45', '19:30', 'Ăn tối', 'meal')] }), rest: () => off('07:00', '23:00') },
    'ca-sang': { name: 'Ca sáng 6h–14h', work: [1, 2, 3, 4, 5, 6], day: () => ({ wake: '05:00', sleep: '22:00', blocks: [
      B('05:20', '05:50', 'Đi làm', 'commute'), B('06:00', '14:00', 'Ca sáng', 'work'), B('14:00', '14:30', 'Về nhà', 'commute'),
      B('14:40', '15:20', 'Ăn trưa', 'meal'), B('18:30', '19:15', 'Ăn tối', 'meal')] }), rest: () => off('06:30', '22:30') },
    'ca-chieu': { name: 'Ca chiều 14h–22h', work: [1, 2, 3, 4, 5, 6], day: () => ({ wake: '07:30', sleep: '00:30', blocks: [
      B('08:00', '08:30', 'Ăn sáng', 'meal'), B('11:30', '12:15', 'Ăn trưa', 'meal'), B('13:20', '14:00', 'Đi làm', 'commute'),
      B('14:00', '22:00', 'Ca chiều', 'work'), B('22:00', '22:40', 'Về nhà', 'commute')] }), rest: () => off('07:30', '23:30') },
    'ca-dem': { name: 'Ca đêm 22h–6h', work: [1, 2, 3, 4, 5, 6], day: () => ({ wake: '14:00', sleep: '07:30', blocks: [
      B('14:30', '15:00', 'Ăn trưa', 'meal'), B('18:30', '19:15', 'Ăn tối', 'meal'), B('21:20', '22:00', 'Đi làm', 'commute'),
      B('22:00', '06:00', 'Ca đêm', 'work'), B('06:00', '06:40', 'Về nhà', 'commute')] }), rest: () => off('08:00', '23:00') },
    'tu-do': { name: 'Ở nhà / tự do', work: [], day: () => off('06:30', '22:30'), rest: () => off('06:30', '22:30') }
  };
  function presetWeek(key) {
    const p = PRESETS[key] || PRESETS['hanh-chinh']; const w = {};
    for (let d = 0; d < 7; d++) w[d] = p.work.includes(d) ? p.day() : p.rest();
    return w;
  }

  // Chuẩn hoá: trục phút bắt đầu từ giờ dậy, giờ ngủ có thể qua nửa đêm.
  function normDay(day) {
    const wake = toMin(day.wake); let sleep = toMin(day.sleep); if (sleep <= wake) sleep += 1440;
    const blocks = (day.blocks || []).filter(b => b.start && b.end).map(b => {
      let s = toMin(b.start); if (s < wake) s += 1440; let e = toMin(b.end); while (e <= s) e += 1440;
      return { ...b, s: Math.max(s, wake), e: Math.min(e, sleep) };
    }).filter(b => b.e > b.s).sort((a, b) => a.s - b.s);
    return { wake, sleep, blocks };
  }
  function findGaps(nd) {
    const gaps = []; let cur = nd.wake, prev = null;
    for (const b of nd.blocks) {
      if (b.s > cur) gaps.push({ s: cur, e: b.s, prev, next: b });
      if (b.e > cur) { cur = b.e; prev = b; }
    }
    if (nd.sleep > cur) gaps.push({ s: cur, e: nd.sleep, prev, next: null });
    return gaps;
  }

  const BUF = 5;           // phút đệm trước/sau một việc
  const WAKE_BUF = 15;     // vừa dậy: vệ sinh cá nhân
  const MEAL_WAIT = 30;    // sau ăn 30 phút mới tập, trước đó chỉ đi bộ nhẹ
  const SLEEP_CALM = 60;   // 60 phút trước ngủ: chỉ thư giãn
  const SPACING = 90;      // hai buổi chính cách nhau ít nhất 90 phút

  function getDay(profile, key) {
    if (profile.overrides && profile.overrides[key]) return profile.overrides[key];
    return profile.week[parseKey(key).getDay()];
  }

  function titleFor(type, s, nd) {
    if (type === 'walk') return 'Đi bộ nhẹ sau ăn';
    if (type === 'micro') return 'Giải lao tại chỗ';
    if (type === 'wind') return 'Thư giãn trước khi ngủ';
    const fromWake = s - nd.wake, toSleep = nd.sleep - s;
    if (fromWake < 180) return 'Khởi động ngày mới';
    if (toSleep < 240) return 'Vận động buổi tối';
    const h = (s % 1440) / 60;
    if (h >= 10 && h < 14) return 'Nạp năng lượng giữa ngày';
    if (h >= 14 && h < 18) return 'Xả mệt buổi chiều';
    return 'Vận động ngắn';
  }

  // Lập kế hoạch cho một ngày: trả về khoảng trống + các buổi gợi ý.
  function plan(profile, key) {
    const day = getDay(profile, key); const nd = normDay(day); const gaps = findGaps(nd);
    const target = profile.targetMin || 20, maxS = profile.maxSessions || 3;
    const calmStart = nd.sleep - SLEEP_CALM;
    const cands = [];
    for (const g of gaps) {
      let s = g.s + (g.prev ? BUF : WAKE_BUF), e = g.e - (g.next ? BUF : 0);
      let type = 'main';
      if (g.prev && g.prev.kind === 'meal') { if (e - (g.prev.e + MEAL_WAIT) >= 5) s = Math.max(s, g.prev.e + MEAL_WAIT); else type = 'walk'; }
      const office = g.prev && g.next && g.prev.kind === 'work' && g.next.kind === 'work';
      const mainEnd = Math.min(e, calmStart);
      if (mainEnd - s >= 5) cands.push({ s, e: mainEnd, len: mainEnd - s, type, place: office ? 'o' : (profile.place || 'h'), gap: g });
    }
    const score = c => {
      let v = Math.min(c.len, 15);
      const fromWake = c.s - nd.wake, toSleep = nd.sleep - c.s;
      if (fromWake < 180) v += 6; else if (toSleep < 300) v += 4; else v += 2;
      if (c.type === 'walk') v -= 3;
      return v;
    };
    const chosen = []; let remaining = target;
    for (const c of [...cands].sort((a, b) => score(b) - score(a) || a.s - b.s)) {
      if (chosen.length >= maxS || remaining < 5) break;
      if (chosen.some(x => Math.abs(x.s - c.s) < SPACING)) continue;
      const cap = c.type === 'walk' ? 10 : 15;
      const dur = Math.min(cap, Math.floor(Math.min(c.len, remaining) / 5) * 5);
      if (dur < 5) continue;
      let s = Math.ceil(c.s / 5) * 5; if (s + dur > c.e) s = c.s;
      chosen.push({ s, e: s + dur, dur, type: c.type, place: c.place }); remaining -= dur;
    }
    // Giải lao tại chỗ trong những khối làm việc dài
    if (profile.micro !== false) {
      let n = 0;
      for (const b of nd.blocks.filter(b => b.kind === 'work' || b.kind === 'study')) {
        for (let t = b.s + 110; t + 3 <= b.e - 30 && n < 3; t += 120) { chosen.push({ s: t, e: t + 3, dur: 3, type: 'micro', place: 'o' }); n++; }
      }
    }
    // Thư giãn 5 phút trước khi ngủ
    if (profile.windDown !== false) {
      const t = nd.sleep - 40;
      const inGap = gaps.some(g => g.s <= t && g.e >= t + 5);
      if (inGap && t > nd.wake) chosen.push({ s: t, e: t + 5, dur: 5, type: 'wind', place: profile.place || 'h' });
    }
    const sessions = chosen.sort((a, b) => a.s - b.s).map(x => ({ ...x, late: nd.sleep - x.s < 180, id: key + '@' + fmt(x.s).replace(':', ''), title: titleFor(x.type, x.s, nd), start: fmt(x.s), end: fmt(x.e) }));
    const freeMin = gaps.reduce((t, g) => t + (g.e - g.s), 0);
    return { key, nd, gaps, sessions, freeMin, target, mainMin: sessions.filter(x => x.type === 'main' || x.type === 'walk').reduce((t, x) => t + x.dur, 0) };
  }

  const GOAL_W = {
    'giam-can': { full: 4, legs: 3, core: 2, upper: 1, back: 1 },
    'deo-dai': { full: 3, legs: 2, core: 2, upper: 1, back: 2 },
    'lung': { back: 4, core: 3, legs: 1, full: 1, upper: 1 },
    'khoe': { legs: 3, upper: 3, core: 2, full: 2, back: 1 }
  };

  // Soạn bài tập cho một buổi. seed đổi thì bài đổi ("Đổi bài khác").
  function buildRoutine(session, profile, lib, seed) {
    const R = rng(session.id + '|' + (seed || 0));
    const lim = profile.limits || [], lv = profile.level || 1;
    const late = !!session.late;
    const ok = (x, role) => x.r.includes(role) && x.p.includes(session.place) && x.lv <= lv &&
      !(x.av || '').split(' ').some(a => a && lim.includes(a)) &&
      (session.place !== 'o' || (x.q && !x.s)) && (!late || x.i <= 2);
    const pick = (pool, n, used) => {
      const out = []; let p = pool.filter(x => !used.has(x.id));
      if (!p.length) p = pool.slice();
      for (let i = 0; i < n && p.length; i++) {
        const x = p.splice(Math.floor(R() * p.length), 1)[0]; out.push(x); used.add(x.id);
        if (!p.length) p = pool.filter(y => !out.includes(y));
      }
      return out;
    };
    const used = new Set(); const steps = [];
    const add = (x, secs, kind) => steps.push({ ex: x.id, secs, kind });
    const T = session.dur * 60;
    if (session.type === 'micro') { pick(lib.filter(x => ok(x, 'x')), 3, used).forEach(x => add(x, 60, 'work')); }
    else if (session.type === 'wind') { pick(lib.filter(x => ok(x, 'n')), Math.max(2, Math.round(T / 60 / 2)), used).forEach((x, i, a) => add(x, Math.round(T / a.length), 'cool')); }
    else if (session.type === 'walk') {
      const walk = lib.find(x => x.id === 'di-bo-nhe');
      add(walk, T - 60, 'work'); pick(lib.filter(x => ok(x, 'c')), 1, used).forEach(x => add(x, 60, 'cool'));
    } else {
      const warm = pick(lib.filter(x => ok(x, 'w')), 2, used); warm.forEach(x => add(x, 30, 'warm'));
      const rounds = Math.max(1, Math.round((T - 120) / 60));
      const w = GOAL_W[profile.goal] || GOAL_W.khoe;
      const main = lib.filter(x => ok(x, 'm'));
      const bag = []; main.forEach(x => { for (let k = 0; k < (w[x.a] || 1) * (x.i === 3 && lv < 3 ? 1 : 2); k++) bag.push(x); });
      const order = []; let last = null;
      const distinct = new Set(main.map(x => x.id)).size;
      for (let i = 0; i < rounds && bag.length; i++) {
        let x, tries = 0;
        do { x = bag[Math.floor(R() * bag.length)]; tries++; } while (tries < 40 && (x === last || (order.includes(x) && order.length < distinct && i < distinct)));
        order.push(x); last = x;
      }
      const workS = lv >= 3 ? 45 : lv === 2 ? 40 : 35;
      order.forEach(x => { add(x, workS, 'work'); add({ id: 'nghi' }, 60 - workS, 'rest'); });
      if (steps.length && steps[steps.length - 1].kind === 'rest') steps.pop();
      pick(lib.filter(x => ok(x, 'c')), 2, used).forEach(x => add(x, 30, 'cool'));
    }
    const total = steps.reduce((t, x) => t + x.secs, 0);
    return { steps, total };
  }

  const api = { toMin, fmt, dateKey, parseKey, rng, KIND, PRESETS, presetWeek, normDay, findGaps, plan, buildRoutine, getDay };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
