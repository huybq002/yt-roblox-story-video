# Series bible: "Tín Mật Lớp 8A"

Trạng thái: bản ý tưởng đã chốt hướng (nhiều giọng, series nối tiếp kiểu anime, màu rực kiểu hoạt hình Nhật). Chưa có mã nào được sửa. Chi tiết engine cần kiểm tra khi bắt tay làm, vì bản này được viết từ SKILL.md và danh mục cảnh, chưa đọc `engine/*.js|html`.

## 1. Logline
Tín ngồi bàn cuối lớp 8A, điểm trung bình, hay ngủ gật, bị cả lớp coi là "nền của bức tranh". Ít ai biết cậu là **Cú Đêm**, người quản lý "Bảng Tin Cú Đêm" ẩn danh của trường. Mọi chuyện lạ trong trường đều chảy về tay cậu. Cậu phải giải từng vụ mà không để lộ thân phận, trong khi một kẻ tên **Con Cáo** đang âm thầm gài các vụ để dẫn tới một mục tiêu lớn hơn: **trường THCS Cầu Vồng sắp bị sáp nhập và phá bỏ**.

"Tài giỏi thông tin" nghĩa là đọc dữ kiện công khai và quan sát (thời khóa biểu, sổ mượn thư viện, vé căng-tin, vết phấn, giờ chuông, sơ đồ trường). Tín không hack, an toàn cho khán giả nhỏ tuổi và dễ dựng thành hình ảnh.

**Bối cảnh (đã chốt):** một **thành phố hiện đại**: phố lớn với tòa nhà kính, vạch qua đường, cây xanh, xe cộ; trường THCS Cầu Vồng nằm giữa khu phố đó. Môi trường dựng trong `engine/city.js`.

## 2. Dàn nhân vật và giọng
| Vai engine | Nhân vật | Nét chính | Màu chủ đạo |
|---|---|---|---|
| hero | **Tín**, 13 tuổi, người dẫn chuyện ngôi thứ nhất | Ngáp ngoài mặt, đầu luôn "quét". Gõ hai ngón lên bàn khi suy luận. Hoodie vàng. | vàng nắng `#FFD21F` |
| friend | **Bơ** | Bạn thân vui tính, tưởng Tín chỉ "may mắn". Vô tình đưa manh mối mỗi tập. | cam san hô `#FF7A59` |
| friend 2 | **Mai**, lớp trưởng | Tò mò, nghi Tín. Nguồn căng thẳng chính, về sau thành đồng đội. | hồng cánh sen `#FF4FA3` |
| rival | **Hùng "Sherlock"** | Học sinh giỏi, thích lấy tiếng, hay suy luận sai nhưng không xấu. | xanh cobalt `#2F6BFF` |
| elder | **Cô Thủ Thư** | Người duy nhất biết bí mật Tín. Ít nói, dặn một câu quyết định mỗi tập. | xanh bạc hà `#3DDBB0` |
| arc | **Con Cáo** | Kẻ gài vụ. Dấu hiệu: chiếc đuôi cáo bằng giấy gấp. Giọng bị đổi (hiệu ứng). | cam cháy `#FF8A1F` + tím `#8A4DFF` |

Mỗi nhân vật cần **một giọng riêng**. Chọn giọng cụ thể khi làm bước giọng đọc (xem mục 6).

## 3. Cấu trúc kiểu anime
- **Một mùa = 12 tập, chia 3 hồi**, mỗi tập **8–9 phút** (đã chốt, xem `docs/research-video-length.md`).
- **Mỗi tập** có hai lớp: một vụ độc lập (mở và đóng trong tập) và một tuyến nối tiếp (đẩy mạch truyện chung).
- **Khung tập:**
  1. Cold open (hook 5–10 s).
  2. Thẻ tiêu đề tập, phong cách tựa anime.
  3. Điều tra, có nhãn dữ kiện nổi.
  4. Nguy cơ lộ thân phận.
  5. Cao trào giải vụ.
  6. Cliffhanger: một tin nhắn, một chiếc đuôi cáo, một nhân vật xuất hiện.
  7. Thẻ "Tập sau" 3 s.
- **Tập đầu của mỗi hồi** có đoạn "Tập trước" ngắn. Mỗi tập có một câu kết vòng lặp theo giọng kể của Tín.

### Ngân sách một tập 8–9 phút (đã chốt)
- Kịch bản khoảng 120–130 dòng, khoảng 8.000 ký tự (skill hiện tại: 44–48 dòng cho 3 phút).
- Ba "đỉnh" quan tâm ở khoảng 25%, 50%, 75% thời lượng, mỗi đỉnh là một manh mối, một cú suýt lộ thân phận, hoặc một cú lật.
- Chia thành các mini-arc 30–60 giây; hook trong 15–30 giây đầu; cliffhanger ở cuối.
- Khoảng 150–200 cảnh mỗi tập (cắt 2,5–4 s một cảnh), nên danh mục cảnh cần nhiều biến thể để không lặp.
- Render ước tính 30–40 phút; giọng ước tính khoảng 8.000 credit ancavn nếu dùng cách hiện tại.
- Mỗi tập kèm một Short 25–40 giây làm mồi.

## 4. Mùa 1: 12 tập
### Hồi 1, "Bàn Cuối" (tập 1–4): dựng thế giới và bí mật
1. **Hộp Quà Mất Tích.** Hộp quà cả khối biến mất. Giới thiệu Cú Đêm và đuôi cáo đầu tiên.
2. **Điểm Danh Ma.** Tên một bạn được điểm danh khi bạn đó nghỉ. Mai bắt đầu nghi Tín.
3. **Chuông Reo Sai Giờ.** Chuông reo lệch 7 phút. Hùng đòi hợp tác, Tín từ chối.
4. **Thư Tình Giả.** Lá thư gây hiểu lầm giữa hai bạn thân. Bơ suýt vô tình lộ Tín. *Cliffhanger:* thông báo trường có thể bị sáp nhập, kèm đuôi cáo.

### Hồi 2, "Đuôi Cáo" (tập 5–8): thế giới mở rộng, rủi ro tăng
5. **Cuốn Sách Quá Hạn.** Sách mượn từ 1998. Lộ ra "Hội Cú Đêm" đầu tiên của Cô Thủ Thư.
6. **Đội Bóng Mất Giày.** Giày cả đội mất trước trận. Hùng giải sai, Tín kéo lại mà không nhận công.
7. **Bảng Tin Bị Chiếm.** Có kẻ giả Cú Đêm đăng tin bậy. Con Cáo tấn công thân phận Tín.
8. **Mai Biết Rồi.** Mai tìm ra bí mật. *Cliffhanger:* Mai không nói ra, mà đưa Tín một thứ bí ẩn.

### Hồi 3, "Giờ Chuông Thứ Mười Ba" (tập 9–12): cao trào
9. **Đồng Đội.** Tín, Mai, Bơ, Hùng lập đội. Lần đầu cả nhóm cùng điều tra.
10. **Phòng Hiệu Phó.** Manh mối chỉ tới người trong ban giám hiệu.
11. **Đêm Hội Trường.** Điều tra ban đêm trong trường. Bơ bị bắt giữ. Tín buộc phải lộ thân phận.
12. **Đuôi Cáo Lộ Diện.** Con Cáo là **Thầy Hiệu Phó Khôi**, người từng là đồng đội của Cô Thủ Thư năm 1998, đang âm thầm gài các vụ để chứng minh trường "mất kiểm soát", mong được sáp nhập. Trường được giữ, nhưng chiếc đuôi cáo cuối cùng báo hiệu mùa 2.

Tập 1 làm tập thử, vì đạo cụ và manh mối đơn giản nhất.

## 5. Định hướng hình ảnh: màu rực kiểu hoạt hình Nhật
Quy tắc chung: không có cảnh tối u ám. Ban đêm vẫn rực: xanh navy sáng, tím neon, hồng.

**Bảng màu nền**
| Vai trò | Màu | Hex |
|---|---|---|
| Trời | xanh trời đậm, mây trắng khối | `#4DB8FF` |
| Nắng | vàng nắng | `#FFE45C` |
| Cỏ | xanh lá tươi | `#43D95A` |
| Tường lớp | kem ấm | `#FFF2D6` |
| Đêm | tím xanh sáng | `#5B4DFF` |
| Điểm nhấn UI | xanh ngọc điện | `#18F0E0` |
| Cảnh báo | hồng đỏ | `#FF2F6B` |

**Cập nhật (sau khi xem ảnh tham chiếu của bạn):** hướng màu chốt là kiểu ảnh quảng bá Roblox chính thức, không pastel và không ấm: ánh sáng trắng trung tính, trời xanh dương đậm (`#1F7FEA` lên `#9EDCFF` ở chân trời), mây trắng khối, biển xanh ngọc, cỏ xanh lá thuần, điểm nhấn cam/vàng/đỏ cơ bản, bóng đổ sáng và hơi lạnh. Đã cài thành `pal=clear` trong `engine/look.js`. Bảng màu nền ở dưới là bản đề xuất ban đầu, dùng làm tham khảo cho màu nhân vật và đạo cụ.

**Ngôn ngữ hình ảnh anime (cần thêm vào engine)**
- Toon shading hai–ba bậc và viền đen mỏng quanh nhân vật, thay cho PBR bán thực hiện tại.
- Bầu trời với mây tích khối lớn, tia sáng xuyên qua cửa sổ lớp, cánh hoa rơi sân trường.
- Hiệu ứng manga: đường tốc độ, mồ hôi/giọt "..." trên đầu, hiệu ứng vòng tròn khi sốc, khung "impact frame" trắng đen 2 khung hình.
- Vòng quét xanh ngọc quanh vật khi Tín suy luận, nhãn dữ kiện nổi, bảng ghim bằng chứng.
- Nền hơi mờ đi khi Tín "vào chế độ Cú Đêm", chỉ vật chủ chốt giữ màu.
- Màu theo hồi: hồi 1 vàng-xanh trời, hồi 2 cam-tím, hồi 3 hồng-xanh navy sáng.

## 6. Hệ quả cho skill: nhiều giọng, nhiều người nói
Skill hiện chỉ có một giọng (Kai trên ancavn, ElevenLabs v3) và một dòng thoại mỗi nhịp. Các thay đổi cần làm:

1. **Định dạng `script.txt`**: mỗi dòng gắn người nói, ví dụ `TÍN: [nervous] ...`, `MAI: ...`, `NARR: ...` (lời dẫn của Tín).
2. **Giọng riêng cho từng nhân vật**: sinh audio theo từng người nói rồi ghép theo thứ tự. Cần chọn 6 giọng (Tín, Bơ, Mai, Hùng, Cô Thủ Thư, Con Cáo), và `cast.json` lưu `voiceId`.
3. **`align.py` và `timeline.py`** biết người nói của từng dòng, để cảnh bám đúng người đang nói.
4. **Phụ đề** đổi màu hoặc nhãn tên theo người nói.
5. **Khẩu hình**: miệng nhân vật mở theo âm lượng giọng của chính họ.
6. **Cảnh hội thoại**: cảnh hai người đối thoại (qua vai, cận mặt xen kẽ) trong danh mục cảnh.
7. **Mix**: bus thoại riêng cho mỗi người, nhạc tự hạ dưới lời như hiện tại.

Nguồn giọng chưa chốt. Cách đang dùng (ancavn.com qua trình duyệt đã đăng nhập) phải lặp cho từng giọng. Cách khác là một dịch vụ giọng có hỗ trợ hội thoại nhiều người trong một file. Cần thử và chọn khi làm bước này.

## 7. Lộ trình làm skill
| Giai đoạn | Việc | Kết quả kiểm chứng |
|---|---|---|
| 0 | Chốt bible, chọn giọng thử | tài liệu này |
| 1 | Giao diện màu và toon shading, thử trên cảnh sẵn có | **Xong bản đầu** (`look=anime`, xem `demos/look-anime-vs-classic.jpg`); còn chỉnh tông theo môi trường học đường |
| 2 | Môi trường: lớp học, hành lang, sân trường | vài cảnh dựng thử |
| 3 | Đạo cụ, biểu cảm mới, dáng ngồi | cảnh lớp học có người ngồi |
| 4 | Hệ nhiều giọng (mục 6) | một đoạn hội thoại 30 s |
| 5 | Lớp đồ họa manh mối và hiệu ứng manga | cảnh điều tra mẫu |
| 6 | Tập 1 hoàn chỉnh + Short + publish kit | video 8–9 phút |

## 8. Rủi ro đã biết
- `setup.sh` viết cho macOS (mlx-whisper, Chrome ở `/Applications`). Trên Linux phải đổi bước căn thời gian giọng và đường dẫn Chrome.
- Toon shading cần xem lại các bước hậu kỳ hiện có (AgX, bloom, AO, grade) vì chúng làm màu nhạt và mềm.
- Series nối tiếp đòi hỏi nhân vật và địa điểm nhất quán giữa các tập, nên cần một bảng nhận diện nhân vật cố định.
- Nội dung nhắm khán giả nhỏ tuổi: giữ trong sáng, không đưa kỹ thuật hack thật, không bắt nạt.
