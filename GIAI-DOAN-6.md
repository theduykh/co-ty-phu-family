# Giai đoạn 6 · Mở rộng bản đồ Bến Tre

**Đã triển khai lên VPS ngày 31/12/2026** từ commit `d5f1619`. Docker báo healthy. Game, quản trị, API sảnh và các tệp giao diện trả HTTP 200. Cần nghiệm thu thêm trên điện thoại thật.

## Hình dáng và địa danh

- Dùng trực tiếp 65 điểm trong `outline.json`. Giữ nguyên tỷ lệ hai trục, hướng bản đồ và đường bao Bến Tre. Sáu tuyến sông dùng các điểm điều khiển từ giai đoạn 5.
- Mở rộng hệ tọa độ địa hình với hệ số 2,7 trên cả hai trục. Giữ kích thước quân và nhà. Bố trí lại tuyến đi, bề rộng sông, nền lô và các cụm dân cư.
- Giữ tên và thứ tự 16 địa danh, 96 ô, giá đất, cấp xây và mã sở hữu. Một số điểm dừng được dời trong khu vực của mốc để tránh nước và chừa chỗ xây.
- Phân biệt vòng đường có nét đứt nối các ô với đường làng nhỏ nối các khu dân cư. Cầu xuất hiện sẵn ở 10 đoạn vượt nước trên vòng chơi và 2 đoạn trên đường làng. Dự án Cầu Xứ Dừa nâng cấp một cầu hiện hữu.

## Cảnh quan và nền xây

- Bản đồ ban đầu có 105 nhà dân, 16 quầy chợ, 3 hải đăng, ao nuôi, sân phơi bánh tráng Mỹ Lồng, vườn hoa Cái Mơn, cây và ruộng. Các vị trí cố định trong `geography.js` tách biệt với đất của người chơi.
- Mỗi ô đất có lối nối tới nền riêng. Chạm vào nền hoặc ô tròn để chọn. Mua cấp 0 chỉ thêm viền màu. Từ cấp 1, nhà xuất hiện ở đúng nền và giữ nguyên vị trí khi nâng cấp.
- Nhiều người chung ô được gom thành một nhóm. Chạm +N để xem danh sách.
- Sau 440 mili giây tung xúc xắc, mỗi bước đi mất 350 mili giây. Camera và nhân vật cùng nhịp. Lượt 12 nút đi trong 4,2 giây.

## Kiểm chứng

| Chỉ số | Kết quả |
| --- | --- |
| Nền xây và điểm dừng trên đất khô | 80/80 nền và 96/96 điểm dừng |
| Khoảng cách tới ô đất gần nhất, nhỏ nhất và trung vị | 41,30 và 60,94 đơn vị |
| Tỷ lệ đất cách đường tối đa 80 đơn vị, tính cả đường làng | 94,1%, 94,8% và 92,1% trên ba cù lao |
| Kiểm thử | 13/13 đạt, build thành công, game PASS, ADMIN PASS |

Kiểm tra hình học bằng `npm.cmd test`. Kiểm thử trình duyệt bằng `node smoke.js` sau khi build. Ảnh toàn cảnh và khu chợ lưu trong `output/playwright/ben-tre.png` và `output/playwright/cho-ben-tre.png`. Cần đánh giá độ mượt và dung lượng bộ nhớ trên điện thoại thật.
