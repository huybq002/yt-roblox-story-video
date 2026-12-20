# Tập 1: Hộp Quà Mất Tích (kịch bản v1)

Kịch bản: `projects/tin-mat-8a/ep01/script.txt` (136 dòng thoại, ~8.600 ký tự, giọng đã tạo thử: **7 phút 57 giây**, cộng đuôi ≈ 8:20). Giọng: `voices.json` cùng thư mục (toàn giọng miền Bắc). Dòng bắt đầu bằng `#` là mốc cảnh, không đọc.

## Vụ án (lời giải chỉ dùng dữ kiện công khai)
Mười chín tháng mười một, hôm trước Ngày Nhà Giáo. Hộp quà của lớp (xanh dương, nơ trắng, bộ bút + khung ảnh + thiệp 32 chữ ký) cất trong tủ cuối lớp, lớp khóa cửa lúc tiết thể dục. Quay lại: tủ khóa nguyên, hộp biến mất. Hùng buộc tội Bơ vì vụn bánh quy sữa.

| # | Dữ kiện (Tín đọc, không đoán) | Rút ra |
|---|---|---|
| 1 | Thời khóa biểu: tiết 4 thể dục, 9:35–10:20 | Cửa sổ thời gian 45 phút, lớp khóa |
| 2 | Sổ mượn chìa dự phòng, phòng bảo vệ: "Cô Lan, 9:40, tủ 8A" | Kẻ lấy dùng chìa, không phá khóa |
| 3 | Bảng họp tổ Văn 8:50–10:10, phòng lầu ba | Cô Lan đang họp: người mượn đóng giả cô |
| 4 | Chữ L trong sổ trơn, cô Lan viết L có móc; góc trang sổ bị xé hình tam giác | Chữ ký giả; mảnh giấy xé dùng cho đuôi cáo |
| 5 | Sổ mượn xe đẩy sách: 9:38, "lớp 7C trực" nhưng tuần này là 7A | Hộp được chở bằng xe đẩy sách |
| 6 | Cô Thủ Thư: xe đẩy trả 10:05, phủ vải, có đuôi cáo giấy; góc xé khớp trang sổ | Hộp nằm trong phòng sau thư viện; cùng một kẻ làm cả hai |

Vụn bánh nằm ngoài tủ, tủ khóa kín nên không liên quan: Bơ vô tội.

## Ba đỉnh và nhịp
| Mốc | Đỉnh | Vị trí |
|---|---|---|
| ~25% (2:10–3:30) | Hộp mất, tin nhắn ẩn danh đến Bảng Tin, Hùng buộc tội Bơ, Tín "hết ngủ" | giữa Act 2 |
| ~50% (4:40) | Mai bắt gặp Tín cầm sổ mượn chìa: "Rốt cuộc cậu là ai?" (suýt lộ) | cuối Act 3 |
| ~75% (6:40–8:00) | Tín dẫn Mai tự đoán ra xe đẩy, tìm thấy hộp; Mai nghi tiếp: "đoán bừa mà đúng ba lần?" | Act 5 |
| cuối | Bài đăng của Con Cáo trên Bảng Tin: "bí mật của cậu, tôi biết rồi" | cliffhanger |

Câu quyết định của Cô Thủ Thư: "Người đặt bẫy luôn muốn có ai đó bị bắt gặp đang cầm món đồ. Đừng là người đầu tiên mở nó."

## Gợi ý dựng (đã có sẵn trong engine)
- Cảnh: phố thành phố (`CITY*`), trường (`SCH1/2`), lớp 8A (`CLS1/2`), thư viện cần dựng thêm (phòng sau + xe đẩy sách), phòng bảo vệ (bàn + sổ), hành lang có bảng thông báo.
- Hiệu ứng manga (`fx.js`): `focus`+`mark !` khi Tín nhận ra, `clue` khoanh chữ L và góc giấy xé, `burst` lúc hộp mất, `sweat`/`mark ?` ở cảnh Mai chất vấn, `dark` cho Con Cáo.
- Biểu cảm: Tín `deadpan` (ngủ gật) → `suspicious`/`smirk`; Bơ `awe`→`scared`→`cry`; Mai `suspicious`/`thinking`; Con Cáo `cunning`.
- Đạo cụ cần thêm: hộp quà + nơ, cuốn sổ có chữ viết/góc xé, chiếc đuôi cáo giấy gấp, xe đẩy sách + tấm vải, điện thoại trong tay Tín.

## Việc kế tiếp
1. Duyệt kịch bản (thoại, nhịp, tên nhân vật).
2. `shots.json`: gán cảnh cho ~150–200 nhịp (cần đạo cụ + cảnh thư viện/phòng bảo vệ/hành lang).
3. Đổi cast sang tông lạnh (áo đỏ ví dụ còn lại).
