# Đại Gia Đình · Bến Tre

[Tiến độ hiện tại và việc cần làm tiếp theo](TIEN-DO.md)

[Bản thiết kế đầy đủ](THIET-KE.md). Ứng dụng độc lập với Việt Du. Chạy mọi lệnh dưới đây trong thư mục family, dùng Node.js 24.

## Chạy thử trên Windows

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start
```

Mở [bàn chơi trên máy](http://127.0.0.1:5180). Lần đầu server sinh mã trong local-pins.txt, mỗi dòng có tên và PIN. Giữ riêng tệp này. Đăng nhập thành công lần đầu khởi động đồng hồ cho cả nhà. Muốn thử ván riêng, đặt `$env:FAMILY_DB = ":memory:"` trước khi start. Mặc định lưu family.sqlite. Mỗi lần sửa giao diện cần build lại và khởi động lại server. Local chỉ nhận kết nối từ máy này.

Chọn nhân vật, gieo, mua khi đến lô trống, mở Nhà đất để nâng cấp. Bật Ủy thác trước khi rời game nếu muốn chơi tiếp tự động. Đăng xuất vẫn giữ ủy thác. Mùa kết thúc sau 72 giờ và giữ bảng hạng. Khi thử quản trị cục bộ, dùng SQLite và đặt ADMIN_KEY ngẫu nhiên dài từ 24 ký tự trước khi chạy. Khi đó chỉ quản trị viên mở mùa qua /admin. Không dùng khóa VPS cho môi trường thử.

## Kiểm thử

```powershell
npm.cmd test
npm.cmd run build
node smoke.js
```

Smoke dùng Edge và hai phiên Playwright trên 390×844 và 360×640, cổng 5196, SQLite trong RAM. Kiểm tra thêm 320×568, 844×390, chọn ô, toàn cảnh, chụm hai ngón và chơi khi thiếu WebGL. Trong phép thử cuối, thông báo không tạo được WebGL là dự kiến. Ảnh nằm tại output/playwright/. Bộ test kiểm tra luật và mô phỏng 10 người tự động suốt mùa. Docker không cần cho chế độ này.

## Bản đồ trên điện thoại

Kéo để xem khu vực khác, chụm hoặc tách hai ngón để đổi tỷ lệ. Chạm vào ô để xem thông tin, dùng nút ngắm để về quân của mình. Nút bốn góc mở toàn cảnh. Xoay ngang màn hình để đặt bảng thao tác bên cạnh bản đồ.

Từ giai đoạn 6, chạm ô tròn hoặc nền đất nối với ô để xem cùng một lô. Viền màu cho biết đất đã có chủ. Nhà của người chơi xuất hiện từ cấp 1. Nhà dân, chợ và hải đăng có sẵn ngoài các lô xây. Khi nhiều người cùng ô, chạm dấu +N trên quân để xem danh sách.

Tệp geography.js lưu địa hình, tuyến đường, vị trí nền và tính các nhịp cầu từ giao điểm đường với sông. Các mô hình trong models.js được Three.js dựng một lần theo góc nhìn cố định. terrain.js giữ bộ hình dùng chung, delta.js ghép cảnh vào canvas, Board.jsx quản lý camera, quân, ô và chuyển động ghe. Thiết bị thiếu WebGL dùng ký hiệu thay mô hình. Không cần dịch vụ đồ họa trên VPS.

## VPS PageViet đang sử dụng

[Mở game](https://pageviet.xyz/nam-luyen-family-game) · [Quản trị](https://pageviet.xyz/nam-luyen-family-game/admin)

Quản trị dùng ADMIN_KEY trong .env trên VPS. Phiên tồn tại trong bộ nhớ của trang tối đa hai giờ, tải lại trang cần đăng nhập lại. Lần đăng nhập quản trị tiếp theo thay thế phiên cũ. Nên lưu khóa vào trình quản lý mật khẩu riêng. Khi đổi khóa, cập nhật .env và tạo lại riêng container game.

- **Mùa giải** cho phép bắt đầu 72 giờ, tạm dừng cả ủy thác và thu nhập, tiếp tục, chốt hạng sớm và đặt lại. Khi đặt lại mùa chính, người chơi trở về sảnh chờ. Chọn Bắt đầu để mở ván tiếp theo.
- **Tạo mùa thử** chuyển toàn bộ người chơi sang bàn thử, giữ riêng bàn chính và thông số kinh tế. Quay về mùa chính rồi chọn Tiếp tục nếu mùa chính đang tạm dừng. Việc chuyển bàn đăng xuất người chơi.
- **Gia đình** hiển thị kết nối SSE mỗi 10 giây. Tên và ảnh hiển thị công khai ở sảnh trước khi nhập PIN. Ảnh đại diện được cắt vuông 128 px trên thiết bị. Hồ sơ dùng chung cả hai bàn. PIN mới có 6 số, được lưu dưới dạng mã băm và thu hồi phiên nhân vật đó. Nếu quên, đặt lại PIN.
- **Kinh tế** điều chỉnh vốn mùa mới, tỷ lệ giá đất (kể cả giá trị tài sản và chi phí xây), tỷ lệ thuê cơ bản, thu nhập giờ và lương qua trạm. Mỗi lần lưu áp dụng cho bàn hiện tại chưa kết thúc, trừ vốn khởi đầu. Thay đổi trong mùa thử không thay thế thông số mùa chính.
- **Bản lưu** giữ 30 mốc gần nhất trong SQLite, bao gồm mốc tự động trước thao tác thay thế ván. Phục hồi bàn, kinh tế và trạng thái thử, giữ hồ sơ và PIN hiện tại. Ván đang chạy khi lưu sẽ được phục hồi ở chế độ tạm dừng. Sao lưu toàn bộ SQLite bằng cron là lớp dự phòng riêng.

Thư mục máy chủ là `/root/tuton/nam-luyen-family-game`. Dùng Docker Compose 1.29.2, Node 24, SQLite WAL trong `data/`, mạng ngoài `tuton_wpnet`. Nginx chuyển tiếp cả đường dẫn cho server theo [game.nginx](deploy/game.nginx). Cấu hình trước triển khai lưu ở `/root/tuton/nginx.conf.bak-20261231-114635`. Nếu cần hoàn tác, kiểm tra các thay đổi về sau, bỏ riêng hai location của game, giữ nguyên inode của file bind mount, chạy `docker exec nginx nginx -t` trước khi reload.

Chủ máy xem PIN **ban đầu** trên terminal SSH riêng tư bằng lệnh sau. PIN và tên đã đổi trong trang quản trị không cập nhật vào danh sách khởi tạo này. Không chia sẻ toàn bộ đầu ra.

```sh
docker exec nam-luyen-family-game node --input-type=module -e 'import {names} from "./game.js"; process.env.PINS.split(",").forEach((pin,i)=>console.log(names[i],pin))'
```

Cron chạy `backup.sh` lúc 03:15 giờ Việt Nam, giữ 7 ngày sao lưu gần nhất trên cùng VPS. Sao chép bản sao ra ngoài VPS định kỳ và giữ riêng .env. Để phục hồi, dừng riêng game, lưu cả thư mục data cũ gồm WAL, khôi phục file sao lưu vào thư mục data mới dưới tên family.sqlite với UID/GID 1000 rồi khởi động lại game.

Đóng gói bản cập nhật từ thư mục family trên Windows

```powershell
npm.cmd test
npm.cmd run build:vps
Copy-Item server.js,control.js,game.js,geography.js,protocol.js,outline.json,package.json,smoke.js deploy/app/
node admin-smoke.js
Push-Location deploy/app
$env:FAMILY_BASE='/nam-luyen-family-game'
node smoke.js
Remove-Item Env:FAMILY_BASE
Pop-Location
tar.exe -C deploy -czf release.tar.gz Dockerfile docker-compose.yml .dockerignore deploy.sh backup.sh game.nginx app/server.js app/control.js app/protocol.js app/package.json app/game.js app/geography.js app/outline.json app/dist
```

> Lưu ý: Không copy thư mục `dist/` từ `npm run build` (dùng base `/`). Bắt buộc build bằng `npm run build:vps` để đúng base `/nam-luyen-family-game/`. Script `deploy/deploy.sh` cũng tự kiểm tra `app/dist/index.html` và sẽ dừng nếu sai base.

Chuyển gói vào đúng thư mục game, chạy `./backup.sh`, giải nén, đảm bảo app và dist cho phép UID 1000 đọc rồi chạy `sh deploy.sh`. Nếu Compose v1 gặp lỗi khi tạo lại container, dừng và gỡ riêng container game trước khi chạy lại. Giữ nguyên data, backups và .env. Không chạy Compose từ thư mục cha.

## Phương án khác cho VPS Linux riêng với PostgreSQL và Caddy

Cần Docker Compose v2, DNS trỏ về VPS và cổng 80/443 dành cho Caddy. Nếu máy đã có proxy quản lý tên miền, bỏ dịch vụ proxy trong bản Compose triển khai, chỉ publish game tại 127.0.0.1:5180:5180 và cấu hình proxy hiện có chuyển tiếp HTTPS, tắt buffering cho /api/events, cho phép kết nối dài. Không public PostgreSQL. Dùng một hostname dành riêng cho game.

Chép thư mục family (bỏ node_modules, dist, .env, PIN local, SQLite) lên VPS. Trong thư mục này tạo .env chỉ chủ máy đọc được. Ví dụ dưới đây sinh mật khẩu và mười mã riêng, dừng nếu đã có .env. Thay game.example.org bằng tên miền thực.

```sh
umask 077
test ! -e .env && python3 - <<'PY'
import secrets
pins = secrets.SystemRandom().sample(range(100000,1000000),10)
with open('.env','x') as f:
    print('DOMAIN=game.example.org', file=f)
    print('DB_PASSWORD='+secrets.token_hex(24), file=f)
    print('PINS='+','.join(map(str,pins)), file=f)
PY
docker compose config -q
docker compose up -d --build
docker compose ps
docker stats --no-stream
```

Thứ tự PIN là Bố, Mẹ, Anh, Em, Ông, Bà, Chú, Cô, Bin, Na. Không dùng khoảng trắng, không gửi cả danh sách cho người chơi. Đổi tên trong game.js trước khi build mùa đầu. Sau khi đổi PINS, chạy lại `docker compose up -d`. Không thay mật khẩu DB chỉ bằng cách sửa .env khi volume đã có dữ liệu.

Trước khi mời cả nhà, kiểm tra trang chọn nhân vật trên HTTPS và tình trạng dịch vụ. Dùng môi trường thử riêng nếu cần đăng nhập trước ngày bắt đầu. Kiểm tra game và luồng cập nhật sau proxy bằng hai máy. Khi cập nhật dịch vụ, phiên đăng nhập mất nhưng trạng thái game lưu trong PostgreSQL. Không nhân bản tiến trình game.

## Sao lưu

```sh
umask 077
docker compose exec -T db pg_dump -U postgres -Fc family > "family-$(date +%Y%m%d-%H%M%S).dump"
```

Lưu bản sao ngoài VPS và giữ .env riêng. Để kiểm tra khôi phục, dùng một database trống tách biệt, chẳng hạn family_verify chưa tồn tại. Thay backup.dump bằng tệp vừa tạo.

```sh
docker compose exec -T db createdb -U postgres family_verify
docker compose exec -T db pg_restore -U postgres -d family_verify --exit-on-error < backup.dump
docker compose exec -T db psql -U postgres -d family_verify -c 'SELECT id, length(data) FROM family_season'
```

Không dùng `docker compose down -v` với dữ liệu cần giữ. Theo dõi CPU/RAM khi nhiều thiết bị gieo liên tục. Nếu build trên VPS ảnh hưởng dịch vụ khác, build image trên máy phát triển rồi chuyển image. Giới hạn container trong compose.yaml áp dụng khi chạy, không giới hạn công đoạn build.

### Ảnh đại diện gia đình

Ảnh cá nhân được giữ ngoài Git. Trước khi build, đặt ảnh JPEG vuông theo ID người chơi (từ 0 theo thứ tự trong `game.js`) vào hai thư mục sau.

- `public/previews/<id>.jpg` dùng ảnh 64 × 64 px công khai trên màn hình đăng nhập.
- `public/portraits/<id>.jpg` dùng ảnh 160 × 160 px sau khi đăng nhập qua máy chủ game.

Khi thiếu ảnh, game dùng chân dung mặc định. Giữ bản sao ảnh riêng khi chuyển máy hoặc triển khai lại. Dùng máy chủ game để phục vụ bản build vì máy chủ tệp tĩnh có thể công khai toàn bộ ảnh.
