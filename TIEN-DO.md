# Tiến độ Đại Gia Đình · Bến Tre

**Cập nhật 31/12/2026 · Giai đoạn 3 (Gia đình) đã triển khai lên VPS.** [Bàn chơi](https://pageviet.xyz/nam-luyen-family-game) · [Quản trị trên điện thoại](https://pageviet.xyz/nam-luyen-family-game/admin).

**Việc tiếp theo** là kiểm tra Giai đoạn 3 trên hai điện thoại (tặng quà, chợ đất, bảng tin thả cảm xúc, dự án chung, danh hiệu) trước khi chuẩn bị Giai đoạn 4.

> Từ bản quản trị, chủ nhà mở mùa mới. Tạo mùa thử sẽ tạm dừng mùa chính và chuyển tất cả thành viên sang bàn thử.

- [x] Quản trị có mật khẩu riêng, sửa tên, ảnh, đặt lại PIN, theo dõi trực tuyến.
- [x] Điều khiển mùa, thử riêng, đặt lại, sửa kinh tế, sao lưu và phục hồi.
- [x] Giai đoạn 2 (đợt 1): 7 chiến lược ủy thác, báo cáo khi quay lại, nhiệm vụ hằng ngày.
- [x] Giai đoạn 2 (đợt 2): Hệ thống thể lực (100 tối đa, hồi 1/5 phút, hiệu suất 20–120%), bộ thẻ Cơ hội/Biến cố gia đình (10 Cơ hội, 6 Biến cố), túi đồ & 4 vật phẩm (Khiên miễn thuê, Nước tăng lực, Phiếu giảm phí 20%, Cỏ bốn lá).
- [x] Giai đoạn 2 (đợt 3): Mô phỏng cân bằng kinh tế 72 giờ ([simulate.js](simulate.js), 20 hạt giống) và hiệu chỉnh: chiến lược *Nhà phát triển* tự mua tối đa 3 lô khởi đầu, ủy thác hưởng 80% thưởng sự kiện & lương qua trạm.
- [x] Giai đoạn 3 (Gia đình): Bảng tin gia đình 25 tin kèm thả cảm xúc (`👍 ❤️ 😂 🎉`), tặng xu giữa thành viên, chợ đất (rao bán/hủy rao/mua lại trong biên độ 50%–300% giá hệ thống), dự án chung hợp tác (Cầu Xứ Dừa → Công viên Ven Sông → Chợ Đêm Bến Tre), 9 danh hiệu gia đình tự động cập nhật.
- [x] Kiểm thử `npm.cmd test` đạt 8/8 và `smoke.js` đạt `PASS`.

[Thiết kế và luật chơi](THIET-KE.md) · [Hướng dẫn chạy, triển khai và sao lưu](README.md)

## Giai đoạn 1 — Đã hoàn thành trên máy phát triển

- [x] Một sảnh chung, 10 nhân vật có sẵn, PIN riêng cho từng người.
- [x] Bến Tre gồm 4 chặng, 96 ô với 80 lô đất và 16 ô sự kiện.
- [x] Gieo hai xúc xắc độc lập, mua đất, nâng đến cấp 100, thu tiền thuê, tiếp tục chơi khi âm tiền.
- [x] Ủy thác mỗi 5 phút, thu nhập 5.000 xu mỗi giờ, tính bù khi vắng mặt.
- [x] Đồng bộ nhiều người, xếp hạng theo tổng tài sản, khóa thao tác và giữ kết quả sau 72 giờ.
- [x] Cảnh sông nước, ghe, cầu, vườn dừa, nhà theo cấp và quân đội nón lá. Mô hình 3D dựng ở góc cố định, có chế độ dự phòng khi thiếu WebGL.
- [x] Giao diện dọc và ngang, kéo bản đồ, chụm hai ngón, xem toàn cảnh và trở về vị trí người chơi.
- [x] SQLite cục bộ và trên VPS, PostgreSQL tùy chọn, cấu hình Docker Compose và hướng dẫn vận hành.

## Danh sách trước khi mở mùa đầu

### A. Chủ nhà chuẩn bị

- [ ] Chốt tên hiển thị và ảnh của 10 người trong mục Gia đình.
- [x] Dùng đường dẫn riêng trên pageviet.xyz với Cloudflare và Nginx hiện có.
- [ ] Chọn hai người thử trên điện thoại, ưu tiên một Android và một iPhone nếu có.

### B. Triển khai trên VPS 2 vCPU, 2.468 MiB RAM thực tế

- [x] Kiểm tra Docker Compose, dung lượng và tài nguyên. Container riêng giới hạn 0,5 CPU và 256 MiB RAM.
- [x] Kiểm tra sảnh HTTPS, API phiên, tài nguyên tĩnh. Container thử độc lập đã qua 10 phiên đăng nhập, 10 lượt gieo, SSE và ghi SQLite WAL.
- [ ] Kiểm tra đăng nhập và SSE qua proxy trên hai điện thoại.
- [ ] Đo CPU, RAM và độ trễ khi 10 phiên cùng gieo trong 15 phút. Ghi số liệu bên dưới. Điều tra nếu mất đồng bộ, lỗi lệnh, khởi động lại hoặc ảnh hưởng dịch vụ khác.
- [x] Sao lưu khi chưa mở mùa, khôi phục vào bộ nhớ và kiểm tra toàn vẹn.
- [ ] Thử khôi phục ván đang chơi để đối chiếu chủ đất, cấp nhà, ví và thời điểm kết thúc.

### C. Nghiệm thu trên điện thoại thật

- [ ] Hai người cùng gieo, tranh mua một lô, nâng cấp và trả thuê. Cả hai thấy cùng chủ đất và bảng hạng mà không cần tải lại.
- [ ] Thử kéo, thu phóng, chọn ô sát mép và xoay màn hình. Nút gieo luôn dễ chạm, bản đồ không che thông tin cần đọc.
- [ ] Bật ủy thác, đóng trình duyệt ít nhất 10 phút, mở lại và đối chiếu nhật ký. Thử đổi Wi-Fi sang mạng di động.
- [ ] Khởi động lại dịch vụ thử, đăng nhập lại và xác nhận không mất dữ liệu hoặc nhận thưởng hai lần.
- [ ] Kiểm tra cuối mùa trên dữ liệu thử theo [mục 19 của thiết kế](THIET-KE.md#19-cấu-hình-nghiệm-thu). Sau khi hết giờ, bảng hạng vẫn xem được và lệnh mới bị từ chối.

### D. Mở mùa 72 giờ

- [x] Chuẩn bị dữ liệu mùa mới tách khỏi ván thử, tạo PIN chính thức và lên lịch sao lưu.
- [ ] Gửi URL chung, chuyển PIN riêng cho từng người và thống nhất người đăng nhập đầu tiên đúng giờ.
- [ ] Sau 24 giờ, ghi nhận số lô đã mua, số ví âm, chênh lệch tài sản giữa người chơi tay và người ủy thác.
- [ ] Sau 72 giờ, lưu kết quả, sao lưu mùa và tổng hợp phản hồi trước khi điều chỉnh luật.

## Bằng chứng kiểm thử

| Hạng mục | Kết quả gần nhất |
| --- | --- |
| Luật chơi, chạy lại ngày 31/12/2026 | `npm.cmd test` đạt 8/8, gồm mô phỏng 10 người (8.640 lượt/72 giờ), 7 chiến lược ủy thác, báo cáo quay lại, nhiệm vụ hằng ngày, thể lực, thẻ sự kiện, vật phẩm, vị trí ngẫu nhiên, tặng quà, bảng tin cảm xúc, chợ đất, dự án chung và danh hiệu |
| Mô phỏng cân bằng (`node simulate.js`, 20 hạt giống) | Đất trống cuối mùa `0%`, cấp trung vị `7,63`, Gini `0,24`, thời gian âm tiền `0%`, tỷ lệ Auto cân bằng / Chủ động TB giảm từ `124,3%` về `90,6%` |
| Giao diện, bản Giai đoạn 3 | `npm.cmd run build` và `node smoke.js` (`PASS`) đều đạt trên 4 kích thước màn hình (320×568, 360×640, 390×844, 844×390) và chế độ thiếu WebGL |
| VPS lúc rảnh | Docker báo healthy, RAM 18 MiB, CPU 0,00% tại thời điểm đo. Bảy container cũ giữ nguyên ID và thời gian chạy. |
| Điện thoại thật | Chờ ghi thiết bị, trình duyệt và lỗi gặp phải |
| VPS | Chờ ghi CPU cao nhất, RAM cao nhất, độ trễ lệnh p95 và số lỗi khi thử 10 phiên |

Mô phỏng luật chơi không đo tải mạng hay tài nguyên VPS. Mốc 15 phút là thời lượng thử đề xuất.

## Sau mùa thử — Chưa triển khai

| Giai đoạn | Công việc ưu tiên |
| --- | --- |
| 2 · Vận hành và cân bằng | **Hoàn tất cho mùa 3 ngày:** 7 chiến lược ủy thác, báo cáo khi quay lại, nhiệm vụ hằng ngày, thể lực, bộ thẻ sự kiện, túi đồ/vật phẩm, mô phỏng cân bằng 72 giờ, quản trị nhân vật và mùa giải. *(Tạm hoãn nhiều mùa & 240 ô theo yêu cầu giữ 1 mùa 3 ngày.)* |
| 3 · Gia đình | **Đã triển khai:** Bảng tin 25 tin + cảm xúc, tặng xu giữa thành viên, chợ đất (rao bán/mua lại), dự án chung hợp tác, 9 danh hiệu gia đình. *(Còn mở rộng: đấu giá, lịch sử nhiều mùa, sự kiện sinh nhật.)* |
| 4 · Trải nghiệm mở rộng | Nhân vật 3D cá nhân hóa, xe, ngày đêm, thời tiết, âm thanh, trò chơi nhỏ, thông báo và chế độ vô tận. |

## Nhật ký

| Ngày | Thay đổi | Việc tiếp theo |
| --- | --- | --- |
| 31/12/2026 | Triển khai Giai đoạn 3 (Gia đình): bảng tin 25 tin + thả cảm xúc, tặng xu, chợ đất (rao bán/hủy rao/mua lại), dự án chung hợp tác (Cầu Xứ Dừa → Công viên Ven Sông → Chợ Đêm Bến Tre), 9 danh hiệu gia đình; `npm.cmd test` đạt 8/8, `smoke.js` đạt `PASS`, giữ nguyên dữ liệu mùa đang chơi (`ensureWorld`/`ensurePlayer`) | Nghiệm thu Giai đoạn 3 trên điện thoại thật và chuẩn bị Giai đoạn 4 |
| 31/12/2026 | Bỏ nút bật/tắt ủy thác (tự động hoàn toàn kèm thẻ trạng thái X/10 thành viên + đếm ngược lượt kế tiếp), đặt ngẫu nhiên 10 vị trí ban đầu không trùng khi mở mùa mới, hiển thị avatar từng thành viên trên bản đồ; test 7/7 và `smoke.js` đạt, đã triển khai VPS | Theo dõi mùa chơi và chuẩn bị Giai đoạn 3 (Gia đình) |
| 31/12/2026 | Nâng cấp ủy thác: mặc định bật Cân bằng khi mở mùa mới, tự bật sau 5 phút ngắt kết nối và tự tắt khi đăng nhập lại, hàng chờ gieo cách nhau 20 giây, thêm bảng tin trực tiếp trên bản đồ (`s.feed`); test 6/6 và `smoke.js` đạt, đã triển khai VPS | Chuyển sang Giai đoạn 3 (Gia đình) hoặc theo dõi mùa đang chạy |
| 31/12/2026 | Mô phỏng cân bằng 72 giờ (`simulate.js`), sửa lỗi *Nhà phát triển* kẹt 0 lô và chỉnh hiệu suất thưởng ủy thác 80% (Auto/Chủ động TB: 124,3% → 90,6%, Gini 0,24), triển khai bản vá lên VPS | Chuyển sang Giai đoạn 3 (Gia đình: bảng tin chung, quà tặng, chợ/mua lại, danh hiệu) |
| 31/12/2026 | Triển khai Giai đoạn 2 (đợt 2) lên VPS: thể lực, bộ thẻ Cơ hội/Biến cố gia đình, túi đồ 4 vật phẩm; giữ nguyên dữ liệu mùa đang có (`ensurePlayer` tự nâng cấp), test 6/6 và `smoke.js` đạt | Kiểm tra trên hai điện thoại và cân bằng kinh tế sau 24 giờ |
| 31/12/2026 | Triển khai Giai đoạn 2 (đợt 1) lên VPS: 7 chiến lược ủy thác, báo cáo khi quay lại, nhiệm vụ hằng ngày; sao lưu rồi đặt lại mùa sạch (`phase: waiting`), xác minh HTTPS 200 cho game, admin và `/api/lobby` | Bấm Bắt đầu mùa chính trong trang quản trị và kiểm tra trên điện thoại thật |
| 31/12/2026 | Triển khai trang quản trị, giữ nguyên mùa đang chơi, kiểm tra đăng nhập HTTPS và khôi phục bản sao vào bộ nhớ | Kiểm tra trên thiết bị thật, theo dõi mùa |
| 31/12/2026 | Triển khai game, kiểm tra HTTPS và sao lưu, xác nhận chưa bắt đầu mùa | Nghiệm thu với điện thoại thật trên dữ liệu thử |
| 31/12/2026 | Tổng hợp bản chơi thử, cập nhật đồ họa và kết quả kiểm thử cục bộ | Hoàn tất mục A và dựng ván thử trên VPS |

Sau mỗi đợt làm việc, cập nhật ngày và việc tiếp theo ở đầu file, đánh dấu các mục đã kiểm chứng, ghi kết quả đo và thêm một dòng nhật ký mới nhất lên đầu bảng.
