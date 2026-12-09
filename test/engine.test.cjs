// Chạy: node test/engine.test.cjs
const assert = require('assert');
const E = require('../site/engine.js');
const EX = require('../site/exercises.js');
let fails = 0;
const t = (name, fn) => { try { fn(); console.log('✓', name); } catch (e) { fails++; console.log('✗', name, '\n  ', e.message); } };
const base = k => ({ week: E.presetWeek(k), targetMin: 20, maxSessions: 3, level: 1, limits: [], goal: 'khoe', place: 'h' });
const days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];
const inBlock = (nd, s, e) => nd.blocks.some(b => s < b.e && e > b.s);

for (const k of Object.keys(E.PRESETS)) {
  t(`${k}: buổi không trùng lịch, nằm trong giờ thức, đủ mục tiêu`, () => {
    for (const d of days) {
      const p = E.plan(base(k), d);
      for (const s of p.sessions.filter(x => x.type !== 'micro')) {
        const S = E.toMin(s.start) < p.nd.wake ? E.toMin(s.start) + 1440 : E.toMin(s.start);
        assert(!inBlock(p.nd, S, S + s.dur), `${d} ${s.start} trùng lịch`);
        assert(S >= p.nd.wake && S + s.dur <= p.nd.sleep, `${d} ${s.start} ngoài giờ thức`);
      }
      assert(p.mainMin >= 15, `${d} chỉ được ${p.mainMin} phút`);
      const mains = p.sessions.filter(x => x.type === 'main');
      for (const m of mains) for (const b of p.nd.blocks.filter(b => b.kind === 'meal')) {
        const S = E.toMin(m.start) < p.nd.wake ? E.toMin(m.start) + 1440 : E.toMin(m.start);
        assert(!(S >= b.e && S < b.e + 30), `${d} ${m.start} tập ngay sau ăn`);
      }
    }
  });
}
t('ca đêm: giờ ngủ qua ngày hôm sau vẫn xếp được', () => {
  const p = E.plan(base('ca-dem'), '2026-12-09');
  assert(p.nd.sleep > 1440 && p.sessions.length > 0);
});
t('ngày kín lịch: không gợi ý buổi chính', () => {
  const pr = base('tu-do'); pr.overrides = { '2026-12-09': { wake: '06:00', sleep: '22:00', blocks: [{ start: '06:10', end: '21:55', label: 'Đi đám cưới', kind: 'busy' }] } };
  const p = E.plan(pr, '2026-12-09');
  assert.strictEqual(p.sessions.filter(x => x.type === 'main').length, 0);
});
t('bài tập: đúng thời lượng, tránh bài đau gối, văn phòng thì êm và không ra mồ hôi', () => {
  const pr = base('hanh-chinh'); pr.limits = ['knee'];
  for (const d of days) for (const s of E.plan(pr, d).sessions) for (const seed of [0, 1, 2]) {
    const r = E.buildRoutine(s, pr, EX.LIST, seed);
    assert(r.steps.length > 0, `${s.id} rỗng`);
    assert(Math.abs(r.total - s.dur * 60) <= 60, `${s.id} ${r.total}s vs ${s.dur * 60}s`);
    for (const st of r.steps) if (st.ex !== 'nghi') {
      const x = EX.byId[st.ex]; assert(x, 'thiếu bài ' + st.ex);
      if (s.type !== 'walk') assert(!(x.av || '').includes('knee'), `${x.id} hại gối`);
      if (s.place === 'o') assert(x.q && !x.s, `${x.id} không hợp văn phòng`);
    }
  }
});
t('đổi seed thì đổi bài', () => {
  const pr = base('tu-do'); const s = E.plan(pr, '2026-12-09').sessions.find(x => x.type === 'main');
  const a = JSON.stringify(E.buildRoutine(s, pr, EX.LIST, 0).steps), b = JSON.stringify(E.buildRoutine(s, pr, EX.LIST, 1).steps);
  assert.notStrictEqual(a, b);
});
for (const k of ['hanh-chinh', 'ca-dem']) {
  const p = E.plan(base(k), '2026-12-09');
  console.log(`  ${k}: trống ${p.freeMin}' →`, p.sessions.map(s => `${s.start} ${s.title} (${s.dur}')`).join(' | '));
}
process.exit(fails ? 1 : 0);
