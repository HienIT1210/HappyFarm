# Happy Farm – Kế hoạch nâng cấp đồ họa

> Phạm vi: nhân vật, hành động (animation), công trình, con vật/thú cưng, kèm danh sách nguồn mở để tích hợp.
> Lưu ý: giấy phép bên dưới là thông tin tôi biết tại thời điểm viết. **Luôn mở trang gốc kiểm tra lại giấy phép từng pack trước khi dùng.**

---

## 1. Hiện trạng (từ ảnh chụp màn hình)

- Phong cách: top-down, nét mềm, màu pastel ấm, bo tròn (UI kiểu giấy/gỗ), không phải pixel art.
- Điểm mạnh: UI đồng nhất, bảng màu dễ chịu, có ngày/đêm, mùa, thời tiết, minimap.
- Điểm yếu cần nâng:
  - Nhân vật/NPC nhỏ, ít khung hình, chưa có hướng nhìn + hành động rõ (tưới, gieo, thu hoạch).
  - Công trình (nhà kính, ổ trứng, bàn chế tạo, vườn táo) còn phẳng, thiếu bóng đổ và chiều sâu.
  - Cây trồng/thú cưng thiếu animation sinh động (lớn lên, vui, đói, ngủ).
  - Chưa có hiệu ứng (particle) cho hành động: nước, bụi, lấp lánh, tiền bay.

## 2. Quyết định đầu tiên: chọn hướng phong cách

| | Hướng A – Giữ nét mềm/vector | Hướng B – Chuyển pixel art |
|---|---|---|
| Hợp với UI hiện tại | Rất hợp | Phải đổi UI cho ăn nhập |
| Nguồn tài nguyên mở | Ít hơn, phải tự vẽ/chỉnh | Rất nhiều (CC0, LPC...) |
| Chi phí nhân lực | Cao (cần họa sĩ/AI hỗ trợ) | Thấp – trung bình |
| Animation | Skeletal (Rive/Spine-like) hoặc spritesheet | Spritesheet |
| Rủi ro | Thiếu asset đồng bộ | Mất bản sắc hiện tại |

**Đề xuất:** Hướng B-lite (pixel/chibi độ phân giải vừa 32–48px, bảng màu pastel) cho nhân vật, con vật, công trình; **giữ nguyên UI giấy/gỗ hiện tại**. Cách này nhanh nhất mà vẫn dễ chịu. Nếu muốn giữ 100% nét mềm, chọn Hướng A và dùng mục 4.3.

Việc cần làm ngay: **khóa 1 bộ quy chuẩn** (kích thước ô, bảng màu, hướng sáng, độ dày viền) trước khi gom asset, vì trộn nhiều pack sai chuẩn là nguyên nhân số 1 làm game trông "chắp vá".

## 3. Quy chuẩn đồ họa (style guide)

- Ô lưới (tile): 32×32 (hoặc 48×48 nếu muốn chi tiết hơn). Chọn một và giữ nguyên.
- Nhân vật: 32×48 hoặc 48×64, 4 hướng (xuống/lên/trái/phải; phải = lật trái nếu đối xứng).
- Con vật nhỏ: 32×32; vật nuôi lớn: 48×48 hoặc 64×64.
- Công trình: bội số của ô (ví dụ 3×3 ô = 96×96).
- Bảng màu: 32–48 màu pastel dùng chung (tạo bằng Lospec, rồi remap các pack về bảng này).
- Ánh sáng: nguồn sáng cố định phía trên-trái, bóng đổ mềm chéo xuống phải.
- Viền: một kiểu duy nhất (viền tối cùng tông màu, hoặc không viền).
- Đặt tên file: `loai_ten_hanh-dong_huong_frame.png` (ví dụ `char_farmer_water_down_01.png`).
- Định dạng xuất: atlas PNG/WebP + JSON (free-tex-packer hoặc Aseprite export).

## 4. Kế hoạch theo hạng mục

### 4.1 Nhân vật & NPC
- Dùng cơ chế **paper-doll (xếp lớp)**: thân – quần áo – tóc – mũ – công cụ cầm tay. Cho phép tùy biến và tiết kiệm asset.
- Bộ animation tối thiểu: idle, walk, run, tưới nước, gieo hạt, thu hoạch, cuốc đất, bế/cho thú ăn, ngủ, nhận thưởng.
- NPC (Cô Iris, Bác Barnaby, Willow...): dùng cùng bộ khung, đổi lớp tóc/áo; thêm animation idle riêng (vẫy tay, đọc sách).
- Mốc: 1 nhân vật chính + 3 NPC đủ animation trong sprint đầu.

### 4.2 Hành động & hiệu ứng
- Sprite hành động phải khớp công cụ đang chọn trên thanh hotbar (bình tưới, hạt giống, liềm...).
- Hiệu ứng hạt (particle): giọt nước, bụi đất, lá bay khi thu hoạch, lấp lánh khi cây chín, "+gold" bay lên, bướm/đom đóm ban đêm, mưa/tuyết/sương theo thời tiết.
- Phản hồi: rung nhẹ cây khi chạm, squash & stretch cho nhảy/thu hoạch, bóng đổ thay đổi theo giờ.

### 4.3 Công trình
- Danh sách: nhà kính, chuồng/ổ trứng, bàn chế tạo, vườn táo, rương, đèn/đèn lồng, hàng rào, đường đá, nhà NPC, cây cảnh.
- Mỗi công trình cần: sprite chính, bóng đổ riêng, trạng thái (đang hoạt động / chờ / khóa), vài biến thể theo mùa (xuân/hạ/thu/đông).
- Tầng vẽ (z-order) theo trục Y để nhân vật đi vòng sau/trước công trình đúng.
- Nâng cấp theo cấp (Lv.1→Lv.5): vẽ 3–5 biến thể cho ô đất, nhà kính, chuồng.

### 4.4 Cây trồng
- Mỗi loại cây: 4–5 giai đoạn (hạt → mầm → lớn → chín → héo), vẽ cùng khung 32×32.
- Biến thể theo mùa cho cây ăn quả (táo có hoa/quả/lá vàng/trụi).

### 4.5 Con vật & thú cưng
- Animation tối thiểu: idle, đi, ăn, vui (nhảy/nhún), ngủ, đói/buồn.
- Dew Bunny, Sprout Chick và các thú khác: cùng 1 template khung để tái sử dụng logic code.
- Cảm xúc: bong bóng icon nhỏ (tim, ngủ "Zzz", đói) thay vì chỉ text.
- Cơ chế "nở trứng": 3–4 khung nứt vỏ + hiệu ứng lấp lánh.

---

## 5. Nguồn mở để tích hợp

### 5.1 Asset nhân vật/tile/con vật

| Nguồn | Nội dung | Giấy phép (cần kiểm tra lại) | Ghi chú |
|---|---|---|---|
| **Kenney.nl** | Tiny Town, Tiny Dungeon, Roguelike/RPG, Animal Pack, Toon Characters, UI Pack, icon, âm thanh | CC0 | An toàn nhất, đồng bộ trong từng pack, dùng thương mại được, không bắt buộc ghi công |
| **Ninja Adventure Asset Pack** (Pixel-Boy & AAA, itch.io) | Nhân vật, NPC, con vật, tile, nhạc, SFX | CC0 | Bộ rất đầy đủ, gần như tự đủ cho prototype |
| **Universal LPC Spritesheet Generator** (Liberated Pixel Cup, OpenGameArt) | Nhân vật xếp lớp, nhiều hướng, nhiều hành động | CC-BY-SA / GPL tùy từng lớp | Tạo nhân vật tùy biến cực nhanh; **bắt buộc ghi công & lưu ý điều khoản copyleft** (dùng file CREDITS do tool xuất) |
| **OpenGameArt.org** | Crop, vật nuôi, công trình, tile mùa | Lẫn CC0 / CC-BY / CC-BY-SA | Lọc theo giấy phép; ghi lại tên tác giả + link từng file |
| **itch.io (lọc "free" + "CC0")** | Pack nông trại pixel (ví dụ họ Sprout Lands, Pixel Adventure của Pixel Frog) | Mỗi pack mỗi khác | Đọc trang gốc: có pack chỉ cho dùng cá nhân/không bán lại |
| **Lospec** | Bảng màu pixel | Miễn phí | Dùng làm palette chuẩn |

### 5.2 Icon, font, âm thanh

| Nguồn | Dùng cho | Giấy phép |
|---|---|---|
| Game-icons.net | Icon vật phẩm/kỹ năng | CC BY 3.0 (ghi công) |
| OpenMoji / Twemoji / Noto Emoji | Icon cảm xúc, bong bóng chat | CC BY-SA 4.0 / CC-BY 4.0 / Apache-OFL (xem từng bộ) |
| Google Fonts (Pixelify Sans, Nunito, Baloo...) | Font UI | SIL OFL |
| Kenney Audio, Freesound (lọc CC0), OpenGameArt Audio | SFX, nhạc nền | CC0 / CC-BY tùy file |

### 5.3 Thư viện & công cụ (mã nguồn mở)

| Công cụ | Vai trò | Giấy phép |
|---|---|---|
| **Phaser** hoặc **PixiJS** | Engine render 2D, animation spritesheet | MIT |
| **@pixi/particle-emitter**, **pixi-filters** | Particle, glow, ánh sáng, bóng | MIT |
| **Tiled** | Dựng bản đồ, xuất JSON | GPL (công cụ, sản phẩm xuất không bị ràng buộc) |
| **Piskel / LibreSprite** | Vẽ & chỉnh pixel art | Apache 2.0 / GPL |
| **Free Texture Packer** | Đóng gói atlas | MIT |
| **Rive** (runtime) hoặc **Lottie** | Animation vector cho Hướng A, UI động | MIT / Apache 2.0 (runtime) |
| **Lospec Palette tools**, **ImageMagick** | Remap màu hàng loạt về palette chung | Miễn phí / Apache-style |

---

## 6. Lộ trình triển khai

| Giai đoạn | Việc làm | Kết quả |
|---|---|---|
| **0. Chuẩn bị (2–3 ngày)** | Chốt hướng A/B, kích thước ô, palette, cấu trúc thư mục asset, file `CREDITS.md` | Style guide 1 trang |
| **1. Prototype (1 tuần)** | Thử 1 pack (Ninja Adventure hoặc Kenney) cho nhân vật + 2 con vật + 3 công trình; so sánh với ảnh hiện tại | Quyết định giữ/đổi hướng |
| **2. Nhân vật & hành động (1–2 tuần)** | Paper-doll, animation hotbar tools, particle hành động | Nhân vật + NPC sống động |
| **3. Con vật & cây trồng (1–2 tuần)** | Template thú cưng, nở trứng, stage cây, biến thể mùa | Nông trại có sức sống |
| **4. Công trình & môi trường (2 tuần)** | Công trình có bóng, z-order, nâng cấp theo cấp, tile đường/cỏ/hoa, ánh sáng ngày-đêm | Cảnh quan hoàn chỉnh |
| **5. Tối ưu & hoàn thiện (1 tuần)** | Atlas, nén WebP, lazy-load theo mùa, kiểm thử hiệu năng mobile | Bản phát hành |

## 7. Quy trình tích hợp asset (pipeline)

1. Tải asset → lưu bản gốc vào `assets/_raw/<nguon>/` kèm file giấy phép gốc.
2. Remap về palette chung + cắt/căn kích thước (script ImageMagick hoặc Aseprite CLI).
3. Gom thành atlas (JSON + PNG/WebP), đặt tên theo quy ước mục 3.
4. Khai báo animation trong 1 file cấu hình (`animations.json`: tên, frame, fps, loop) để code không hard-code.
5. Ghi nguồn + tác giả + giấy phép vào `CREDITS.md`; hiển thị trong màn hình "Giới thiệu/Ghi công" của game.
6. Kiểm thử trên màn hình nhỏ và máy yếu.

## 8. Ngân sách hiệu năng

- Tổng texture đang tải cùng lúc: ưu tiên dưới ~20–30 MB VRAM cho mobile.
- Mỗi atlas ≤ 2048×2048 (an toàn cho thiết bị cũ); dùng WebP/AVIF khi có thể.
- Giới hạn số particle đồng thời; tắt bớt khi chọn "Đồ họa: Thấp" (game đã có tùy chọn Đồ họa).
- Tải theo mùa/khu vực thay vì nạp hết một lần.

## 9. Checklist giấy phép (bắt buộc trước khi phát hành)

- [ ] Mỗi asset có dòng trong `CREDITS.md` (tên, tác giả, link, giấy phép).
- [ ] Phân loại: CC0 (tự do) / CC-BY (cần ghi công) / CC-BY-SA, GPL (ràng buộc chia sẻ lại – cân nhắc kỹ hoặc tránh nếu game thương mại).
- [ ] Tránh asset "chỉ dùng phi thương mại" hoặc "không chỉnh sửa" nếu định kiếm tiền.
- [ ] Giữ bản chụp trang giấy phép gốc phòng khi trang bị gỡ.
- [ ] Asset do AI tạo: kiểm tra điều khoản công cụ trước khi dùng thương mại.

## 10. Rủi ro & cách giảm

| Rủi ro | Giảm thiểu |
|---|---|
| Trộn nhiều pack, phong cách lệch | Palette chung + remap, giới hạn tối đa 2–3 nguồn chính |
| Giấy phép copyleft (SA/GPL) ràng buộc | Ưu tiên CC0; dùng LPC chỉ khi chấp nhận điều khoản |
| Dung lượng tăng, game nặng | Atlas + WebP + lazy-load theo mùa |
| Thiếu animation cho hành động riêng | Tự vẽ thêm bằng Piskel/LibreSprite trên khung có sẵn |
| Sai z-order công trình/nhân vật | Sắp xếp theo tọa độ Y chân nhân vật, kiểm thử sớm |

## 11. Việc nên làm tiếp theo

1. Chọn hướng A hay B (gợi ý: B-lite, giữ UI cũ).
2. Tải thử Ninja Adventure + Kenney Animal/Tiny Town, đặt vào 1 màn hình test.
3. Chốt palette và kích thước ô, sau đó mới gom thêm asset.
4. Lập `CREDITS.md` ngay từ asset đầu tiên.
