# Tiến độ Đại Gia Đình · Bến Tre

**Cập nhật 31/12/2026 · Giai đoạn 6 đã triển khai lên VPS.** [Bàn chơi](https://pageviet.xyz/nam-luyen-family-game) · [Quản trị trên điện thoại](https://pageviet.xyz/nam-luyen-family-game/admin).

**[Giai đoạn 6 · Mở rộng bản đồ](GIAI-DOAN-6.md)** đang chạy trên VPS. Tiếp theo là nghiệm thu trên điện thoại thật.

> Từ bản quản trị, chủ nhà mở mùa mới. Tạo mùa thử sẽ tạm dừng mùa chính và chuyển tất cả thành viên sang bàn thử.

- [x] Chốt danh sách **13 thành viên** đại gia đình (`Mẹ` … `Sữa`) và nghiệm thu thực tế trên điện thoại thật.
- [x] Quản trị có mật khẩu riêng, sửa tên, ảnh, tạo hình 3D, đặt lại PIN, theo dõi trực tuyến.
- [x] Điều khiển mùa, thử riêng, đặt lại, sửa kinh tế, sao lưu và phục hồi.
- [x] Giai đoạn 2: 7 chiến lược ủy thác, báo cáo khi quay lại, nhiệm vụ hằng ngày, thể lực (100 tối đa), bộ thẻ Cơ hội/Biến cố, túi đồ 4 vật phẩm, mô phỏng cân bằng 72 giờ ([simulate.js](simulate.js)).
- [x] Giai đoạn 3 (Gia đình): Bảng tin gia đình 25 tin kèm thả cảm xúc (`👍 ❤️ 😂 🎉`), tặng xu giữa thành viên, chợ đất (rao bán/hủy rao/mua lại 50%–300% giá hệ thống), dự án chung hợp tác (Cầu Xứ Dừa → Công viên Ven Sông → Chợ Đêm Bến Tre), 9 danh hiệu gia đình tự động.
- [x] **Giai đoạn 4 (Cảm giác chơi & Thế giới sống động):**
  - **13 Nhân vật 3D Chibi & Avatar riêng:** Nâng cấp Sprite Atlas `2048×2048` (256 ô), dựng 13 tạo hình chibi riêng biệt (2 tư thế đứng/nhảy + chân dung 3D cận cảnh góc trực diện ấm áp + SVG fallback sắc nét), cho phép tùy chỉnh dáng/mũ/tóc/phụ kiện ngay trong bàn chơi và trang quản trị.
  - **13 Model hiện diện thân thiện trên bản đồ:** Tất cả 13 thành viên đứng bằng model 3D trên bản đồ có bóng đổ, sắp xếp chiều sâu (`y-sorting`), đội hình vòng cung khi chung ô, thẻ tên kèm ảnh thật thu nhỏ + chấm `🟢 Online` / `🤖 Ủy thác` + danh hiệu, chạm xem nhanh thẻ thành viên & tặng xu 1 chạm.
  - **Bản đồ nhộn nhịp 24/7 (`Actor Director`):** Diễn hoạt bước nhảy từng ô dọc con đường cho tất cả 13 người (cả khi chơi trực tiếp lẫn ủy thác tự động mỗi 20 giây), bong bóng lời thoại/hành động trên đầu, xu vàng & hộp quà bay theo quỹ đạo cong giữa các thành viên, vẫy chào `👋` khi gặp người nhà, lời thoại đời thường theo vùng đất.
  - **Hiệu ứng mọi hoạt động & Âm thanh Web Audio:** Xúc xắc lăn nảy + báo đổ đôi/điểm cao, số tiền đếm mượt (`Rolling Number`) + chữ bay `+/- xu`, thẻ Cơ hội/Biến cố lật mở 3D, hiệu ứng búa xây & pháo giấy mừng mốc cấp nhà/dự án chung, bộ âm thanh Web Audio 0 KB có nút `🔊/🔇`.
  - **Cảnh quan Bến Tre sinh động:** 4 vùng sinh thái (dừa Châu Thành, đầm tôm & bãi cát biển Bình Đại/Tân Thủy/Cồn Bửng + 3 hải đăng, lúa vàng & sân phơi bánh tráng Mỹ Lồng, vườn hoa Cái Mơn & cây ăn trái), 8 bậc kiến trúc công trình (Cấp 0 → Kỳ quan Cấp 100), hiển thị mô hình 3D Dự án chung ngay trên bản đồ, 3 loại ghe thuyền, sóng biển vỗ bọt, sông lấp lánh, mây trôi, đàn cò trắng và chế độ ánh sáng Ngày / Hoàng hôn / Đêm.
- [x] Kiểm thử `npm.cmd test` đạt 9/9, `smoke.js` đạt `PASS` và `admin-smoke.js` đạt `ADMIN PASS`.

[Thiết kế và luật chơi](THIET-KE.md) · [Hướng dẫn chạy, triển khai và sao lưu](README.md)

## Danh sách mở mùa chính thức (13 thành viên)

- [x] Chốt tên hiển thị, tạo hình của 13 người trong mục Gia đình và thử nghiệm thành công trên điện thoại thật.
- [x] Dùng đường dẫn riêng trên `pageviet.xyz` với Cloudflare và Nginx hiện có.
- [x] Kiểm tra Docker Compose, HTTPS, API phiên, SSE, sao lưu và khôi phục bản lưu. *(Bỏ qua bài đo tải stress 15 phút ở giai đoạn này theo quyết định vận hành.)*
- [x] Triển khai gói Giai đoạn 4 lên VPS (giữ nguyên dữ liệu mùa đang chạy của 13 thành viên).

## Bằng chứng kiểm thử

| Hạng mục | Kết quả gần nhất |
| --- | --- |
| Giai đoạn 6 | 13/13 kiểm thử đạt, build thành công, game PASS và ADMIN PASS. Giữ đường bao Bến Tre, 96 điểm dừng, 80 nền khô, 12 cầu. Độ phủ cả đường chơi và đường làng từ 92,1% đến 94,8% trên từng cù lao. |
| Luật chơi & Hoạt cảnh, chạy lại ngày 31/12/2026 | `npm.cmd test` đạt **9/9**, gồm 13 thành viên, mô phỏng 72 giờ, 7 chiến lược ủy thác, báo cáo quay lại, nhiệm vụ, thể lực, thẻ sự kiện, vật phẩm, chợ đất, dự án chung, danh hiệu, 13 tạo hình nhân vật, đổi ngoại hình, 8 bậc nhà và metadata hoạt cảnh bản đồ |
| Mô phỏng cân bằng (`node simulate.js`, 20 hạt giống) | Đất trống cuối mùa `0%`, cấp trung vị `7,63`, Gini `0,24`, thời gian âm tiền `0%`, tỷ lệ Auto cân bằng / Chủ động TB `90,6%` |
| Giao diện & Quản trị, bản Giai đoạn 4 | `npm.cmd run build`, `node smoke.js` (`PASS`) trên 4 kích thước màn hình (320×568, 360×640, 390×844, 844×390) + chế độ thiếu WebGL, và `node admin-smoke.js` (`ADMIN PASS`) đều đạt |
| Điện thoại thật | Đã kiểm thử thực tế thành công với cấu hình 13 thành viên |

## Định hướng tiếp theo

| Giai đoạn | Công việc ưu tiên |
| --- | --- |
| 4 · Cảm giác chơi & Thế giới sống động | **Đã triển khai lên VPS:** 13 nhân vật 3D Chibi & Avatar riêng, hiển thị 13 model trên map, diễn hoạt hành động trực tiếp & ủy thác, hiệu ứng mọi hoạt động + âm thanh Web Audio, 4 vùng sinh thái + 8 bậc nhà + dự án chung + Ngày/Hoàng hôn/Đêm. |
| 5 · Tối ưu Game Hub & Không gian bản đồ | **Đã triển khai lên VPS:** Bỏ nền Top HUD (overlay trong suốt trên map + icon SVG màu cho tiền mặt/tài sản/hạng/thể lực), bỏ nền các nút điều khiển map, thu gọn Hub trên/dưới (+không gian bản đồ) và phân màu ngữ nghĩa cho từng thuộc tính ở Hub dưới. |
| 6 · Mở rộng bản đồ Bến Tre | **Đã triển khai lên VPS.** Mở rộng đất liền, bố trí đường và 80 lô phủ gần hết ba cù lao, dựng cầu nơi đường vượt sông, tách chỗ đứng khỏi nền nhà, tăng cây và ruộng, giữ sẵn nhà dân và chợ ngoài 80 nền xây riêng. |

## Nhật ký

| Ngày | Thay đổi | Việc tiếp theo |
| --- | --- | --- |
| 31/12/2026 | Triển khai `d5f1619` lên VPS. Đã kiểm tra toàn vẹn bản sao SQLite trong `backups/phase6-d5f1619/`. Giữ nguyên mốc mùa, 13 thành viên, 80 lô, cấu hình và các mốc lưu. Xác nhận HTTPS 200, Docker healthy và ủy thác tiếp tục hoạt động. | Kiểm tra nhịp 350 ms/ô trên điện thoại thật |
| 31/12/2026 | Triển khai Giai đoạn 5 lên VPS (`release.tar.gz`, đã sao lưu SQLite bằng `backup.sh` và giữ nguyên mùa đang chạy của 13 thành viên): Top HUD trong suốt nổi trên bản đồ với icon SVG cho tiền mặt/tài sản/hạng/thể lực, gộp icon ánh sáng & buff lên header, bỏ nền cụm nút điều khiển map, thu gọn Hub dưới & thanh tab, phân màu ngữ nghĩa cho từng thuộc tính lô đất và số `+/-` trong nhật ký; xác minh HTTPS 200 cho game, admin, `/api/lobby` và bundle mới | Theo dõi trải nghiệm thực tế trên điện thoại thật |
| 31/12/2026 | Triển khai Giai đoạn 4 lên VPS (`phase4-release.tar.gz`, đã sao lưu SQLite và giữ nguyên mùa đang chạy của 13 thành viên): Atlas 2048×2048, 13 model Chibi 3D & chân dung Avatar riêng (tùy chỉnh trong bàn chơi & `/admin`), hiển thị cả 13 model trên bản đồ kèm thẻ tên & trạng thái trực tuyến, `Actor Director` diễn hoạt bước đi/bong bóng/xu bay cho cả online lẫn ủy thác, hiệu ứng toàn bộ hoạt động + âm thanh Web Audio, cảnh quan 4 vùng sinh thái Bến Tre + 8 bậc kiến trúc nhà + công trình dự án chung + sóng biển/sông/mây/cò + Ngày/Hoàng hôn/Đêm; xác minh HTTPS 200 cho game, admin và `/api/lobby` | Theo dõi mùa chơi của 13 thành viên và chuẩn bị Giai đoạn 5 (Gameplay nâng cao) |
| 31/12/2026 | Chốt 13 thành viên gia đình, xác nhận kiểm thử thành công Giai đoạn 3 trên điện thoại thật, khép lại Giai đoạn 3 | Lên kế hoạch và triển khai Giai đoạn 4 (Cảm giác chơi & Bản đồ sống động) |
| 31/12/2026 | Triển khai Giai đoạn 3 (Gia đình): bảng tin 25 tin + thả cảm xúc, tặng xu, chợ đất (rao bán/hủy rao/mua lại), dự án chung hợp tác (Cầu Xứ Dừa → Công viên Ven Sông → Chợ Đêm Bến Tre), 9 danh hiệu gia đình | Nghiệm thu Giai đoạn 3 trên điện thoại thật |
| 31/12/2026 | Nâng cấp ủy thác tự động hoàn toàn, vị trí xuất phát ngẫu nhiên không trùng, mô phỏng cân bằng 72 giờ (`simulate.js`), thể lực, bộ thẻ sự kiện, túi đồ 4 vật phẩm, 7 chiến lược ủy thác, nhiệm vụ ngày và trang quản trị `/admin` | Triển khai Giai đoạn 3 |
