# Đại Gia Đình – Family Tycoon | Thành phố Xứ Dừa

Tài liệu thiết kế trò chơi gia đình, từ bản đầu đến định hướng dài hạn. Các mục ghi **MVP** mô tả bản đang triển khai. Những đề xuất mở rộng cần chơi thử và hiệu chỉnh trước khi bật. [Cài đặt và kiểm thử](README.md).

## 1. Mục tiêu và quyết định mới nhất

Một thế giới chung chạy 24/7, kết hợp bàn cờ bất động sản với game nhàn rỗi. Bố mua đất buổi sáng, mẹ xây nhà gần đó buổi trưa, tối con đi qua trả tiền thuê. Mỗi người chỉ cần khoảng 5–15 phút/ngày, cũng có thể chơi liên tục. Giao diện tiếng Việt, một URL, 10 nhân vật tạo trước, định hướng 10–20 người. Người bận rộn có thể cạnh tranh nhờ ủy thác. Không nạp tiền thật.

| Quyết định | MVP | Hướng phát triển |
|---|---|---|
| Mùa | 3 ngày, 72 giờ chơi từ khi quản trị mở mùa, trừ thời gian tạm dừng | 7 ngày, 30 ngày và vô tận |
| Không gian | Bến Tre, 4 chặng, 96 ô | 10 vùng, 240 ô và mở rộng |
| Thiết bị | Trình duyệt điện thoại dọc, hỗ trợ PC | PWA thêm vào màn hình chính, thông báo |
| Hạ tầng | VPS 2 vCPU, 4 GB RAM, một tiến trình game | Đo tải trước khi thêm dịch vụ |
| Xếp hạng | Tổng tài sản ròng, đồng hạng nếu bằng nhau | Huy chương, danh hiệu, lịch sử |
| Chơi | Không chờ lượt, không giới hạn số lần gieo, không phá sản | Chiến thuật, sự kiện, hợp tác |

## 2. Cân bằng dài hạn

Rủi ro chính là người cày liên tục bỏ xa người bận, đất bị mua hết, tiền thuê tăng quá nhanh và người âm tiền mất động lực. Dùng thu nhập nền, ủy thác, giới hạn mềm phần thưởng, mở đất theo tiến độ, chi phí vận hành và nhiệm vụ phục hồi. Mọi giao dịch đi qua server để xử lý tranh mua. Mỗi nhân vật dùng PIN riêng.

Mục tiêu sau cân bằng là tốc độ tăng tài sản khi chỉ ủy thác đạt 70–85% mức của người chủ động trung bình. Đo phần tăng so với vốn gốc. Mô phỏng 10 người trong 72 giờ và 30 ngày, so nhóm chỉ ủy thác, chơi 5 phút, 15 phút và chơi nhiều. Theo dõi tổng cung tiền, tỷ lệ đất trống, cấp trung vị, thời gian âm tiền, chênh lệch giàu nghèo, lượt ghé từng lô. Mô phỏng kỹ thuật hiện tại chỉ xác nhận số lượt và khóa mùa. Cần kiểm chứng mục tiêu kinh tế riêng.

## 3. Bản đồ Bến Tre

**MVP** dùng đường bao Bến Tre lịch sử từ [geoBoundaries gbOpen VNM ADM1](https://www.geoboundaries.org/api/current/gbOpen/VNM/ADM1/) năm 2008, nguồn geoBoundaries và Wikipedia, public domain theo [metadata đã lưu](source.json). Trích polygon Bến Tre, đổi kinh vĩ độ thành tọa độ phần nghìn độ với gốc 106,1°Đ và 10,4°B. [Cổng du lịch Bến Tre](https://bentretourism.vn/en/introduction) giới thiệu ba cù lao An Hóa, Bảo và Minh cùng bốn sông Tiền, Ba Lai, Hàm Luông, Cổ Chiên. Hai nhánh sông nội vùng, mốc và đường chơi được vẽ cách điệu. Đây là bản đồ trò chơi, không dùng để dẫn đường hay tra cứu địa giới hiện hành.

| Ô | Chặng | Bốn mốc chủ đề |
|---|---|---|
| 0–23 | Bến Tre – Châu Thành | Chợ Bến Tre, Nhơn Thạnh, cầu Rạch Miễu, Cồn Phụng |
| 24–47 | Bình Đại | Châu Hưng, Thới Lai, biển Thừa Đức, cống Ba Lai |
| 48–71 | Giồng Trôm – Ba Tri | Giồng Trôm, Mỹ Lồng, Ba Tri, biển Tân Thủy |
| 72–95 | Cù lao Minh | Thạnh Phú, Cồn Bửng, Mỏ Cày, Cái Mơn |

Mỗi mốc gồm một ô đặc biệt và năm lô đất hư cấu lân cận. Cả vòng có 80 lô, 4 điểm lương, 8 cơ hội bán kẹo dừa (+18.000), 4 biến cố sửa ghe (−8.000). Tên lô gắn với tên mốc và số ô. Kéo để xem, chạm vào ô để tra cứu, chuyển toàn cảnh hoặc trở về quân. Các nhân vật có thể chung ô.

**Mở rộng** thành đường liên thông, cho chọn ngã rẽ và dùng ga hoặc sân bay. Ý tưởng ban đầu gồm 10 khu 24 ô, bản địa hóa bằng cảnh quan và nghề ở Bến Tre khi mở rộng.

| Chủ đề | Vai trò |
|---|---|
| Làng quê | Giá thấp, khởi nghiệp dễ |
| Dân cư | Thu ổn định |
| Công nghiệp | Sản xuất và thu nhập thụ động |
| Biển | Du lịch theo mùa |
| Trung tâm | Giá đất, tiền thuê cao |
| Cao nguyên | Tài nguyên, có thể đổi sang miệt vườn |
| Thương mại | Kinh doanh, trao đổi |
| Giải trí | Trò chơi nhỏ, may mắn |
| Tài chính | Đầu tư, ngân hàng |
| Đảo du lịch | Bất động sản cao cấp |

Phân bổ 240 ô dự kiến gồm 150 đất, 15 cơ hội, 15 biến cố, 5 ngân hàng gửi hoặc vay tiền, 10 ga, 3 sân bay chọn đích, 8 kho báu, 3 bệnh viện, 3 đồn cảnh sát, 8 trò chơi nhỏ, 5 cửa hàng, 5 công trình công cộng, 10 điểm lương. Mùa 30 ngày mở 96, 120, 144, 168, 192, 216, 240 ô vào các ngày 1, 4, 7, 10, 15, 20, 25. Mùa vô tận thêm đảo hoặc thành phố khi tỷ lệ đất có chủ vượt ngưỡng. Mùa 3 ngày mở sẵn 96 ô.

## 4. Xúc xắc và di chuyển

**MVP** server gieo hai viên độc lập từ 1 đến 6, đi tổng số bước theo vòng tăng dần. Khi qua hoặc dừng tại điểm lương được 12.000 xu, hồi 30 phút riêng từng điểm và từng người. Xử lý ô đến, trừ tiền thuê hoặc nhận sự kiện ngay. Có thể mua hoặc gieo tiếp để bỏ qua. Không cần nút kết thúc lượt. Khoảng cách tối thiểu giữa hai lần gieo là 850 ms để hạn chế bấm lặp. Hoạt ảnh từng bước hỗ trợ cài đặt giảm chuyển động.

**Mở rộng** tua nhanh, tương tác khi gặp nhau. Thể lực tối đa 100, tốn 1 mỗi lần gieo tay, hồi 1 mỗi 5 phút và bổ sung bằng nhiệm vụ, sự kiện, vật phẩm.

| Thể lực | Hiệu suất thưởng hệ thống |
|---|---|
| 80–100 | 120% |
| 50–79 | 100% |
| 30–49 | 80% |
| 10–29 | 50% |
| 0–9 | 20% |

Hết thể lực vẫn gieo, mua đất và xây. Thêm hạn mức mềm cho thưởng hệ thống, điểm lương, cơ hội mua giá ưu đãi. Phát hiện lặp tuyến để chuyển tiền thuê. Kiểm soát tổng thiệt hại trong khoảng thời gian.

## 5. Ủy thác và thu nhập

**MVP** mặc định tắt. Bật trong thẻ Ủy thác, vẫn chạy khi đóng web hoặc đăng xuất. Gieo tay tự tắt. Theo nhịp chung 5 phút tính từ đầu mùa, lượt đầu có thể đến sớm hơn 5 phút. Mỗi nhịp, đổi thứ tự ưu tiên giữa 10 người, gieo và xử lý như chơi tay. Mua lô trống hoặc xây một cấp trên đất mình vừa đến nếu sau chi còn ít nhất 200.000 xu. Không tiêu thể lực tay. Mỗi giờ cả 10 người nhận 5.000 xu dù online hay offline, tức 120.000/ngày. Tối đa 288 lượt/ngày/người, 8.640 lượt/3 ngày cho cả nhà, 86.400 lượt/30 ngày nếu mở rộng. Xử lý bù theo thứ tự nhịp, kể cả nhịp cuối. Giữ 12 thông báo gần nhất mỗi người.

**Mở rộng** thưởng đăng nhập 30.000, thu nhập công trình, tiền thuê và sự kiện. Cho chọn một trong bảy chiến lược.

- An toàn giữ tiền và hạn chế đầu tư.
- Cân bằng mua và xây theo ngân sách.
- Thu gom đất ưu tiên đất chưa có chủ.
- Nhà phát triển ưu tiên nâng cấp.
- Đại gia tập trung lô cao cấp.
- Tích lũy giảm chi tiêu.
- Tùy chỉnh cho bật tắt gieo, mua, xây, mua lại, dùng đồ, tự chọn ngã rẽ. Ví dụ dự phòng 200.000, giá trần 150.000, cấp trần 30.

Báo cáo trở lại gồm thời gian vắng, lượt, bước, số đất mua, số lần xây, lương, thưởng, tiền thuê hai chiều, phạt, chi đầu tư, chênh tiền mặt, giá trị tài sản tăng và hạng trước sau. Ví dụ sau 8 giờ 32 phút và 102 lượt, lương 42.500 theo cách tính chia nhỏ giờ dự kiến, thu thuê 125.000, thưởng 58.000, trả thuê 72.000, phạt 15.000, đầu tư 100.000. Tiền mặt tăng 38.500, vốn mới trong đất 100.000, hạng 5 lên 3. MVP trả lương theo giờ tròn.

## 6. Bất động sản và nâng cấp

**MVP** vốn 1.000.000 xu. Mua khi đứng đúng ô trống. Xây từ xa trong Nhà đất, mỗi lần một cấp, tối đa 100. Giá P từ 46.000 đến 106.000 cho mùa thử, khung dài hạn 20.000–500.000. Với L là cấp hiện tại, làm tròn đến xu.

- Chi phí cấp tiếp theo bằng P × (0,10 + 0,003 × L).
- Thuê bằng P × 0,03 × (1 + 0,15 × L).
- Giá trị bằng P cộng tổng phí xây chuẩn từ cấp 0 tới L−1. Mua và nâng cấp chuyển tiền thành tài sản. Tránh tính trùng tiền đã chi.

| Cấp | Phí tiếp theo khi P = 100.000 | Thuê | Giá trị |
|---|---:|---:|---:|
| 0 | 10.000 | 3.000 | 100.000 |
| 10 | 13.000 | 7.500 | 213.500 |
| 25 | 17.500 | 14.250 | 440.000 |
| 50 | 25.000 | 25.500 | 967.500 |
| 75 | 32.500 | 36.750 | 1.682.500 |
| 100 | — | 48.000 | 2.585.000 |

**Đồ họa dự kiến** thay mô hình theo các mốc sau. MVP dùng nhà mái màu theo chủ, chiều cao tăng mỗi 10 cấp.

| Cấp | Hình thái |
|---|---|
| 0 | Đất trống, hàng rào |
| 1–5 | Nhà cấp 4 |
| 6–10 | Nhà phố |
| 11–15 | Biệt thự |
| 16–20 | Chung cư |
| 21–30 | Khách sạn |
| 31–40 | Trung tâm thương mại |
| 41–50 | Cao ốc văn phòng |
| 51–60 | Khách sạn 5 sao |
| 61–70 | Tháp tài chính |
| 71–80 | Khu phức hợp |
| 81–90 | Siêu đô thị |
| 91–99 | Thành phố tương lai |
| 100 | Kỳ quan |

Từ cấp 10 cho chuyên môn hóa khách sạn tăng thuê, văn phòng tăng thu thụ động, thương mại tăng thưởng kinh doanh, sản xuất tạo vật liệu, du lịch hưởng sự kiện, tài chính tăng tích lũy. Bổ sung giảm 20% phí khi đứng tại lô, nâng nhiều cấp, xây hàng loạt, ngân sách tự động và đặt tên công trình. Khi giảm giá cần kiểm soát chênh lệch giá trị ghi nhận.

## 7. Khi đất khan hiếm

Đến đất người khác vẫn trả tiền thuê, sau đó có thể đề nghị mua lại, gửi lời nhắn. Chủ đồng ý, từ chối hoặc trả giá. Chợ có đăng bán, đấu giá và đổi nhiều lô. Ví dụ đổi hai lô nhỏ lấy một lô trung tâm. Khách sạn cấp 35 giá gốc 100.000 có giá trị 628.500 và thuê 18.750.

| Số lô trong khu | Hiệu ứng dự kiến |
|---|---|
| 2 | +5% thuê |
| 4 | +10% thuê |
| 6 | +15% thu thụ động |
| 8 | −10% phí xây |
| 10 | Danh hiệu chủ khu |

Giới hạn cộng dồn và mở dự án công cộng cho người đến sau.

## 8. Tiền âm

**MVP** vẫn gieo, hưởng lương, thưởng, thu thuê, ủy thác, tham gia sự kiện. Chặn mua và xây khi không đủ tiền. Không phá sản, không lãi phạt tự động.

**Mở rộng** bán tài sản, bảo hiểm tiền thuê, trần thiệt hại qua đêm. Âm dưới 100.000 tăng 10% lương, từ 100.000 đến 500.000 tăng 25%, quá 500.000 tăng 50% và giảm phạt hệ thống. Âm liên tục 24 giờ mở nhiệm vụ phục hồi. Xét cả tài sản ròng để tránh trục lợi.

## 9. Xếp hạng

Tài sản ròng = tiền mặt có dấu + đất và công trình theo bảng giá hệ thống + tiền gửi + đầu tư − dư nợ chưa phản ánh trong tiền mặt. MVP chỉ có tiền mặt và nhà đất. Không lấy giá thỏa thuận để nâng hạng. Ví dụ mẹ có 1,2 triệu tiền mặt và 15,8 triệu nhà đất thì đạt 17 triệu. Bố âm 0,5 triệu và có 16 triệu nhà đất vẫn đạt 15,5 triệu.

Danh hiệu dự kiến gồm Đại gia số một (tổng tài sản), Địa chủ (số đất), Trùm xây dựng (tổng cấp), Vua tiền mặt, Thánh may mắn (thưởng), Nhà tài trợ (trả thuê), Phượt thủ (số bước), Ông vua ủy thác (thu tự động), Ngôi sao đang lên (tăng trưởng ngày), Người hào phóng (giúp đỡ).

## 10. Nội dung và sự kiện

Mục tiêu 100–200 thẻ có câu chuyện gia đình. Ví dụ lì xì +50.000, sinh nhật nhận quà, hỏng xe −15.000, tìm chó lạc nhận vật phẩm, ăn cưới −30.000, sốt đất tăng thuê 2 giờ, mưa giảm doanh thu khách sạn, trúng thưởng +100.000, sửa nhà mất phí, bà cho 20.000, mời cả nhà ăn phở tặng mỗi người một ít xu, dọn nhà hồi thể lực.

| Sự kiện chung | Lịch | Hiệu ứng |
|---|---|---|
| Giờ vàng | 1 giờ | Tăng thưởng di chuyển |
| Lễ hội biển | 6 giờ | Tăng doanh thu biển |
| Ngày xây dựng | 12 giờ | Giảm 20% phí nâng |
| Bùng nổ kinh tế | 24 giờ | Tăng thu thụ động |
| Ngày hội gia đình | Cuối tuần | Nhiệm vụ chung |
| Đấu giá đặc biệt | Hằng ngày | Mở lô hiếm |
| Săn kho báu | Ngẫu nhiên | Đặt kho báu |

Dự án gia đình cùng góp xây cầu mở đảo, công viên, sân bay, tượng đài, tuyến đường hoặc trung tâm thương mại. Hiện mục tiêu, tiến độ, đóng góp mỗi người và quyền lợi chung. Ví dụ cầu 10 triệu, bố 2,5 triệu, mẹ 2 triệu, anh 1,5 triệu, em 1 triệu, đạt 70%.

## 11. Vật phẩm

Nhận từ nhiệm vụ, đăng nhập, sự kiện hoặc mua bằng xu. Xúc xắc vàng chọn số bước, xúc xắc chính xác chọn 1–6, vé máy bay đổi vùng, khiên miễn một lần thuê, phiếu giảm phí xây, nam châm tăng thưởng có thời hạn, búa thần tăng một cấp trong hạn mức, cỏ bốn lá tăng xác suất tốt, nước tăng lực hồi thể lực, bảo hiểm giảm thiệt hại, tăng tốc ủy thác tạm thời.

## 12. Gia đình

MVP có Bố, Mẹ, Anh, Em, Ông, Bà, Chú, Cô, Bin, Na với biểu tượng và màu riêng. Cho đổi tên thân mật, ảnh thật, nhân vật chibi, phương tiện, câu cửa miệng và biểu cảm. Gợi ý bố ô tô xanh dương, mẹ xe tay ga hồng, anh xe máy đỏ, em xe đạp tím, ông máy kéo nâu, bà xe ba bánh cam. Thẩm mỹ không ảnh hưởng sức mạnh.

Bảng tin có giờ, giao dịch, xây khách sạn, thu thuê, kho báu, vượt hạng và nhiệm vụ. Ví dụ “10:20 Bố vừa trả 125.000 tiền thuê cho Mẹ”. Thêm cảm xúc, bình luận, nhắn tin, tặng quà. Sinh nhật, Tết lì xì, Trung thu săn bánh, Giáng sinh tặng quà, kỷ niệm gia đình có nhiệm vụ đặc biệt.

## 13. Giao diện

Ưu tiên điện thoại dọc và thao tác bằng ngón cái. Sảnh chọn nhân vật → PIN → bản đồ. Đầu màn hình hiện tên, đồng hồ, tiền, tổng tài sản và hạng. Giữa là thành phố thu nhỏ. Dưới là chi tiết ô, mua hoặc xây và nút gieo. Thanh điều hướng có bản đồ, nhà đất, xếp hạng, ủy thác và nhật ký trong ủy thác.

MVP kết hợp SVG với cây và nhà 3D chiếu trực giao, giữ nền và ô chơi khi thiếu WebGL. Định hướng diorama isometric low poly, cờ chủ đất, nhà phát triển theo cấp, chibi, xe, cây, mặt nước chuyển động, ngày đêm theo giờ thật, thời tiết, zoom xoay, xúc xắc 3D, tiền bay, pháo hoa. Sảnh thêm trạng thái online, ngủ, ủy thác. Bổ sung báo cáo offline, tin tức, túi đồ, nhiệm vụ, cài đặt và âm thanh.

## 14. Mùa giải

| Mùa | Bản đồ | Cấp tối đa | Tiến độ |
|---|---:|---:|---|
| Thử 3 ngày | 96 | 100 | Khóa sau 72 giờ |
| Nhanh 7 ngày | 120 | 50 | Nhanh, dịp lễ |
| Tiêu chuẩn 30 ngày | 240 | 100 | Bình thường |
| Vô tận | 240+ | 100+ | Tùy chỉnh, không reset |

MVP dừng hành động khi hết giờ, chốt bảng xếp hạng sau nhịp cuối, giữ dữ liệu xem lại. Không tự xóa ván. Tương lai lưu thống kê, ảnh thành phố cuối mùa, huy chương, danh hiệu, trang phục, trang trí và lịch sử. Quản trị viên mở mùa mới với tài chính khởi tạo lại.

## 15. Kiến trúc và hiệu năng

Một URL HTTPS qua Caddy đến Node.js 24, React và Vite. HTTP JSON nhận lệnh, SSE truyền trạng thái cho thiết bị đăng nhập. Một tiến trình, một hàng đợi ghi, một kết nối PostgreSQL, khóa tư vấn ngăn hai tiến trình cùng điều khiển mùa. SQLite dành cho chạy thử cục bộ. Không phụ thuộc Ollama. Lưu trạng thái gồm nhịp, ví, vị trí, lô, cấp và nhật ký trong một bản ghi trước khi phát. Trong tranh mua chỉ trạng thái hợp lệ đầu tiên được ghi. Server tự sinh xúc xắc, tính đường, thu chi, chủ đất và giờ kết thúc. Client phụ trách hiển thị, hiệu ứng.

Kiểm tra nhịp mỗi 10 giây, không ghi khi không đổi, bù nhịp sau sự cố từ bản lưu, không tạo bộ đếm riêng từng người. Gửi nhật ký riêng cho chủ. Tải phần 3D sau đăng nhập, gộp hình học, kết xuất lại khi cấp đất thay đổi. VPS không dựng hình. Dự toán Compose cho game 0,8 CPU/384 MiB, PostgreSQL 0,7 CPU/768 MiB, Caddy 0,3 CPU/192 MiB. Chừa tài nguyên cho hệ điều hành. Đây là giới hạn cấu hình, cần đo tải thực tế, nhất là khi build. Dự kiến 20 GB SSD trống gồm dữ liệu và bản sao lưu.

Đề xuất kỹ thuật ban đầu còn có TypeScript, React Three Fiber, Tailwind, Zustand, GSAP, Fastify, Socket.IO, Prisma, worker riêng, Nginx thay Caddy, Blender xuất GLB. MVP dùng JavaScript, CSS, Three.js trực tiếp và thư viện pg để giảm thành phần vận hành. Cân nhắc lại khi mở rộng.

## 16. Truy cập

Một URL gia đình, không đăng ký hoặc email. PIN 6 số riêng mỗi nhân vật, giới hạn thử sai, cookie HttpOnly, HTTPS khi triển khai. Ghi nhớ tối đa 7 ngày nếu server hoạt động liên tục. Khởi động lại cần đăng nhập lại. PIN sản xuất do chủ nhà đặt trong biến môi trường và giữ bí mật. Dự kiến cho quản trị đặt lại mã và tùy chọn PIN 4–6 số trong mạng riêng.

## 17. Trang quản trị

Đã triển khai tại /nam-luyen-family-game/admin trên VPS dùng Nginx và SQLite WAL, giới hạn 0,5 vCPU và 256 MiB cho game. Quyền quản trị độc lập. Có thể sửa tên, ảnh, PIN, điều khiển mùa và bàn thử, chỉnh kinh tế, theo dõi người trực tuyến, sao lưu và phục hồi. Xem [hướng dẫn vận hành thực tế](README.md#vps-pageviet-đang-sử-dụng). Cấu hình Caddy và PostgreSQL ở mục 15 là lựa chọn khác chưa tích hợp quản trị.

Dự kiến bổ sung gia hạn, chu kỳ và chiến lược ủy thác, bản đồ, lịch sự kiện, vật phẩm, tặng thưởng, sửa sai có nhật ký, tra cứu nguồn tiền, thống kê lạm phát và tăng trưởng.

## 18. Lộ trình

1. **Giai đoạn 1** tạo 10 nhân vật, PIN, 96 ô/4 chặng, di chuyển, mua, xây 100 cấp, thuê, tiền âm, đồng bộ, thu nhập và ủy thác, bảng hạng, lưu PostgreSQL. Chuẩn bị Docker Compose, còn triển khai thật và nghiệm thu VPS.
2. **Giai đoạn 2** 240 ô, chiến lược ủy thác, thể lực, thẻ sự kiện, vật phẩm, nhiệm vụ ngày, báo cáo offline, nhiều mùa, quản trị và cân bằng bằng mô phỏng.
3. **Giai đoạn 3** chợ, đấu giá, tặng quà, bảng tin, biểu cảm, sinh nhật, dự án chung, danh hiệu, lịch sử.
4. **Giai đoạn 4** nhân vật 3D cá nhân hóa, xe, thời tiết, ngày đêm, âm thanh, trò chơi nhỏ, thành phố mới, vô tận, thông báo di động.

5. **Giai đoạn 5** đã triển khai Game Hub thu gọn và HUD trong suốt trên bản đồ.
6. **[Giai đoạn 6](GIAI-DOAN-6.md)** đã mở rộng đất liền trên bản cục bộ, bố trí lại đường và 96 ô để phủ gần hết ba cù lao, có cầu ngay từ đầu mùa tại mọi nơi đường vượt sông, giữ nguyên đường bao Bến Tre và tên 16 mốc. Nhà dân, chợ và công trình đặc trưng nằm ngoài nền xây của người chơi.

## 19. Cấu hình nghiệm thu

Mở một mùa mới 72 giờ. Kiểm tra 10 ví mỗi ví một triệu xu, 96 ô, hai viên xúc xắc, gieo độc lập, quyền mua, cấp 100, tiền thuê, chơi khi âm, thu 5.000 mỗi giờ, tự động 5 phút, bảng hạng sau thay đổi. Đối chiếu hai thiết bị, tắt trình duyệt, khởi động lại server và thử thao tác khi hết thời gian. Trước khi công khai, kiểm tra HTTPS và khôi phục từ bản sao, đo RAM, CPU, độ trễ trên VPS. Các tham số dài hạn ở mục 2–6 chưa chốt bằng dữ liệu chơi thật.

## 20. Trải nghiệm cuối mùa

Khởi đầu với đất trống và cây dừa, sau đó nhà cửa mang màu từng thành viên dần xuất hiện. Mỗi ngày mở game có một câu chuyện để kể. Cuối mùa cả nhà nhìn lại thành phố chung, xem ai giàu nhất, ai may mắn nhất và ai đã trả tiền thuê cho mẹ nhiều nhất. Giữ thành tích hợp tác song song với cạnh tranh cá nhân.
