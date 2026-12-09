// Chạy: PW_CORE=... CHROME=... node test/e2e.cjs <base> <outdir>
const { chromium } = require(process.env.PW_CORE);
const BASE = process.argv[2] || 'http://127.0.0.1:8110/';
const OUT = process.argv[3] || '/tmp';
const fs = require('fs');
const setT = async (w, name, h, m) => { const s = w.locator(`[data-tp=${name}] select`); await s.nth(0).selectOption(h); await s.nth(1).selectOption(m); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const errs = [], fails = [];
  const ok = (c, m) => { if (!c) fails.push(m); console.log(c ? '✓' : '✗', m); };
  // Icon PNG
  {
    const p = await b.newPage();
    for (const s of [192, 512]) {
      await p.setViewportSize({ width: s, height: s });
      await p.setContent(`<style>html,body{margin:0}</style><img src="data:image/svg+xml;base64,${fs.readFileSync(__dirname + '/../site/icon.svg').toString('base64')}" width=${s} height=${s}>`);
      await p.screenshot({ path: __dirname + `/../site/icon-${s}.png`, omitBackground: true });
    }
    await p.close();
  }
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctx.addInitScript(() => { window.speechSynthesis && (window.speechSynthesis.speak = () => { }); });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  p.on('dialog', d => d.accept());
  await p.goto(BASE, { waitUntil: 'networkidle' });
  ok(p.url().includes('#/bat-dau'), 'Lần đầu vào → màn Bắt đầu');
  ok(!(await p.locator('#tabs').isVisible()), 'Ẩn thanh tab khi chưa thiết lập');
  await p.screenshot({ path: OUT + '/1-batdau.png', fullPage: true });
  await p.click('text=Ca sáng 6h–14h'); await p.click('[data-a=next]');
  ok(await p.locator('.blk-wrap').count() >= 4, 'Bước 2 hiện các việc bận của ca sáng');
  await p.click('[data-a=addblk]');
  const n = await p.locator('.blk-wrap').count();
  await p.locator('.blk-wrap').last().locator('[name=label]').fill('Đón con');
  await setT(p.locator('.blk-wrap').last(), 'start', '16', '30');
  await setT(p.locator('.blk-wrap').last(), 'end', '17', '15');
  await p.screenshot({ path: OUT + '/2-ngay.png', fullPage: true });
  await p.click('[data-a=next]');
  await p.click('text=Đỡ đau mỏi lưng'); await p.click('text=30 phút'); await p.click('[data-a=next]');
  await p.click('text=Đau gối'); await p.screenshot({ path: OUT + '/3-suckhoe.png', fullPage: true });
  await p.click('[data-a=next]');
  await p.waitForSelector('.tl');
  ok(p.url().includes('#/hom-nay'), 'Xong → về Hôm nay');
  const prof = await p.evaluate(() => JSON.parse(localStorage.getItem('tranhthu-v1')).profile);
  ok(prof.goal === 'lung' && prof.targetMin === 30 && prof.limits.includes('knee') && prof.week[1].blocks.some(b => b.label === 'Đón con'), 'Lưu đúng hồ sơ + việc mới thêm (' + n + ' việc)');
  const sCount = await p.locator('.tl-s').count();
  ok(sCount >= 2, 'Có ' + sCount + ' buổi gợi ý trên dòng thời gian');
  await p.screenshot({ path: OUT + '/4-homnay.png', fullPage: true });
  // Mở buổi chính đầu tiên
  await p.locator('.tl-s.main').first().click();
  await p.waitForSelector('.sheet');
  await p.screenshot({ path: OUT + '/5-sheet.png' });
  const before = await p.locator('.sheet .list-ex').allInnerTexts();
  await p.click('[data-a=swap]'); await p.waitForSelector('.sheet');
  const after = await p.locator('.sheet .list-ex').allInnerTexts();
  ok(JSON.stringify(before) !== JSON.stringify(after), 'Đổi bài khác → danh sách đổi');
  ok(!after.join(' ').match(/Squat|chùng chân|Ngồi dựa tường|Bật nhảy|Burpee/), 'Không có bài hại gối');
  await p.click('[data-a=go]');
  await p.waitForSelector('#player');
  await p.waitForTimeout(2200);
  const clk = await p.locator('#player .clock').innerText();
  ok(/^0:(2|3)\d$/.test(clk), 'Đồng hồ chạy lùi: ' + clk);
  await p.screenshot({ path: OUT + '/6-player.png' });
  await p.click('[data-a=pause]'); const c1 = await p.locator('#player .clock').innerText(); await p.waitForTimeout(1500);
  ok(c1 === await p.locator('#player .clock').innerText(), 'Tạm dừng giữ nguyên giờ');
  await p.click('[data-a=pause]');
  for (let i = 0; i < 60 && await p.locator('#player').count(); i++) await p.click('[data-a=next]');
  ok(await p.locator('#player').count() === 0, 'Bỏ qua tới hết → kết thúc');
  ok(await p.locator('.tl-s.done').count() === 1, 'Buổi được đánh dấu Xong');
  ok(/Đã tập \d+\/30 phút/.test(await p.locator('.hero h3').innerText()), 'Vòng tiến độ cập nhật');
  // Ngày đặc biệt
  await p.locator('.daybar button').nth(2).click();
  await p.click('text=Ngày này có việc khác?');
  await p.waitForSelector('[data-a=save-sp]');
  await p.click('[data-a=addblk]');
  await p.locator('.blk-wrap').last().locator('[name=label]').fill('Đi đám cưới');
  await setT(p.locator('.blk-wrap').last(), 'start', '17', '00');
  await setT(p.locator('.blk-wrap').last(), 'end', '21', '00');
  ok(/Sau khi sửa: \d buổi/.test(await p.locator('#pv').innerText()), 'Xem trước số buổi: ' + await p.locator('#pv').innerText());
  await p.screenshot({ path: OUT + '/7-dacbiet.png', fullPage: true });
  await p.click('[data-a=save-sp]'); await p.waitForSelector('.tl');
  ok((await p.locator('.tl').innerText()).includes('Đi đám cưới'), 'Ngày đặc biệt hiện việc mới');
  ok(await p.locator('text=Ngày này dùng lịch riêng').count() === 1, 'Báo ngày dùng lịch riêng');
  // Lịch tuần
  await p.click('.tabs a[data-t=lich]'); await p.waitForSelector('[data-wd]');
  await p.click('[data-wd="6"]'); await p.click('[data-a=copy]'); await p.waitForSelector('.sheet');
  await p.screenshot({ path: OUT + '/8-lich.png', fullPage: true });
  await p.locator('.sheet .choice', { hasText: 'Chủ nhật' }).click(); await p.click('[data-b=ok]');
  const w = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('tranhthu-v1')).profile.week; return JSON.stringify(s[6]) === JSON.stringify(s[0]); });
  ok(w, 'Chép lịch T7 sang CN');
  await p.click('.tabs a[data-t=tien-do]'); await p.waitForSelector('.stats');
  ok((await p.locator('.stats').innerText()).includes('1'), 'Tiến độ có chuỗi/buổi');
  await p.screenshot({ path: OUT + '/9-tiendo.png', fullPage: true });
  await p.click('.tabs a[data-t=cai-dat]'); await p.waitForSelector('[data-a=ics]');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=ics]')]);
  const ics = fs.readFileSync(await dl.path(), 'utf8');
  ok(ics.includes('BEGIN:VEVENT') && ics.includes('VALARM'), 'Tải .ics có sự kiện + nhắc (' + (ics.match(/VEVENT/g).length / 2) + ' buổi)');
  await p.screenshot({ path: OUT + '/10-caidat.png', fullPage: true });
  // Tràn ngang
  for (const vp of [[390, 844], [820, 1180], [1920, 1080]]) {
    await p.setViewportSize({ width: vp[0], height: vp[1] });
    for (const r of ['hom-nay', 'lich', 'tien-do', 'cai-dat']) {
      await p.goto(BASE + '#/' + r); await p.waitForTimeout(250);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 1) ok(false, `Tràn ngang ${o}px tại ${r} ${vp[0]}`);
    }
  }
  await p.goto(BASE + '#/hom-nay'); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/11-desktop.png' });
  const fonts = await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length);
  ok(fonts > 0, 'Font tiếng Việt đã tải: ' + fonts);
  ok(errs.length === 0, 'Không lỗi JS ' + errs.join(' | '));
  await b.close();
  console.log(fails.length ? `\n${fails.length} LỖI` : '\nTẤT CẢ ĐẠT');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
