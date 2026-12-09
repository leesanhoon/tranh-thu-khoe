// Thư viện bài tập. p: nơi tập (h=nhà, o=văn phòng, z=ngoài trời)
// r: vai trò (w=khởi động, m=bài chính, c=giãn cơ, x=giải lao tại chỗ, n=trước khi ngủ, k=đi bộ)
// a: vùng (legs, core, upper, back, full, mob, breath) · i: cường độ 1-3 · lv: trình độ tối thiểu
// q: êm, không gây tiếng ồn · s: ra mồ hôi · av: nên tránh nếu đau (knee=gối, back=lưng, wrist=cổ tay)
(function (root) {
  const L = [
    { id: 'xoay-co', n: 'Xoay cổ chậm', e: '🙆', p: 'hoz', r: 'wcx', a: 'mob', i: 1, lv: 1, q: 1, st: ['Đứng hoặc ngồi thẳng lưng, vai thả lỏng.', 'Nghiêng đầu sang phải, xoay chậm ra sau rồi sang trái.', 'Đổi chiều sau mỗi 2 vòng, không xoay nhanh.'] },
    { id: 'xoay-vai', n: 'Xoay vai', e: '🔄', p: 'hoz', r: 'wx', a: 'mob', i: 1, lv: 1, q: 1, st: ['Hai tay thả xuôi.', 'Kéo vai lên tai, ra sau rồi hạ xuống thành vòng tròn.', 'Làm 10 vòng ra sau, 10 vòng ra trước.'] },
    { id: 'xoay-hong', n: 'Xoay hông', e: '⭕', p: 'hz', r: 'w', a: 'mob', i: 1, lv: 1, q: 1, st: ['Chân rộng bằng vai, tay chống hông.', 'Đẩy hông vẽ vòng tròn lớn.', 'Đổi chiều giữa chừng.'] },
    { id: 'di-tai-cho', n: 'Đi bộ tại chỗ, đánh tay', e: '🚶', p: 'hz', r: 'w', a: 'full', i: 1, lv: 1, q: 1, st: ['Nhấc gối vừa phải, đánh tay theo nhịp.', 'Thở đều bằng mũi.', 'Tăng nhịp dần cho ấm người.'] },
    { id: 'vuon-cao', n: 'Vươn người lên cao', e: '🙌', p: 'hoz', r: 'wxc', a: 'mob', i: 1, lv: 1, q: 1, st: ['Đan tay, lật lòng bàn tay lên trời.', 'Hít vào vươn cao, nhón nhẹ gót.', 'Thở ra nghiêng sang trái, rồi sang phải.'] },
    { id: 'co-tay-chan', n: 'Xoay cổ tay, cổ chân', e: '🤲', p: 'hoz', r: 'wx', a: 'mob', i: 1, lv: 1, q: 1, st: ['Xoay hai cổ tay 10 vòng mỗi chiều.', 'Nhấc từng chân, xoay cổ chân 10 vòng.', 'Có thể ngồi ghế khi xoay cổ chân.'] },

    { id: 'squat', n: 'Squat (ngồi xuống đứng lên)', e: '🏋️', p: 'hz', r: 'm', a: 'legs', i: 2, lv: 1, q: 1, s: 1, av: 'knee', st: ['Chân rộng bằng vai, mũi chân hơi mở.', 'Đẩy hông ra sau như ngồi ghế, gối theo hướng mũi chân.', 'Đạp gót đứng lên, siết mông ở trên.'] },
    { id: 'ghe-dung', n: 'Ngồi xuống – đứng lên khỏi ghế', e: '🪑', p: 'ho', r: 'm', a: 'legs', i: 1, lv: 1, q: 1, st: ['Ngồi mép ghế, hai chân chạm đất.', 'Nghiêng người tới trước, đứng lên không chống tay.', 'Ngồi xuống chậm, đếm 3 nhịp.'] },
    { id: 'lunge', n: 'Bước chùng chân xen kẽ', e: '🦵', p: 'hz', r: 'm', a: 'legs', i: 2, lv: 2, q: 1, s: 1, av: 'knee', st: ['Bước một chân lên trước.', 'Hạ thấp đến khi hai gối gần vuông góc.', 'Đạp về vị trí cũ, đổi chân.'] },
    { id: 'nhon-got', n: 'Nhón gót chân', e: '🦶', p: 'hoz', r: 'mx', a: 'legs', i: 1, lv: 1, q: 1, st: ['Đứng thẳng, có thể vịn bàn.', 'Nhón cao lên mũi chân, giữ 1 giây.', 'Hạ gót chậm. Tốt cho tuần hoàn khi ngồi lâu.'] },
    { id: 'ngoi-tuong', n: 'Ngồi dựa tường', e: '🧱', p: 'ho', r: 'm', a: 'legs', i: 2, lv: 2, q: 1, s: 1, av: 'knee', st: ['Lưng áp tường, trượt xuống như ngồi ghế.', 'Gối không vượt quá mũi chân.', 'Giữ tư thế, thở đều.'] },
    { id: 'cau-thang', n: 'Leo cầu thang', e: '🪜', p: 'ho', r: 'm', a: 'legs', i: 2, lv: 1, s: 1, st: ['Đi lên 1–2 tầng với nhịp vừa phải.', 'Đi xuống chậm, vịn tay vịn.', 'Không có cầu thang thì bước lên xuống bậc thấp.'] },

    { id: 'chong-tuong', n: 'Chống đẩy vào tường', e: '🧍', p: 'ho', r: 'm', a: 'upper', i: 1, lv: 1, q: 1, av: 'wrist', st: ['Đứng cách tường một sải tay, hai tay chống tường.', 'Gập khuỷu, đưa ngực lại gần tường.', 'Đẩy ra, giữ thân thẳng.'] },
    { id: 'chong-goi', n: 'Chống đẩy chạm gối', e: '💪', p: 'h', r: 'm', a: 'upper', i: 2, lv: 2, q: 1, s: 1, av: 'wrist', st: ['Quỳ gối, tay rộng hơn vai.', 'Hạ ngực xuống gần sàn, thân thẳng từ gối tới đầu.', 'Đẩy lên, thở ra.'] },
    { id: 'chong-day', n: 'Chống đẩy', e: '💪', p: 'hz', r: 'm', a: 'upper', i: 3, lv: 3, q: 1, s: 1, av: 'wrist', st: ['Tay rộng hơn vai, thân thẳng như tấm ván.', 'Hạ ngực xuống, khuỷu tay chếch 45 độ.', 'Đẩy lên mạnh, không võng lưng.'] },
    { id: 'dip-ghe', n: 'Chống tay lên ghế (dip)', e: '🪑', p: 'h', r: 'm', a: 'upper', i: 2, lv: 2, q: 1, s: 1, av: 'wrist', st: ['Ngồi mép ghế chắc chắn, tay chống mép ghế.', 'Trượt mông ra, gập khuỷu hạ người.', 'Đẩy lên bằng tay sau.'] },

    { id: 'plank', n: 'Plank', e: '🧘', p: 'h', r: 'm', a: 'core', i: 2, lv: 1, q: 1, s: 1, st: ['Chống cẳng tay, khuỷu dưới vai.', 'Thân thẳng, siết bụng và mông.', 'Mỏi thì hạ gối xuống, vẫn giữ thẳng lưng.'] },
    { id: 'dead-bug', n: 'Bọ ngửa (dead bug)', e: '🪲', p: 'h', r: 'm', a: 'core', i: 1, lv: 1, q: 1, st: ['Nằm ngửa, tay giơ thẳng, gối co 90 độ.', 'Duỗi tay trái và chân phải, lưng dưới áp sàn.', 'Về giữa, đổi bên.'] },
    { id: 'nang-hong', n: 'Nâng hông (cầu mông)', e: '🌉', p: 'h', r: 'm', a: 'back', i: 1, lv: 1, q: 1, st: ['Nằm ngửa, co gối, bàn chân sát mông.', 'Siết mông nâng hông lên thành đường thẳng.', 'Giữ 2 giây rồi hạ chậm.'] },
    { id: 'bird-dog', n: 'Chéo tay chân (bird dog)', e: '🐕', p: 'h', r: 'm', a: 'back', i: 1, lv: 1, q: 1, st: ['Quỳ bốn điểm, lưng phẳng.', 'Duỗi tay phải và chân trái thành đường thẳng.', 'Giữ 2 giây, đổi bên.'] },
    { id: 'superman', n: 'Nằm sấp nâng tay chân', e: '🦸', p: 'h', r: 'm', a: 'back', i: 2, lv: 2, q: 1, av: 'back', st: ['Nằm sấp, tay duỗi qua đầu.', 'Nâng nhẹ tay, ngực và chân khỏi sàn.', 'Giữ 2 giây, hạ xuống. Không ngửa cổ.'] },
    { id: 'xoay-than', n: 'Xoay thân đứng', e: '🌀', p: 'hoz', r: 'mx', a: 'core', i: 1, lv: 1, q: 1, st: ['Chân rộng bằng vai, hai tay chạm vai.', 'Xoay thân sang trái rồi phải, hông giữ yên.', 'Thở ra mỗi lần xoay.'] },

    { id: 'jack-nhe', n: 'Dang tay chân không bật nhảy', e: '⭐', p: 'hoz', r: 'mw', a: 'full', i: 2, lv: 1, q: 1, st: ['Bước chân phải sang ngang, đồng thời vung tay lên cao.', 'Về giữa, đổi chân trái.', 'Giữ nhịp đều, êm, không gây tiếng động.'] },
    { id: 'jumping-jack', n: 'Bật nhảy dang tay chân', e: '🤸', p: 'hz', r: 'm', a: 'full', i: 3, lv: 2, s: 1, av: 'knee', st: ['Bật nhảy dang chân, vung tay lên cao.', 'Bật về khép chân, hạ tay.', 'Tiếp đất bằng mũi chân, nhẹ nhàng.'] },
    { id: 'nang-goi', n: 'Đi bộ nâng cao gối', e: '🏃', p: 'hz', r: 'm', a: 'full', i: 2, lv: 1, q: 1, s: 1, st: ['Nâng gối cao ngang hông, luân phiên.', 'Đánh tay đối diện chân.', 'Muốn tăng sức thì chạy nhẹ tại chỗ.'] },
    { id: 'leo-nui', n: 'Leo núi (mountain climber)', e: '⛰️', p: 'h', r: 'm', a: 'full', i: 3, lv: 2, s: 1, av: 'wrist', st: ['Tư thế chống đẩy, tay dưới vai.', 'Kéo gối phải về ngực, đổi chân liên tục.', 'Giữ hông thấp, không nhấp nhô.'] },
    { id: 'burpee', n: 'Burpee không bật', e: '🔥', p: 'h', r: 'm', a: 'full', i: 3, lv: 3, s: 1, av: 'knee wrist back', st: ['Ngồi xuống, chống tay xuống sàn.', 'Bước lùi từng chân ra tư thế chống đẩy.', 'Bước chân về, đứng lên vươn tay.'] },

    { id: 'di-bo-nhanh', n: 'Đi bộ nhanh', e: '🚶‍♂️', p: 'hz', r: 'm', a: 'full', i: 2, lv: 1, q: 1, st: ['Đi nhanh đến mức hơi thở dồn nhưng vẫn nói chuyện được.', 'Đánh tay, bước dài.', 'Ở nhà thì đi vòng quanh nhà hoặc ban công.'] },
    { id: 'di-bo-nhe', n: 'Đi bộ nhẹ', e: '🚶', p: 'hoz', r: 'k', a: 'full', i: 1, lv: 1, q: 1, st: ['Đi chậm thong thả, thở đều.', 'Sau bữa ăn đi nhẹ giúp tiêu hoá và ổn định đường huyết.', 'Không chạy, không cúi gập người.'] },

    { id: 'gian-dui', n: 'Giãn đùi sau', e: '🦵', p: 'hoz', r: 'c', a: 'mob', i: 1, lv: 1, q: 1, st: ['Đặt gót một chân lên trước, mũi chân hướng lên.', 'Đẩy hông ra sau, lưng thẳng đến khi căng đùi sau.', 'Giữ 15 giây mỗi bên.'] },
    { id: 'mo-nguc', n: 'Mở ngực', e: '🫁', p: 'hoz', r: 'cxn', a: 'mob', i: 1, lv: 1, q: 1, st: ['Đan hai tay sau lưng.', 'Kéo vai ra sau, ưỡn nhẹ ngực, mắt nhìn thẳng.', 'Thở sâu, giữ 20 giây. Rất tốt sau khi ngồi máy tính.'] },
    { id: 'meo-bo', n: 'Mèo – bò (cong, võng lưng)', e: '🐈', p: 'h', r: 'cwn', a: 'back', i: 1, lv: 1, q: 1, st: ['Quỳ bốn điểm.', 'Hít vào võng lưng, ngẩng nhìn trước.', 'Thở ra cong lưng như mèo, cằm về ngực.'] },
    { id: 'van-lung-ghe', n: 'Vặn lưng trên ghế', e: '💺', p: 'ho', r: 'cxn', a: 'back', i: 1, lv: 1, q: 1, st: ['Ngồi thẳng, hai chân chạm đất.', 'Vặn thân sang phải, tay vịn lưng ghế.', 'Giữ 15 giây, đổi bên.'] },
    { id: 'em-be', n: 'Tư thế em bé', e: '🧎', p: 'h', r: 'cn', a: 'back', i: 1, lv: 1, q: 1, st: ['Quỳ, ngồi lên gót chân.', 'Gập người tới trước, tay duỗi dài, trán chạm sàn.', 'Thở chậm vào lưng.'] },
    { id: 'gian-dui-truoc', n: 'Giãn đùi trước', e: '🦩', p: 'hoz', r: 'c', a: 'mob', i: 1, lv: 1, q: 1, st: ['Vịn tường, co một chân ra sau.', 'Tay cầm cổ chân kéo gót về mông.', 'Hai gối sát nhau, giữ 15 giây mỗi bên.'] },
    { id: 'tho-478', n: 'Thở 4-7-8', e: '🌬️', p: 'hoz', r: 'nx', a: 'breath', i: 1, lv: 1, q: 1, st: ['Hít vào bằng mũi đếm 4.', 'Nín thở đếm 7.', 'Thở ra bằng miệng đếm 8. Lặp lại.'] },
    { id: 'tho-hop', n: 'Thở hộp 4-4-4-4', e: '🟦', p: 'hoz', r: 'nxc', a: 'breath', i: 1, lv: 1, q: 1, st: ['Hít vào đếm 4.', 'Giữ đếm 4, thở ra đếm 4.', 'Giữ đếm 4. Lặp lại, vai thả lỏng.'] },
    { id: 'nghi-mat', n: 'Nghỉ mắt 20-20-20', e: '👀', p: 'o', r: 'x', a: 'mob', i: 1, lv: 1, q: 1, st: ['Rời mắt khỏi màn hình.', 'Nhìn một vật cách khoảng 6 mét.', 'Chớp mắt chậm vài lần.'] },
    { id: 'gian-co-tay', n: 'Giãn cổ tay, ngón tay', e: '✋', p: 'ho', r: 'x', a: 'mob', i: 1, lv: 1, q: 1, st: ['Duỗi thẳng tay, lòng bàn tay hướng ra.', 'Tay kia kéo nhẹ ngón tay về phía mình, giữ 10 giây.', 'Lật tay xuống, làm lại. Đổi tay.'] }
  ];
  const AREA = { legs: 'Chân', core: 'Bụng', upper: 'Tay – ngực', back: 'Lưng', full: 'Toàn thân', mob: 'Khớp – giãn cơ', breath: 'Hơi thở' };
  const PLACE = { h: 'Ở nhà', o: 'Văn phòng', z: 'Ngoài trời' };
  const api = { LIST: L, AREA, PLACE, byId: Object.fromEntries(L.map(x => [x.id, x])) };
  if (typeof module !== 'undefined') module.exports = api; else root.EX = api;
})(this);
