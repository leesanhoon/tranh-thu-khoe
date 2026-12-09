// Các màn hình: bắt đầu, hôm nay, lịch, tiến độ, cài đặt.
(function () {
  const { Store, E, EX, $, esc, DOW, DOW_FULL, defaultProfile, todayKey, addDays, nowOnAxis, axis, dayLabel, planFor, routine, mmss, toast, openPlayer, mark, icsFor, routes, render, stepInfo } = window.A;
  const S = () => Store.s, PR = () => Store.s.profile;
  const NATIVE = window.NATIVE || { isNative: false };
  const GOALS = { khoe: ['💪', 'Khoẻ hơn, đỡ mệt', 'Cân bằng tay, chân, bụng'], 'giam-can': ['🔥', 'Giảm cân', 'Nhiều bài toàn thân, tim đập nhanh'], lung: ['🧍', 'Đỡ đau mỏi lưng, vai gáy', 'Ưu tiên lưng, bụng, giãn cơ'], 'deo-dai': ['🫀', 'Dẻo dai, bền sức', 'Toàn thân, nhịp đều'] };
  const LEVELS = { 1: ['🌱', 'Mới bắt đầu', 'Lâu rồi không tập'], 2: ['🌿', 'Thỉnh thoảng tập', 'Tuần 1–2 lần'], 3: ['🌳', 'Tập đều', 'Tuần từ 3 lần'] };
  const LIMITS = { knee: 'Đau gối', back: 'Đau lưng', wrist: 'Đau cổ tay' };
  const TYPE = { main: '🏃 Tập ngắn', walk: '🚶 Đi bộ nhẹ', micro: '🧘 Giải lao', wind: '🌙 Thư giãn' };
  const radio = (name, val, cur, icon, title, sub) => `<label class="choice"><input type="radio" name="${name}" value="${val}" ${String(cur) === String(val) ? 'checked' : ''}><span>${icon} <b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>`;
  const check = (name, val, on, title, sub) => `<label class="choice"><input type="checkbox" name="${name}" value="${val}" ${on ? 'checked' : ''}><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>`;
  const val = (name, root) => { const el = (root || document).querySelector(`[name="${name}"]:checked`); return el ? el.value : null; };
  const vals = (name, root) => [...(root || document).querySelectorAll(`[name="${name}"]:checked`)].map(x => x.value);

  // ===================== BẮT ĐẦU =====================
  let D = null, step = 0;
  routes['bat-dau'] = () => {
    if (!D) { D = PR() ? JSON.parse(JSON.stringify(PR())) : defaultProfile(); step = 0; }
    const dots = `<div class="steps">${[0, 1, 2, 3].map(i => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
    const nav = (back, next) => `<div class="row" style="margin-top:18px">${back ? '<button class="btn-ghost" data-a="back">← Quay lại</button>' : ''}<button class="grow" data-a="next">${next}</button></div>`;
    if (step === 0) return `${dots}
      <h1>Sức Khoẻ</h1>
      <p class="mute">Bạn không thiếu thời gian, chỉ chưa biết chen việc vận động vào đâu. Cho app biết lịch thường ngày, app sẽ tự tìm khoảng trống và gợi ý bài tập 5–15 phút vừa khít.</p>
      <h2>Lịch thường ngày của bạn giống mẫu nào nhất?</h2>
      <div class="choices">${Object.entries(E.PRESETS).map(([k, p]) => radio('preset', k, D.preset, '🗓️', p.name, p.work.length ? p.work.length + ' ngày làm/tuần' : 'Không có giờ làm cố định')).join('')}</div>
      <p class="small mute">Bước sau bạn chỉnh lại giờ cho đúng với mình.</p>
      ${nav(false, 'Tiếp →')}
      ${NATIVE.isNative ? '' : '<p class="small" style="text-align:center;margin-top:16px">Dùng Android? <a href="tai-app/">Tải app để được nhắc giờ</a></p>'}`;
    if (step === 1) {
      const wd = [1, 2, 3, 4, 5, 6, 0].find(d => (E.PRESETS[D.preset].work || []).includes(d));
      const day = D.week[wd == null ? 1 : wd];
      return `${dots}<h1>Một ngày ${wd == null ? 'thường' : 'đi làm'} của bạn</h1>
        <p class="mute">Sửa giờ cho đúng. Thêm hoặc xoá việc bận (đưa đón con, học thêm…). Áp dụng cho mọi ngày ${wd == null ? '' : 'đi làm '}trong tuần; ngày nghỉ và ngày đặc biệt chỉnh sau ở mục <b>Lịch của tôi</b>.</p>
        <div class="ed">${dayEditor(day, 'ob')}</div>
        ${nav(true, 'Tiếp →')}`;
    }
    if (step === 2) return `${dots}<h1>Mục tiêu</h1>
      <h2>Bạn muốn gì nhất?</h2><div class="choices">${Object.entries(GOALS).map(([k, g]) => radio('goal', k, D.goal, g[0], g[1], g[2])).join('')}</div>
      <h2>Mỗi ngày dành bao nhiêu phút?</h2>
      <div class="choices">${[[10, 'Rất bận'], [15, 'Nhẹ nhàng'], [20, 'Vừa phải, nên chọn'], [30, 'Chăm chỉ']].map(([m, t]) => radio('target', m, D.targetMin, '⏱️', m + ' phút', t)).join('')}</div>
      <details class="help"><summary>Vì sao chỉ cần ít phút?</summary>Nhiều buổi ngắn cộng lại vẫn có ích như một buổi dài. Quan trọng là làm đều mỗi ngày. App sẽ chia thành 1–3 buổi, mỗi buổi 5–15 phút.</details>
      ${nav(true, 'Tiếp →')}`;
    return `${dots}<h1>Sức khoẻ của bạn</h1>
      <h2>Bạn đang tập ở mức nào?</h2><div class="choices">${Object.entries(LEVELS).map(([k, l]) => radio('level', k, D.level, l[0], l[1], l[2])).join('')}</div>
      <h2>Có chỗ nào đang đau không?</h2><p class="small mute">App sẽ tránh những bài dễ làm nặng thêm.</p>
      <div class="choices">${Object.entries(LIMITS).map(([k, t]) => check('limits', k, D.limits.includes(k), t)).join('')}</div>
      <h2>Ngoài giờ làm, bạn thường tập ở đâu?</h2>
      <div class="choices">${radio('place', 'h', D.place, '🏠', 'Ở nhà', 'Có chỗ trải thảm')}${radio('place', 'z', D.place, '🌳', 'Ngoài trời', 'Công viên, sân')}</div>
      <div class="note">App chỉ gợi ý bài tập thông thường, không thay lời khuyên của bác sĩ. Nếu đang có bệnh tim mạch, huyết áp hay chấn thương, hãy hỏi bác sĩ trước.</div>
      ${nav(true, '✓ Xếp lịch cho tôi')}`;
  };
  routes['bat-dau'].after = () => {
    const app = $('#app');
    if (step === 1) bindDayEditor(app, () => { });
    app.onclick = e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'back') { step--; render(); return; }
      if (a.dataset.a !== 'next') return;
      if (step === 0) { const p = val('preset'); if (p !== D.preset) { D.preset = p; D.week = E.presetWeek(p); } }
      if (step === 1) {
        const day = readDayEditor(app); const work = E.PRESETS[D.preset].work;
        for (let d = 0; d < 7; d++) if (!work.length || work.includes(d)) D.week[d] = JSON.parse(JSON.stringify(day));
      }
      if (step === 2) { D.goal = val('goal'); D.targetMin = +val('target'); }
      if (step === 3) {
        D.level = +val('level'); D.limits = vals('limits'); D.place = val('place');
        if (window.NATIVE && window.NATIVE.isNative) { D.remind = true; window.NATIVE.askPermission(); }
        S().profile = D; S().onboarded = true; Store.save(); D = null; location.hash = '#/hom-nay'; toast('Đã xếp lịch xong! 🎉'); return;
      }
      step++; window.scrollTo(0, 0); render();
    };
  };

  // ===================== SỬA MỘT NGÀY =====================
  // Chọn giờ bằng 2 ô (giờ 0–23, phút bước 5) để luôn hiện kiểu 24 giờ trên mọi điện thoại
  function tp(name, v, aria) {
    const [h, m] = (v || '00:00').split(':').map(Number); const mm = Math.round(m / 5) * 5 % 60;
    const o = (n, cur) => `<option value="${String(n).padStart(2, '0')}" ${n === cur ? 'selected' : ''}>${String(n).padStart(2, '0')}</option>`;
    return `<span class="tp" data-tp="${name}" role="group" aria-label="${aria}"><select aria-label="${aria} – giờ">${[...Array(24).keys()].map(n => o(n, h)).join('')}</select>:<select aria-label="${aria} – phút">${[...Array(12).keys()].map(n => o(n * 5, mm)).join('')}</select></span>`;
  }
  const tpv = (root, name) => { const s = root.querySelectorAll(`[data-tp="${name}"] select`); return s.length ? s[0].value + ':' + s[1].value : ''; };
  function dayEditor(day, pfx) {
    const kinds = Object.entries(E.KIND);
    return `<div class="row"><div class="grow"><label class="f">Giờ thức dậy</label>${tp('wake', day.wake, 'Giờ thức dậy')}</div>
      <div class="grow"><label class="f">Giờ đi ngủ</label>${tp('sleep', day.sleep, 'Giờ đi ngủ')}</div></div>
      <label class="f">Việc bận trong ngày</label>
      <div class="blks">${day.blocks.map((b, i) => `<div class="blk-wrap" data-i="${i}"><div class="blk">
        <input class="lbl" name="label" value="${esc(b.label)}" placeholder="Tên việc" aria-label="Tên việc">
        <button class="btn-plain" data-a="del" aria-label="Xoá việc này">✕ Xoá</button>
        <div class="times">${tp('start', b.start, 'Bắt đầu')}<span>→</span>${tp('end', b.end, 'Kết thúc')}
        <select name="kind" aria-label="Loại">${kinds.map(([k, t]) => `<option value="${k}" ${k === b.kind ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      </div></div>`).join('')}</div>
      <button class="btn-ghost btn-block" data-a="addblk">+ Thêm việc bận</button>
      <p class="small mute">Chọn đúng loại <b>Ăn uống</b> để app chờ 30 phút sau ăn mới gợi ý tập. Giờ <b>Làm việc</b> dài sẽ có giải lao 3 phút tại chỗ.</p>`;
  }
  function readDayEditor(root) {
    const g = n => tpv(root, n);
    const blocks = [...root.querySelectorAll('.blk-wrap')].map(w => ({ label: w.querySelector('[name=label]').value.trim() || 'Bận', start: tpv(w, 'start'), end: tpv(w, 'end'), kind: w.querySelector('[name=kind]').value })).filter(b => b.start && b.end && b.start !== b.end);
    blocks.sort((a, b) => E.toMin(a.start) - E.toMin(b.start));
    return { wake: g('wake') || '06:30', sleep: g('sleep') || '22:30', blocks };
  }
  function bindDayEditor(root, onChange) {
    if (root._edC) { root.removeEventListener('click', root._edC); root.removeEventListener('change', root._edG); }
    root._edC = e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'del') { a.closest('.blk-wrap').remove(); onChange(); }
      if (a.dataset.a === 'addblk') {
        const day = readDayEditor(root); const last = day.blocks[day.blocks.length - 1];
        const st = last ? E.fmt(E.toMin(last.end) + 30) : '09:00';
        day.blocks.push({ label: '', start: st, end: E.fmt(E.toMin(st) + 60), kind: 'busy' });
        root.querySelector('.ed').innerHTML = dayEditor(day); onChange();
        const ins = root.querySelectorAll('.blk-wrap [name=label]'); ins[ins.length - 1].focus();
      }
    };
    root._edG = e => { if (e.target.closest('.ed')) onChange(); };
    root.addEventListener('click', root._edC); root.addEventListener('change', root._edG);
  }

  // ===================== HÔM NAY =====================
  let sel = null;
  routes['hom-nay'] = arg => {
    const t = todayKey(); sel = arg || t;
    const pr = PR(), p = planFor(sel), log = S().log;
    const done = p.sessions.filter(x => log[x.id] && log[x.id].status === 'done').reduce((s, x) => s + x.dur, 0);
    const pct = Math.min(100, Math.round(done / pr.targetMin * 100));
    const n = nowOnAxis(p);
    const next = p.sessions.find(x => !log[x.id] && (n == null ? sel > t : axis(p, x.end) > n) && x.type !== 'micro') || null;
    const bar = [-1, 0, 1, 2, 3, 4, 5, 6].map(i => { const k = addDays(t, i), d = E.parseKey(k); return `<button class="${k === sel ? 'on' : ''}" data-day="${k}"><small>${i === 0 ? 'Nay' : DOW[d.getDay()]}</small>${d.getDate()}</button>`; }).join('');
    // Dòng thời gian
    const items = [];
    p.nd.blocks.forEach(b => items.push({ t: b.s, h: `<div class="tl-item tl-busy"><span class="tl-time">${E.fmt(b.s)}</span><b>${esc(b.label)}</b> · đến ${E.fmt(b.e)}</div>` }));
    items.push({ t: p.nd.wake - 0.5, h: `<div class="tl-item tl-busy"><span class="tl-time">${E.fmt(p.nd.wake)}</span>☀️ Thức dậy</div>` });
    items.push({ t: p.nd.sleep + 0.5, h: `<div class="tl-item tl-busy"><span class="tl-time">${E.fmt(p.nd.sleep)}</span>😴 Đi ngủ</div>` });
    p.gaps.filter(g => g.e - g.s >= 30 && !p.sessions.some(x => axis(p, x.start) >= g.s && axis(p, x.start) < g.e)).forEach(g => items.push({ t: g.s + 0.1, h: `<div class="tl-item tl-gap"><span class="tl-time">${E.fmt(g.s)}</span>Trống ${g.e - g.s} phút</div>` }));
    p.sessions.forEach(x => {
      const st = log[x.id] ? log[x.id].status : '', a = axis(p, x.start);
      const isNow = n != null && n >= a && n < a + x.dur && !st;
      items.push({ t: a + 0.2, h: `<div class="tl-item tl-s ${x.type} ${st} ${isNow ? 'now' : ''}" data-s="${x.id}" role="button" tabindex="0"><span class="tl-time">${x.start}</span>
        <div class="row"><div class="grow"><b>${esc(x.title)}</b><div class="meta">${TYPE[x.type]} · ${x.dur} phút${x.place === 'o' ? ' · tại chỗ làm' : ''}</div></div>
        ${st === 'done' ? '<span class="pill ok">✓ Xong</span>' : st === 'skip' ? '<span class="pill gray">Bỏ qua</span>' : isNow ? '<span class="pill warn">Bây giờ</span>' : '<span class="pill">Xem ›</span>'}</div></div>` });
    });
    if (n != null) items.push({ t: n + 0.15, h: `<div class="tl-now"><span>${E.fmt(n)}</span></div>` });
    items.sort((a, b) => a.t - b.t);
    const ov = pr.overrides[sel];
    return `<div class="row"><div class="grow"><p class="mute small" style="margin:0">${pr.name ? 'Chào ' + esc(pr.name) + ' 👋' : 'Sức Khoẻ'}</p><h1>${dayLabel(sel)}</h1></div></div>
      <div class="daybar">${bar}</div>
      <div class="card hero"><div class="row"><div class="ring" style="--p:${pct}"><b>${pct}%</b></div><div class="grow">
        <h2>${done >= pr.targetMin ? 'Đạt mục tiêu rồi! 🎉' : `Đã tập ${done}/${pr.targetMin} phút`}</h2>
        <p class="mute small">Ngày này bạn có ${Math.round(p.freeMin / 60 * 10) / 10} giờ trống. App chia ${p.mainMin} phút thành ${p.sessions.filter(x => x.type === 'main' || x.type === 'walk').length} buổi ngắn.</p></div></div>
        ${next ? `<button class="btn-block" style="margin-top:12px;background:#fff;color:#0f766e" data-s="${next.id}">${n != null && n >= axis(p, next.start) ? '▶ Tập ngay' : 'Buổi tới: ' + next.start} · ${esc(next.title)} (${next.dur}′)</button>` : ''}
      </div>
      ${p.mainMin < 10 ? `<div class="note">Ngày này kín lịch quá, gần như không có khoảng trống. Thử 3 phút giải lao tại chỗ, hoặc sửa lịch nếu có việc đã huỷ.</div>` : ''}
      ${ov ? `<div class="note">Ngày này dùng lịch riêng (khác lịch thường). <a href="#/lich/${sel}">Sửa</a></div>` : ''}
      <div class="tl">${items.map(i => i.h).join('')}</div>
      <div class="row" style="margin-top:10px"><a class="btn btn-ghost grow" href="#/lich/${sel}">✏️ Ngày này có việc khác?</a></div>`;
  };
  routes['hom-nay'].after = () => {
    $('#app').onclick = e => {
      const d = e.target.closest('[data-day]'); if (d) { location.hash = '#/hom-nay/' + d.dataset.day; return; }
      const s = e.target.closest('[data-s]'); if (s) openSheet(s.dataset.s);
    };
    $('#app').onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.s) openSheet(e.target.dataset.s); };
    const now = document.querySelector('.tl-now, .tl-s.now'); if (now && sel === todayKey() && !routes['hom-nay']._scrolled) { routes['hom-nay']._scrolled = 1; now.scrollIntoView({ block: 'center' }); }
  };
  window.A.openSheet = id => openSheet(id);
  function openSheet(id) {
    const key = id.split('@')[0], p = planFor(key), x = p.sessions.find(s => s.id === id); if (!x) return;
    const r = routine(x), st = S().log[id];
    const list = [], seen = new Map();
    r.steps.filter(s => s.ex !== 'nghi').forEach(s => { if (seen.has(s.ex)) seen.get(s.ex).n++; else { const o = { s, n: 1 }; seen.set(s.ex, o); list.push(o); } });
    const bg = document.createElement('div'); bg.className = 'sheet-bg';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(x.title)}">
      <div class="row"><div class="grow"><span class="pill">${x.start}–${x.end}</span><h2 style="margin:8px 0 2px">${esc(x.title)}</h2><p class="mute small">${TYPE[x.type]} · ${x.dur} phút · ${r.steps.filter(s => s.ex !== 'nghi').length} lượt${x.place === 'o' ? ' · bài êm, không ra mồ hôi' : ''}</p></div><button class="btn-plain" data-a="x" aria-label="Đóng">✕</button></div>
      ${list.map(({ s, n }) => { const e = stepInfo(s); return `<div class="list-ex"><span class="e">${e.e}</span><div class="grow"><b>${esc(e.n)}</b><div class="small mute">${n > 1 ? n + ' lượt × ' : ''}${s.secs} giây${e.a ? ' · ' + EX.AREA[e.a] : ''}</div></div></div>`; }).join('')}
      ${st ? `<p class="small mute" style="margin-top:12px">${st.status === 'done' ? '✓ Đã tập buổi này.' : 'Đã bỏ qua buổi này.'}</p>
        <button class="btn-ghost btn-block" data-a="undo">↺ Hoàn tác</button>` : `
        <button class="btn-block" style="margin-top:14px" data-a="go">▶ Bắt đầu tập (${x.dur} phút)</button>
        <div class="row" style="margin-top:8px"><button class="btn-ghost grow" data-a="swap">🔀 Đổi bài khác</button><button class="btn-ghost grow" data-a="self">✓ Tôi tự tập rồi</button></div>
        <button class="btn-plain btn-block" data-a="skip">Bỏ qua buổi này</button>`}
    </div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.onclick = e => {
      if (e.target === bg) return close();
      const a = e.target.closest('[data-a]'); if (!a) return;
      const k = a.dataset.a;
      if (k === 'x') close();
      if (k === 'go') { close(); openPlayer(x); }
      if (k === 'swap') { S().seeds[id] = (S().seeds[id] || 0) + 1; Store.save(); close(); openSheet(id); }
      if (k === 'self') { close(); mark(x, 'done'); toast('Ghi nhận ' + x.dur + ' phút 👍'); }
      if (k === 'skip') { close(); mark(x, 'skip'); }
      if (k === 'undo') { close(); mark(x, null); }
    };
  }

  // ===================== LỊCH CỦA TÔI =====================
  let wd = null;
  routes['lich'] = arg => {
    const pr = PR(); const special = arg && /^\d{4}-\d\d-\d\d$/.test(arg) ? arg : null;
    if (wd == null) wd = new Date().getDay();
    const day = special ? (pr.overrides[special] || E.getDay(pr, special)) : pr.week[wd];
    const p = special ? E.plan(pr, special) : null;
    const sp = Object.keys(pr.overrides).filter(k => k >= todayKey()).sort();
    return `<h1>Lịch của tôi</h1>
      ${special ? `<div class="card"><span class="pill warn">Ngày đặc biệt</span><h2 style="margin:8px 0 4px">${dayLabel(special)}</h2>
        <p class="small mute">Chỉ đổi lịch của riêng ngày này (ví dụ: tăng ca, đi đám cưới, nghỉ phép). Lịch thường trong tuần giữ nguyên.</p>
        <div class="ed">${dayEditor(day)}</div>
        <p class="small" id="pv">Sau khi sửa: ${p.sessions.filter(x => x.type !== 'micro').length} buổi, ${p.mainMin} phút.</p>
        <div class="row"><button class="grow" data-a="save-sp">Lưu ngày này</button>${pr.overrides[special] ? '<button class="btn-danger" data-a="del-sp">Về lịch thường</button>' : ''}</div>
        <a class="btn btn-plain btn-block" href="#/hom-nay/${special}">← Xem gợi ý ngày này</a></div>` : `
      <p class="mute">Lịch lặp lại mỗi tuần. Chọn thứ để sửa.</p>
      <div class="daybar">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button class="${d === wd ? 'on' : ''}" data-wd="${d}"><small>${pr.week[d].blocks.some(b => b.kind === 'work') ? 'Làm' : 'Nghỉ'}</small>${DOW[d]}</button>`).join('')}</div>
      <div class="card"><h2 style="margin-top:0">${DOW_FULL[wd]}</h2><div class="ed">${dayEditor(day)}</div>
        <div class="row" style="margin-top:12px"><button class="grow" data-a="save-wd">Lưu ${DOW_FULL[wd].toLowerCase()}</button><button class="btn-ghost" data-a="copy">Chép sang ngày khác…</button></div></div>
      <h2>Ngày đặc biệt</h2>
      <p class="mute small">Có ngày lịch khác thường (tăng ca, đi chơi)? Chọn ngày để sửa riêng.</p>
      <div class="row"><input type="date" id="spd" min="${todayKey()}" value="${addDays(todayKey(), 1)}" aria-label="Chọn ngày"><button data-a="go-sp">Sửa</button></div>
      ${sp.length ? `<div class="card">${sp.map(k => `<div class="list-ex"><span class="e">📌</span><a class="grow" href="#/lich/${k}">${dayLabel(k)}</a></div>`).join('')}</div>` : ''}
      <h2>Đổi cả tuần theo mẫu</h2>
      <div class="row"><select id="preset" aria-label="Lịch mẫu">${Object.entries(E.PRESETS).map(([k, x]) => `<option value="${k}" ${k === pr.preset ? 'selected' : ''}>${x.name}</option>`).join('')}</select><button class="btn-ghost" data-a="preset">Áp dụng</button></div>`}`;
  };
  routes['lich'].after = arg => {
    const app = $('#app'); const pr = PR(); const special = arg && /^\d{4}-\d\d-\d\d$/.test(arg) ? arg : null;
    const preview = () => { if (!special) return; const tmp = JSON.parse(JSON.stringify(pr)); tmp.overrides[special] = readDayEditor(app); const p = E.plan(tmp, special); $('#pv').textContent = `Sau khi sửa: ${p.sessions.filter(x => x.type !== 'micro').length} buổi, ${p.mainMin} phút.`; };
    bindDayEditor(app, preview);
    app.onclick = e => {
      const w = e.target.closest('[data-wd]'); if (w) { wd = +w.dataset.wd; render(); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      const k = a.dataset.a;
      if (k === 'save-wd') { pr.week[wd] = readDayEditor(app); Store.save(); toast('Đã lưu ' + DOW_FULL[wd].toLowerCase()); render(); }
      if (k === 'copy') {
        pr.week[wd] = readDayEditor(app);
        const bg = document.createElement('div'); bg.className = 'sheet-bg';
        bg.innerHTML = `<div class="sheet"><h2 style="margin-top:0">Chép lịch ${DOW_FULL[wd].toLowerCase()} sang:</h2><div class="choices">${[1, 2, 3, 4, 5, 6, 0].filter(d => d !== wd).map(d => check('cp', d, false, DOW_FULL[d])).join('')}</div>
          <div class="row" style="margin-top:14px"><button class="btn-ghost" data-b="x">Huỷ</button><button class="grow" data-b="ok">Chép</button></div></div>`;
        document.body.appendChild(bg);
        bg.onclick = ev => { const b = ev.target.closest('[data-b]'); if (ev.target === bg || (b && b.dataset.b === 'x')) return bg.remove(); if (b) { const ds = vals('cp', bg); ds.forEach(d => { pr.week[d] = JSON.parse(JSON.stringify(pr.week[wd])); }); Store.save(); bg.remove(); toast('Đã chép sang ' + ds.length + ' ngày'); render(); } };
      }
      if (k === 'go-sp') { const v = $('#spd').value; if (v) location.hash = '#/lich/' + v; }
      if (k === 'save-sp') { pr.overrides[special] = readDayEditor(app); Store.save(); toast('Đã lưu lịch riêng'); location.hash = '#/hom-nay/' + special; }
      if (k === 'del-sp') { delete pr.overrides[special]; Store.save(); toast('Đã về lịch thường'); render(); }
      if (k === 'preset') { const v = $('#preset').value; if (confirm('Thay lịch cả tuần bằng mẫu "' + E.PRESETS[v].name + '"? Những gì bạn đã sửa trong tuần sẽ mất.')) { pr.preset = v; pr.week = E.presetWeek(v); Store.save(); toast('Đã đổi lịch'); render(); } }
    };
  };
  // ===================== TIẾN ĐỘ =====================
  routes['tien-do'] = () => {
    const pr = PR(), log = S().log, t = todayKey();
    const byDay = {}; Object.entries(log).forEach(([id, l]) => { if (l.status !== 'done') return; const k = id.split('@')[0]; byDay[k] = (byDay[k] || 0) + l.dur; });
    let streak = 0; for (let i = (byDay[t] ? 0 : 1); ; i++) { if (byDay[addDays(t, -i)]) streak++; else break; }
    const last7 = [6, 5, 4, 3, 2, 1, 0].map(i => addDays(t, -i)); const wk = last7.reduce((s, k) => s + (byDay[k] || 0), 0);
    const mx = Math.max(pr.targetMin, ...last7.map(k => byDay[k] || 0));
    const total = Object.values(log).filter(l => l.status === 'done').length;
    const met = last7.filter(k => (byDay[k] || 0) >= pr.targetMin).length;
    return `<h1>Tiến độ</h1>
      <div class="stats"><div><b>🔥 ${streak}</b><span class="small mute">ngày liên tiếp</span></div><div><b>${wk}′</b><span class="small mute">7 ngày qua</span></div><div><b>${total}</b><span class="small mute">buổi đã tập</span></div></div>
      <div class="card"><h2 class="h3">7 ngày gần đây</h2><p class="small mute">Đạt mục tiêu ${pr.targetMin} phút: ${met}/7 ngày</p>
        <div class="bars">${last7.map(k => { const v = byDay[k] || 0; return `<div><span>${v || ''}</span><i class="${v >= pr.targetMin ? 'full' : ''}" style="height:${Math.round(v / mx * 85)}%"></i>${DOW[E.parseKey(k).getDay()]}</div>`; }).join('')}</div></div>
      <div class="card"><h2 class="h3">Gợi ý</h2><p class="small">${streak >= 3 ? 'Bạn đang giữ nhịp rất tốt. Giữ vậy thêm vài ngày nữa thì việc vận động sẽ thành thói quen.' : total ? 'Không cần tập dài. Chỉ cần giữ ít nhất một buổi 5 phút mỗi ngày để không đứt chuỗi.' : 'Chưa có buổi nào. Mở tab Hôm nay và bấm vào một buổi để bắt đầu, chỉ 5 phút thôi.'}</p></div>`;
  };

  // ===================== CÀI ĐẶT =====================
  routes['cai-dat'] = () => {
    const pr = PR();
    return `<h1>Cài đặt</h1>
      <label class="f">Tên gọi</label><input name="name" value="${esc(pr.name)}" placeholder="Ví dụ: Hoon">
      <h2>Mục tiêu</h2><div class="choices">${Object.entries(GOALS).map(([k, g]) => radio('goal', k, pr.goal, g[0], g[1])).join('')}</div>
      <div class="row"><div class="grow"><label class="f">Phút mỗi ngày</label><select name="targetMin">${[10, 15, 20, 25, 30, 45].map(m => `<option ${m === pr.targetMin ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
        <div class="grow"><label class="f">Tối đa số buổi</label><select name="maxSessions">${[1, 2, 3, 4].map(m => `<option ${m === pr.maxSessions ? 'selected' : ''}>${m}</option>`).join('')}</select></div></div>
      <h2>Sức khoẻ</h2><div class="choices">${Object.entries(LEVELS).map(([k, l]) => radio('level', k, pr.level, l[0], l[1])).join('')}</div>
      <div class="choices" style="margin-top:8px">${Object.entries(LIMITS).map(([k, t]) => check('limits', k, pr.limits.includes(k), t)).join('')}</div>
      <h2>Nơi tập ngoài giờ làm</h2><div class="choices">${radio('place', 'h', pr.place, '🏠', 'Ở nhà')}${radio('place', 'z', pr.place, '🌳', 'Ngoài trời')}</div>
      <h2>Tuỳ chọn</h2><div class="choices">
        ${check('micro', 1, pr.micro, 'Giải lao 3 phút khi làm lâu', 'Đứng dậy, giãn cổ vai')}
        ${check('windDown', 1, pr.windDown, 'Thư giãn trước khi ngủ', 'Hít thở, giãn lưng 5 phút')}
        ${check('voice', 1, pr.voice, 'Đọc tên bài khi tập', 'Dùng giọng đọc của máy')}
        ${check('remind', 1, pr.remind, 'Thông báo khi tới giờ', NATIVE.isNative ? 'Điện thoại tự báo, kể cả khi đóng app' : 'Chỉ khi trang đang mở')}</div>
      ${NATIVE.isNative ? '' : `<div class="card"><h2 class="h3">📱 App cho điện thoại Android</h2><p class="small mute">Cài app để được nhắc đúng giờ kể cả khi tắt màn hình.</p><a class="btn btn-block" href="tai-app/">Tải app Android</a></div>`}
      ${NATIVE.isNative ? '' : `<div class="card"><h2 class="h3">📅 Nhắc giờ bằng lịch điện thoại</h2><p class="small mute">Cách nhắc chắc chắn nhất: tải lịch tập 7 ngày tới rồi mở file, điện thoại sẽ thêm vào ứng dụng Lịch và tự báo đúng giờ, kể cả khi không mở web.</p>
        <button class="btn-ghost btn-block" data-a="ics">Tải lịch tập 7 ngày (.ics)</button></div>`}
      <div class="card"><h2 class="h3">Dữ liệu</h2><p class="small mute">Mọi thứ chỉ lưu trên máy này, không gửi đi đâu. Đổi máy hoặc xoá dữ liệu trình duyệt sẽ mất.</p>
        <div class="row"><a class="btn btn-ghost grow" href="#/bat-dau" data-a="redo">Làm lại từ đầu</a><button class="btn-danger" data-a="reset">Xoá hết</button></div></div>
      <p class="small mute" style="text-align:center">Sức Khoẻ · lấy ý tưởng từ BFit</p>`;
  };
  routes['cai-dat'].after = () => {
    const app = $('#app'), pr = PR();
    app.onchange = e => {
      const n = e.target.name; if (!n) return;
      if (n === 'name') pr.name = e.target.value.trim();
      if (n === 'goal' || n === 'place') pr[n] = e.target.value;
      if (n === 'level' || n === 'targetMin' || n === 'maxSessions') pr[n] = +e.target.value;
      if (n === 'limits') pr.limits = vals('limits');
      if (['micro', 'windDown', 'voice'].includes(n)) pr[n] = e.target.checked;
      if (n === 'remind') {
        pr.remind = e.target.checked;
        if (pr.remind && NATIVE.isNative) NATIVE.askPermission().then(ok => { if (!ok) { toast('Bạn chưa cho phép thông báo. Vào Cài đặt điện thoại → Ứng dụng → Sức Khoẻ → Thông báo để bật.', 5000); } NATIVE.resync(); });
        else if (pr.remind && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().then(p => { if (p !== 'granted') toast('Trình duyệt chưa cho phép thông báo, app sẽ chỉ hiện nhắc trong trang.'); });
      }
      Store.save(); toast('Đã lưu');
    };
    app.onclick = e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'ics') { icsFor(7); toast('Đã tải file lịch, mở file để thêm vào Lịch'); }
      if (a.dataset.a === 'redo') { S().onboarded = false; Store.save(); }
      if (a.dataset.a === 'reset' && confirm('Xoá toàn bộ lịch và lịch sử tập trên máy này?')) { Store.reset(); location.hash = '#/bat-dau'; render(); }
    };
  };
})();
