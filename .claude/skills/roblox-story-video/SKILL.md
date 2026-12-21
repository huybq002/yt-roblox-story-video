---
name: roblox-story-video
description: Làm video kể chuyện ngắn kiểu "Roblox cinematic storytime" (nhân vật khối R6 trong thế giới 3D bán-thực, cậu bé kể ngôi thứ nhất, phụ đề từng chữ, khung dọc 1080×1440, ~3 phút) hoàn toàn bằng Claude. Gồm giọng ElevenLabs qua ancavn.com, nhạc/SFX Pixabay và Three.js render headless. Dùng khi người dùng muốn tạo tập mới, làm tiếp, sửa cảnh hoặc dựng lại video theo phong cách "Ngày Triều Kiệt" / "The Ocean Pulls Back".
---

# Roblox story video

Mọi khâu đã đóng gói thành script. Claude chỉ viết **4 file văn bản**: `script.txt`, `cast.json`, `shots.json`, `cues.json`. Sau đó gọi script theo thứ tự. Mẫu hoàn chỉnh nằm ở `examples/ngay_trieu_kiet/` (2:59, 51 cảnh): bản dựng đạt chất lượng chuẩn, hãy bắt đầu bằng cách copy nó.

## Luật tiết kiệm token (bắt buộc)
- Không đọc `engine/*.html|js`. Chọn cảnh trong `references/shots.md`. Chỉ khi truyện cần một cảnh không có trong danh mục mới đọc mục "Khi thật sự cần cảnh mới".
- Không chụp màn hình ancavn nhiều lần: điều khiển bằng `javascript_tool` theo đúng các đoạn mã bên dưới.
- Duyệt hình chỉ qua 4–5 contact sheet nhỏ (`out/sheets/`). Không mở từng ảnh, không xem frame video.
- Lệnh dài (render, stills) chạy `run_in_background`, chờ thông báo, không poll.
- Sửa thì chỉ render lại cảnh hỏng: xoá `out/shots/<KEY>.mp4` rồi chạy lại `render.sh`.

## Quy trình
`S=~/.claude/skills/roblox-story-video`, `P=<thư mục dự án>`. Lệnh Python chạy bằng `~/.cache/roblox-story-video/venv/bin/python`. Script `.sh` là bash: gọi trực tiếp, không `source` từ zsh.

0. **Cài một lần:** `bash $S/scripts/setup.sh` (npm, venv whisper+ffmpeg, tải thư viện SFX). Cần Google Chrome và khoảng 1 GB trống.
1. **Dự án:** `cp -r $S/examples/ngay_trieu_kiet $P`, rồi viết lại `script.txt` và `cast.json` (giữ `cues.json` làm khung).
2. **Kịch bản** (`script.txt`): mỗi dòng là một nhịp, thường 1–3 câu.
   - **Độ dài:** 44–48 dòng, khoảng 3.000 ký tự / 670 âm tiết, cho ra giọng khoảng 2:48.
   - **Giọng kể:** ngôi thứ nhất, một cậu bé tên riêng, câu ngắn có nhịp.
   - **Cấu trúc:** hook về thế giới (0–5 s) → luật/bí mật → khởi đầu → bước ngoặt giữa phim (~1:00) → vấn đề → giải pháp đòi hỏi lòng can đảm → cao trào có tiếng ẦM → đếm/đoàn tụ → câu kết vòng lặp.
   - **Viết số bằng chữ** ("tám mươi mét").
   - **Tag ElevenLabs v3** đặt đầu câu: `[storytelling] [excited] [nervous] [whispers] [shouting] [sighs] [gasps] [chuckles] [determined]`.
   - **Truyện phải nguyên bản**, không dịch hay chép lời video khác. Dùng thế giới có sẵn: thị trấn trên vách 80 m, thang dọc vách có đèn, đáy biển cạn, vỏ ốc hát, sóng thần, hải đăng, hộp công tắc, phòng ngủ.
   - **Nhân vật** `cast.json`: `hero` / `friend` / `elder`. Trường: `skin, shirt | stripes:[a,b], pants, hair, hairStyle (mop|cap|bun|beret|none), capColor, shoe, coat, bag`. Hero mặc định áo mưa đỏ.
3. **Giọng** (ancavn.com, Chrome của người dùng, đã đăng nhập): xem mục dưới. Lưu thành `$P/voice.mp3`.
4. `python $S/scripts/align.py $P`: in một dòng cho mỗi câu thoại (`L<i> start-end`). Chỉ cần đọc bảng này.
5. **Phân cảnh** (`shots.json`):
   - **Cảnh:** mỗi cảnh là `[ID, dòng, chữ_thứ?, {"tod":"dusk","sub":3}?]`. Cảnh bắt đầu đúng chữ đó (trừ 0,12 s). Cảnh đầu không cần mốc.
   - **Nhịp cắt:** khoảng 2,5–4 s một cảnh, cắt ngay chữ khoá, khoảng 50 cảnh cho 3 phút.
   - **`voice`:** `pitch` 2 (nâng 2 nửa cung cho giọng trẻ), `lead` 1, `tail` 7 (cho cảnh kết R1), `pauses` `[[dòng, giây]]` thêm lặng sau dòng đó, cho các nhịp "vừa đúng lúc…", "ẦM!", "Và họ chạy!".
6. `python $S/scripts/timeline.py $P`: in bảng cảnh và đánh dấu cảnh ngắn/dài hơn mẫu. Script tạo `film_timeline.json`, `film_words.json` (phụ đề) và `voice_final.wav`.
7. `bash $S/scripts/stills.sh $P` (nền): đọc `out/sheets/sheet_*.jpg`. Nếu có lỗi, đổi ID, mốc hoặc `tod` trong `shots.json`, rồi chạy lại 6–7 chỉ với các key đã đổi.
8. **Âm thanh** (`cues.json`, xem `references/sfx_library.tsv`):
   - **Mốc thời gian:** `"ID+giây"`, `"#KEY"`, `"L12+0.3"`, `"END-4"`.
   - **Nhạc:** 3 đoạn (êm → căng từ bước ngoặt → cắt phụt ở ẦM → lặng → nhạc kết êm). Nhạc tự hạ dưới lời.
   - **SFX:** vút ở mỗi cú lia nhanh, tim đập khi sợ, tiếng thao tác (cần gạt, leo thang), rền khi sóng tới, ẦM = `boom` + `rock_splash` + `splash` ở 0 dB.
   - Chạy `python $S/scripts/mix.py $P`.
9. `bash $S/scripts/render.sh $P [tên]` (nền, khoảng 10–15 phút cho 3 phút phim): ra `$P/<tên>.mp4`. Gửi bằng SendUserFile.

## Đa giọng với VieNeu-TTS (series "Tín Mật 8A")
Chạy **cục bộ, offline**, không cần Chrome/ancavn, mỗi dòng thoại một lần gọi nên biết chính xác thời lượng (không cần Whisper).
- **Cài:** `pip install vieneu "tokenizers<0.23"` (tokenizers 1.0 làm hỏng VieNeu 3.8.8). `setup.sh` đã có. Lần đầu tải model từ HuggingFace (cần cho phép host `huggingface.co`).
- **Kịch bản:** mỗi dòng `Người nói: [biểu_cảm] lời thoại`, ví dụ `Tín: [smirk] Mình biết ai lấy rồi. [cười]`. Biểu cảm là tên trong `setFace` (smirk, suspicious…), ghi vào `film_speakers.json`. Cue cảm xúc của VieNeu: `[cười] [thở dài] [hắng giọng]` (thử nghiệm). Tag ElevenLabs cũ được đổi hoặc bỏ. Dòng không có người nói = `Dẫn`.
- **Giọng:** `voices.json` (mẫu ở `examples/tin_mat_8a/`): mỗi nhân vật có `voice` (tên giọng có sẵn, xem `python scripts/voice_vieneu.py <P> --list`), `pitch` (nửa cung), `gain`, `color` (màu phụ đề của người đó), hoặc nhân bản giọng bằng `ref` + `ref_text` (clip 3–5 s).
- **Chạy:** `python $S/scripts/voice_vieneu.py $P` → `voice_final.wav` (−16 LUFS), `words.json` (có `spk`), `film_speakers.json`; sau đó `timeline.py` tự nhận chế độ prebuilt (lead, pause, khoảng nghỉ đã nằm trong audio; `shots.json` voice vẫn dùng `tail`, `pauses`, `gap`, `lead`). Dòng đã tạo được cache nên sửa vài dòng chỉ tạo lại vài dòng.
- **Trong cảnh:** phụ đề đổi màu theo người nói. `speak({'Tín': kid, 'Mai': su}, t)` đặt biểu cảm theo dòng đang nói và gật đầu nhẹ; `speakerAt(t)` trả `{spk, expr, s, e}`.
- **Chỉ dùng giọng miền Bắc** (đã chốt cho series): Hải Đăng, Adam bựa, Thiện Minh, Quốc Tuấn, Minh Đức, Phạm Tuyên, Xuân Vĩnh, Thanh Bình (nam); Trúc Ly, Mai Anh, Ngọc Huyền, Ngọc Linh, Đoan Trang, Quỳnh Anh (nữ). Bỏ giọng Nam/Trung (Thái Sơn, Đức Trí, Quang Sơn, Ngọc Trân, Thục Đoan, Mỹ Duyên, Kim Thanh, Adam, Minh Triết, Thùy Dung).
- **Giới hạn:** thời gian từng chữ chia theo số ký tự trong mỗi dòng (không phải nhận dạng), lệch tối đa vài chục ms với câu ngắn.

## Giọng đọc trên ancavn.com (kiểu một giọng, video cũ)
- **Thông số đã chốt** (khớp video mẫu: cậu bé ~200 Hz, nói nhanh, biểu cảm mạnh):
  - **Nhà cung cấp và giọng:** ElevenLabs → giọng **"Kai – Playful & Expressive"** (nam trẻ, giọng Bắc).
  - **Model và ngôn ngữ:** Eleven v3, Vietnamese.
  - **Hiệu ứng voice:** **Thủ công** (tag trong văn bản).
  - **Nâng cao:** Tốc độ **1.15**, Độ ổn định **Sáng tạo**. Thư viện "Chuẩn hoá tiếng Việt". SRT tắt.
- **Thao tác:**
  1. Mở `https://ancavn.com/app`.
  2. Cài đặt được nhớ giữa các lần. Kiểm tra nhanh bằng `get_page_text` rằng thấy "Kai", "Eleven v3", "Tốc độ: 1.15", "Sáng tạo".
  3. Đặt văn bản và tên task bằng JS:
     ```js
     const set=(el,v)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};
     set(document.querySelector('textarea'), `<NỘI DUNG script.txt>`);
     ```
     Ô tên task là `input` cạnh biểu tượng nhãn.
  4. Bấm nút **Tạo** (`find` "Tạo"). Mất khoảng 1 phút cho 3.000 ký tự, tốn khoảng 1 credit/ký tự.
  5. Ở tab Lịch sử, bấm phát bản mới, rồi `read_network_requests` với `urlPattern:"/audio/"` để lấy `https://api.ancavn.com/audio/<id>.mp3`.
  6. Tải về: `curl -o $P/voice.mp3 <url>`. File trên ancavn tự xoá sau 48 giờ.
- **Không** nhập mật khẩu. Nếu chưa đăng nhập, nhờ người dùng tự đăng nhập.

## Chuẩn chất lượng (đã có sẵn trong engine, đừng đổi)
- **Khung hình:** 1920×1080 (16:9; Shorts vẫn dọc 1080×1920, truyền w= h=), 30 fps. Cảnh nhanh render nhiều khung phụ (`sub` 2–4) rồi trộn thành nhoè chuyển động.
- **Màu và ánh sáng:** AgX tonemap, bloom, AO, grade (saturation/contrast 1.06, vignette).
- **Phụ đề:** từng chữ, Be Vietnam Pro 800, chữ trắng viền đen 12 px, tâm chữ ở 69% chiều cao.
- **Âm thanh:** lời −16 LUFS, cả bài khoảng −15 LUFS, có limiter. Tiếng ẦM to hơn lời rõ rệt.
- **Giới hạn đã biết:** sóng là shader (không mô phỏng chất lỏng); ngồi/nằm là xoay cả khối người.

## Look anime (series "Tín Mật Lớp 8A")
- Bật bằng `LOOK=anime` (biến môi trường, đọc bởi `render.mjs`) hoặc `look=anime` trên dòng lệnh render. Mặc định vẫn là `classic`, các video cũ không đổi: `LOOK=anime bash $S/scripts/stills.sh $P`, `LOOK=anime bash $S/scripts/render.sh $P`.
- **Cách hoạt động:** `engine/three_shim.js` thay `MeshStandardMaterial/MeshPhysicalMaterial` bằng vật liệu toon (nấc sáng cứng) khi `look=anime`, nên mọi cảnh có sẵn tự đổi. `engine/look.js` giữ các thông số: tone mapping Neutral (giữ độ rực), grade saturation khoảng 1.1 + gamma khoảng 0.9 (theo bảng màu), bầu trời/sương theo giờ (`tod`) rực hơn, ánh sáng bù Hemisphere cho vùng bóng, viền nhân vật bằng inverted hull (5 px trên màn hình, có trần theo đơn vị thế giới).
- **Bảng màu:** `pal=clear` (mặc định, theo ảnh quảng bá Roblox: ánh sáng trắng trung tính, trời xanh dương đậm, mây trắng khối, màu cơ bản sạch, bóng sáng), `pal=soft` (pastel) hoặc `pal=cream` (kem ấm), hoặc env `PAL=`. Ảnh: `demos/look-clear.jpg`, `demos/look-palettes.jpg`.
- **Chỉnh nhanh:** mọi số nằm trong `look.js` (`PALETTES`, `LOOK`). Đổi một số rồi dựng lại stills để xem. Màu áo/da nhân vật không nằm ở đây mà ở `cast.json` của từng dự án.
- **Môi trường mới `city`:** thành phố hiện đại (`engine/city.js`, cảnh `CITY1..3` trong `references/shots.md`). Đây là bối cảnh của series học đường; các môi trường vách đá/biển cũ chỉ giữ cho video cũ.
- **Giới hạn đã biết:** môi trường cũ (vách đá, biển) còn tông đất. Vật thể không phải nhân vật chưa có viền. Hiệu ứng manga (đường tốc độ, impact frame) và lớp đồ họa manh mối chưa làm.
- **Chạy trên Linux (cloud):** đặt `CHROME` trỏ tới Chrome/Chromium; `render.mjs` tự dùng `--no-sandbox` và GL phần mềm (SwiftShader), chậm hơn Mac khoảng vài lần (ảnh tĩnh khoảng 13 giây).

## Deliverables: long video + Short teaser + publish kit (mandatory)

Every video produced with this skill ships as FOUR things, never just the long video:

1. `<topic>-long.mp4` - the full video.
2. `<topic>-short.mp4` - a 9:16, 20-40 s teaser whose only job is to make people want the long video.
3. `<topic>-publish.txt` - plain-text publish kit for YouTube (format below).
4. `<topic>-sources.md` - the source sheet (format below). Factual videos: mandatory. Pure fiction (lore, Roblox stories): one line saying the story is original fiction, plus credits for any real-world inspirations.

Build all three in the same run, from the same research dossier / script, so facts and credits stay consistent. Do the Short AFTER the long video is approved (it reuses its voice, look and assets), then the kit.

### Explainer craft rules (adopted from studying Kurzgesagt, Vox and Fern; see docs/research-vox-kurzgesagt-fern.md)
1. Claim table first. Before writing the script, list every factual claim (date, number, name, causal statement) with its source and a status: VERIFIED (read in the source text), SECONDARY (only in a summary or encyclopedia), DISPUTED, or LEGEND. Recompute every derived number (days between dates, ratios, percentages) instead of copying it.
2. Beat table before building: one row per script line or group: line -> what the viewer sees -> source of the visual. No beat without a visual that explains it.
3. Voice first, then time every graphic to the aligned words (already our method).
4. Default visual vocabulary for factual videos: map or diagram overlays, archival images with credits, primary-source quotes on screen, one data graphic per key number. No expert footage unless the user supplies it with rights.
5. One visual identity per series (palette, type, motion rules), written down in the skill; change world/structure per episode so the channel does not look templated.
6. Handmade feel is allowed: stepped (about 12 fps) motion for ink, stamps and cut-outs; smooth motion only for camera moves.
7. Reconstructions of real events are labelled "reconstruction" on screen; sensitive subjects (deaths, atrocities, living people) get a sources and dignity pass, no graphic imagery.
8. Corrections: keep a short changelog in the sources file and pin a correction comment if an error is found after publishing.

### Source sheet file (`<topic>-sources.md`)
```
# Sources - <title>
Status date: <date>. Method: <how claims were checked, and what was NOT checked>.
## Claim table
| # | Claim as spoken | Source (URL or document) | Status | How checked |
## Not verified / caveats
## Image, music and voice credits
## Changelog / corrections
```
Rules: a claim marked VERIFIED must have been read in the cited text, not recalled from memory; put the honest limits (for example "primary text not read") in the caveats; the description's SOURCES section links to this sheet's main sources.

### Short teaser rules
- Length 20-40 s (target 25-32 s), 1080x1920, 30 fps, same voice and visual identity as the long video so it reads as the same series. If the long video is already 9:16 short-form, make the teaser a different 20-40 s cut with its own hook instead of a trimmed copy.
- Structure: (1) hook in the first 2 s: a claim people believe or a number that surprises; (2) one correction / twist ("that's only half true"); (3) two or three hard facts shown as big on-screen graphics (counter, stamp, comparison bar, photo); (4) an OPEN LOOP: pose the real question and stop before answering it; (5) end card: full-video title + "Link below" + arrow.
- Never give the answer. The teaser must raise a question that only the long video answers.
- Facts in the Short must come from the same dossier as the long video (no new claims), and every number on screen must be spoken or labelled.
- Keep captions and key graphics inside the Shorts safe zone: nothing important in the top ~150 px, the bottom ~350 px or the right ~120 px (platform UI covers them). Word-by-word captions, large (about 60-70 px at 1080 wide).
- Own audio: voice + original music bed ducked under the voice + a few short hit/thump effects on stamps. Loudness about -15 to -16 LUFS.
- Review before delivery like the long video: render 12-16 stills across the timeline, check overlaps and the safe zone, run the flicker check, measure loudness, and say honestly what was and was not checked (you cannot hear audio).

### Publish kit file (`<topic>-publish.txt`)
One UTF-8 text file, written in the audience's language, with these sections in this order:

```
=== LONG VIDEO ===
TITLE (primary): <=70 chars, curiosity + keyword
TITLE (alternatives): 2-3 more
DESCRIPTION:
<2-3 line hook that repeats the open question>
<what the viewer will learn, 2-3 lines>
CHAPTERS (first at 0:00, at least 3, taken from the real beat timings):
0:00 ...
SOURCES & RESEARCH: <short honest note + list of main sources>
IMAGE / MUSIC / VOICE CREDITS: <licences; mention synthetic voice if used>
<call to action question for comments>
TAGS: comma-separated, <=500 characters total, most specific first
HASHTAGS: 3-5 (the first three show above the title)

=== SHORT ===
TITLE: <=60 chars, ends with a question or a cliff-hanger
DESCRIPTION: 1-2 lines + link to the long video + #Shorts
TAGS / HASHTAGS:
LINK TO LONG VIDEO: <paste the URL after upload; also set it as "Related video" in YouTube Studio>

=== PINNED COMMENT (long video) ===
<a question that invites a specific answer, plus the source list link or the next-topic poll>

=== PINNED COMMENT (Short) ===
<one line + the long-video link>

=== CHECKLIST BEFORE PUBLISHING ===
- [ ] chapter times checked against the final video
- [ ] source sheet attached and every VERIFIED claim really checked
- [ ] image licences/artists verified on the source pages
- [ ] statistics re-checked against primary sources
- [ ] synthetic-voice / altered-content disclosure set in YouTube Studio if it applies
- [ ] Short's "Related video" points to the long video
```

Rules for the kit: never invent facts, numbers or quotes that are not in the dossier; do not put personal data of the user in it; chapter times must come from the real alignment data, not guesses; keep titles honest (no promise the video does not keep).

## Lip-sync (nhép miệng)
`python3 scripts/lipsync.py <project>` (run after voice_vieneu.py) writes `film_mouth.json`: one mouth-shape string per line (0 closed, 1 small, 2 half, 3 wide, 4 round), 30 fps.
It uses Rhubarb Lip Sync (`-r phonetic`, language independent) when the `rhubarb` binary is on PATH or in `$RHUBARB`; otherwise a built-in loudness/spectrum analyser.
film.html loads it and the speaking avatar's mouth is redrawn per frame (`faceTexture(expr, mouth)`).
Subtitles sit at the bottom (`#cap`, top:90%). Students wear the uniform (`uniform:true`: white shirt, navy trousers, optional red neckerchief `scarf:true`).
