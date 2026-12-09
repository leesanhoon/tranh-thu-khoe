# Sức Khoẻ

Web app (mở trên điện thoại) lấy ý tưởng từ BFit: nhập lịch thường ngày (giờ làm, ca, ăn, đưa đón…), app tự tìm khoảng trống và gợi ý buổi tập 5–15 phút vừa khít, có màn tập đếm giờ từng bài.

- Bản chạy: https://suckhoe.tanninh.id.vn (địa chỉ cũ tranhthu.tanninh.id.vn tự chuyển sang, kèm dữ liệu — repo leesanhoon/suckhoe-redirect)
- Dữ liệu chỉ lưu trong trình duyệt (localStorage `tranhthu-v1`), không có máy chủ.
- Mã: `site/` (HTML/JS thuần, không cần build). `engine.js` = xếp lịch + soạn bài, `exercises.js` = thư viện bài tập.

## Quy tắc xếp lịch
- Chừa 15′ sau khi dậy, 5′ trước/sau mỗi việc; sau ăn 30′ mới tập (khe ngắn hơn → đi bộ nhẹ).
- 60′ trước khi ngủ chỉ thư giãn; buổi tối muộn không có bài cường độ cao.
- Các buổi chính cách nhau ≥ 90′, tối đa 15′/buổi, tổng = mục tiêu phút/ngày.
- Khối làm việc dài có giải lao 3′ tại chỗ (bài êm, không ra mồ hôi). Hỗ trợ ca đêm qua nửa đêm.
- Tránh bài theo chỗ đau (gối, lưng, cổ tay) và theo trình độ.

## Test
```
node test/engine.test.cjs
PW_CORE=<playwright-core> CHROME=<chromium> node test/e2e.cjs http://127.0.0.1:8110/ <thư mục ảnh>
```

## App Android
- Bọc chính thư mục `site/` bằng Capacitor (`android/`, `capacitor.config.json`). Phần riêng của app ở `site/native.js`: thông báo nhắc giờ của máy (đặt trước 7 ngày, tự đặt lại khi sửa lịch/đánh dấu xong), bấm thông báo mở đúng buổi, nút Back.
- Phát hành: tăng `version` + `versionCode` trong `package.json`, cập nhật `site/version.json`, rồi `git tag app-v<version> && git push --tags`. GitHub Actions (`.github/workflows/android.yml`) build APK đã ký và đưa lên Release.
- Khoá ký: `.secrets/suckhoe.p12` + `.secrets/keystore-password` (không commit; bản sao ở GitHub secrets KEYSTORE_B64/KEYSTORE_PASSWORD). Mất khoá thì bản mới không cài đè được.
- Trang tải: https://suckhoe.tanninh.id.vn/tai-app/
- Test phần app (Capacitor giả): `node test/native-mock.cjs <base>`
