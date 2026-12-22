# Tập 1 (kịch bản v2): Hộp Quà Mất Tích — hồ sơ vụ án

Kịch bản: `projects/tin-mat-8a/ep01/script.txt` (đã duyệt, v1 giữ ở `script_v1.txt`). Giọng đã tạo: 120 dòng, 8 phút 16 giây (cộng đuôi ≈ 8:21). Phân cảnh: 187 cảnh (`storyboard.py`). Phòng dụng cụ thể dục tạm dùng cảnh hành lang.

## Vì sao v2 khó đoán hơn
v1 chỉ có một đường thẳng: đọc sổ, thấy chữ ký giả, ra thủ phạm. v2 có **hai tầng thủ phạm**, một **manh mối bị đặt sẵn để đánh lạc hướng**, và mọi dữ kiện giải được đều **đã xuất hiện công khai** từ Act 1.

## Sự thật
- 7:50 Mai khóa hộp (bộ bút, khung ảnh, thiệp 32 chữ ký, **640.000đ tiền quỹ**) vào tủ cuối lớp. Chìa duy nhất nằm trong túi Mai.
- 9:35 Hùng khóa cửa lớp, thử tay nắm ba lần, rồi đi hướng ngược với sân thể dục. Cậu ta quay lại, dùng tua vít 3 li **tháo ốc bản lề** của cánh tủ (không đụng ổ khóa), lấy hộp, lắp lại, giấu sau đống thảm phòng dụng cụ. Động cơ: muốn tự "tìm ra" hộp để Mai nhìn mình, hơn Tín.
- 9:38 Một người lạ mượn xe đẩy sách, ghi "lớp 7C" (tuần này là 7A). 9:40 sổ chìa ghi "Cô Lan" (chữ L không có móc, góc giấy bị xé). Cả hai là **người thứ hai, Con Cáo**, đang theo dõi Hùng.
- Con Cáo lấy hộp khỏi tay Hùng, chở bằng xe đẩy phủ vải, để lại đuôi cáo giấy, rồi thêm chữ ký thứ 33 (hình đuôi cáo) vào thiệp. Trả xe 10:05.
- Mục đích: không lấy gì. Ép Cú Đêm lộ khả năng, và **gài người mở hộp đầu tiên bị bắt gặp** (Hùng đã cầm hộp một lần, tiền nằm trong đó).

## Chuỗi suy luận (người xem có thể tự giải)
| # | Dữ kiện (đã nhìn thấy) | Suy ra |
|---|---|---|
| 1 | Bơ ăn bánh cạnh tủ lúc 7:55 (Act 1) + hàng kiến trên vụn bánh | Vụn bánh có từ sáng: không chứng minh Bơ lấy hộp |
| 2 | Ốc bản lề sáng bóng hơn (Act 2) | Tủ mở từ bản lề, không cần chìa |
| 3 | Sổ chìa ghi "Cô Lan 9:40" + cô đang họp + chữ L trơn | Chữ ký giả. **Nhưng vì tủ không mở bằng chìa, sổ giả chỉ để chỉ hướng** |
| 4 | Hùng có tua vít, khóa cửa rồi đi sai hướng, vào sân muộn | Hùng lấy hộp (đảo chiều 1) |
| 5 | Phòng dụng cụ trống, chỉ còn mảnh giấy tam giác | Có người thứ hai theo dõi Hùng |
| 6 | Sổ xe đẩy (7C sai tuần), vải phủ, đuôi cáo khớp mảnh giấy | Người thứ hai chở hộp, cùng người giả sổ |
| 7 | Cô Thủ Thư: "người đặt bẫy muốn ai đó bị bắt gặp cầm hộp" | Mở hộp trước camera, không để Hùng hay Tín mở |
| 8 | Thiệp 33 chữ ký, một cái là đuôi cáo | Lời nhắn, không phải trộm cắp |

## Nhịp kịch tính
| Mốc | Đỉnh |
|---|---|
| 0:00 | Mở bằng cảnh Bơ bị cả lớp buộc tội, đồng hồ 1 tiếng rưỡi |
| ~2:30 | Hộp mất; Hùng buộc Bơ; dọa báo thầy Khôi gọi phụ huynh; **Bơ nhờ Cú Đêm không biết đó là Tín** |
| ~4:30 | Mai bắt gặp Tín cầm sổ: "Rốt cuộc cậu là ai?" |
| ~6:00 | **Đảo chiều: Hùng là kẻ lấy hộp** (khóc, thú nhận) |
| ~6:40 | **Đảo chiều 2:** phòng dụng cụ trống, có người thứ hai |
| ~8:00 | Mở hộp trước camera: chữ ký thứ 33 hình đuôi cáo |
| cuối | Con Cáo đăng: "người thứ 33 cậu sẽ gặp tuần sau" |

## Thay đổi cần làm nếu duyệt
- Thêm nhân vật có thoại: **Bác Tư** (bảo vệ) vào `voices.json`; bỏ nhân vật "Bơ ẩn danh" (dùng giọng Bơ).
- Đạo cụ mới: cây tua vít, cánh tủ có ốc bản lề, hàng kiến trên sàn, phòng dụng cụ thể dục (đống thảm), camera thư viện, thiệp 33 chữ ký.
- Độ dài ước tính ~9 phút (120 dòng thoại, ~13.800 byte): có thể cắt vài câu nếu muốn đúng 8–8:30.
- Chạy lại: `voice_vieneu.py` → `timeline.py` → `lipsync.py` → phân cảnh (`storyboard.py`, ~200 cảnh).
