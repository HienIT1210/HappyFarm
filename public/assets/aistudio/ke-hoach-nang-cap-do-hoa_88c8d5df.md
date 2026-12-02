# Kế hoạch nâng cấp đồ họa – Game nông trại

> Phạm vi: nhân vật, hành động (animation), công trình, con vật/thú cưng, môi trường, hiệu ứng, UI.
> Lưu ý chung: **giấy phép (license) của từng asset có thể thay đổi** – luôn mở trang gốc để kiểm tra lại trước khi đưa vào bản phát hành.

---

## 1. Hiện trạng (từ ảnh chụp màn hình)

**Điểm mạnh**
- Phong cách cartoon phẳng, bảng màu tươi, dễ nhìn, hợp thể loại "cozy farm".
- UI kem/nâu nhất quán (HUD, nút Bản đồ, thanh zoom).
- Đã có hệ thống mùa, giờ trong ngày, thời tiết (mưa), thú cưng, nhà, chuồng, ruộng, cây ăn quả.

**Điểm cần cải thiện**
| Hạng mục | Vấn đề quan sát được | Hướng xử lý |
|---|---|---|
| Ánh sáng | 19:10 "Ban đêm" nhưng màn hình vẫn sáng như ban ngày | Lớp ánh sáng theo giờ + đèn cửa sổ |
| Nhân vật/NPC | Nhỏ, ít chi tiết, chưa thấy animation đi/làm việc | Sprite sheet 4 hướng + animation hành động |
| Mặt đất | Cỏ lặp tile, ít biến thể | Autotile + decor ngẫu nhiên |
| Bóng đổ | Công trình/cây/con vật chưa có bóng thống nhất | Bóng elip mềm dưới mọi object |
| Công trình | Nhà cùng một khuôn, khác màu mái | Thêm biến thể, nâng cấp theo cấp (level) |
| Con vật | Dạng sprite tĩnh/ít frame | Idle, đi, ăn, ngủ, vui, đói |
| Thời tiết | Mưa có nhưng chưa tương tác (vũng nước, ướt cỏ) | Particle + overlay + gợn nước |
| Cây trồng | Ô đất chưa rõ các giai đoạn lớn | 4–5 stage/cây, hiệu ứng thu hoạch |

---

## 2. Nguyên tắc chọn asset (quan trọng nhất)

1. **Thống nhất phong cách**: chọn **1 pack chính** làm chuẩn (góc nhìn, độ dày viền, bảng màu), các pack khác chỉ dùng sau khi **chỉnh lại palette**.
2. **Thống nhất kích thước**: chốt kích thước ô (tile) – ví dụ 16×16 hoặc 32×32 – rồi chỉ lấy asset cùng cỡ (hoặc scale nguyên 2×, 3×).
3. **Ưu tiên license thoáng**: CC0 > MIT/Apache > CC-BY (phải ghi công) > CC-BY-SA/GPL (có thể ràng buộc, cân nhắc kỹ).
4. **Ghi lại nguồn**: mỗi asset đưa vào phải có dòng trong `CREDITS.md` (tên, tác giả, link, license, ngày lấy).

> Phong cách hiện tại của game là cartoon **nét mềm, ít pixel**. Nếu chọn pack pixel-art, cần quyết định: (A) chuyển hẳn sang pixel-art, hoặc (B) giữ cartoon và dùng pack pixel chỉ làm tham khảo/chỉnh sửa. Nên chốt trước khi mua/tải hàng loạt.

---

## 3. Nguồn tài nguyên (mở / miễn phí)

### 3.1 Kho sprite, tileset, nhân vật, con vật

| Nguồn | Nội dung phù hợp | License thường gặp | Ghi chú |
|---|---|---|---|
| **Kenney.nl** | Tiny Town, Tiny Dungeon, Animal Pack, UI Pack, icon, âm thanh | **CC0** | An toàn nhất, đồng bộ phong cách trong từng pack |
| **OpenGameArt.org** | Tileset farm, nhân vật, con vật, SFX, nhạc | Tùy từng asset (CC0, CC-BY, CC-BY-SA, GPL…) | Lọc theo license; đọc kỹ từng mục |
| **itch.io – Game Assets (Free)** | Sprout Lands, farm pack, animal pack, UI cozy | Tùy tác giả | Có nhiều pack farm đẹp; **đọc license từng pack** (một số cho phép thương mại, một số không) |
| **Liberated Pixel Cup (LPC)** | Nhân vật tùy biến nhiều lớp (tóc, áo, giày), animation đầy đủ | CC-BY-SA 3.0 / GPL 3.0 (tùy phần) | Rất đầy đủ nhưng giấy phép **share-alike**, cân nhắc nếu làm thương mại |
| **LPC Character Generator** (cộng đồng) | Ghép nhân vật tự chọn trang phục | Theo từng layer, có file credits | Xuất kèm file ghi công |
| **CraftPix (mục free)** | Một số pack farm miễn phí | Giấy phép riêng của CraftPix | Đọc điều khoản dùng thương mại |
| **Lospec** | Bảng màu (palette) để thống nhất màu | Palette thường tự do | Dùng để recolor các pack khác nhau về cùng tông |

### 3.2 Icon vật phẩm, hạt giống, nông sản

| Nguồn | License | Ghi chú |
|---|---|---|
| **Game-icons.net** | CC-BY 3.0 | Hàng nghìn icon vector, ghi công tác giả |
| **Fluent Emoji (Microsoft)** | MIT | Icon rau củ/trái cây/thú, tách được SVG |
| **Noto Emoji (Google)** | Apache 2.0 / OFL | Dạng đơn sắc hoặc màu |
| **OpenMoji** | CC-BY-SA 4.0 | Style thống nhất, có share-alike |
| **Twemoji** | CC-BY 4.0 (đồ họa) | Ghi công |

### 3.3 Font (hỗ trợ tiếng Việt)

Dùng Google Fonts (OFL – dùng thương mại được): **Baloo 2**, **Nunito**, **Quicksand**, **Be Vietnam Pro**, **Fredoka**. Kiểm tra hiển thị đủ dấu tiếng Việt trước khi chốt.

### 3.4 Âm thanh (kèm theo cho đủ cảm giác)

- Kenney Audio (CC0), OpenGameArt (SFX/nhạc), Freesound.org (license khác nhau từng file, đọc kỹ), Pixabay Audio (license Pixabay).

---

## 4. Thư viện & công cụ mã nguồn mở để tích hợp

### 4.1 Render / engine (chọn theo công nghệ hiện tại của game)

| Thư viện | License | Dùng để |
|---|---|---|
| **PixiJS** | MIT | Render 2D WebGL nhanh, sprite sheet, filter |
| **Phaser 3** | MIT | Engine đầy đủ: animation, tilemap, camera, input |
| **Excalibur.js** | BSD-2 | Engine 2D nhẹ, TypeScript |
| **Konva / Canvas thuần** | MIT | Nếu game đang vẽ bằng canvas đơn giản |

> Nếu game đang dùng canvas thuần/DOM, nâng lên **PixiJS** thường là bước có lợi nhất: batch sprite, filter ánh sáng, particle, hiệu năng tốt trên điện thoại.

### 4.2 Hiệu ứng

| Thư viện | License | Dùng để |
|---|---|---|
| **tsParticles** | MIT | Mưa, tuyết, lá rơi, đom đóm, bướm |
| **@pixi/particle-emitter** | MIT | Hạt bụi khi cuốc đất, sparkle thu hoạch |
| **pixi-filters** | MIT | Bloom, glow, color-grade, blur, outline |
| **GSAP** | Miễn phí cho hầu hết trường hợp (xem điều khoản) | Tween popup, rung, nảy, rơi vật phẩm |
| **Lottie (lottie-web)** | MIT | Animation UI/icon dạng vector |
| **Rive runtime** | MIT (runtime) | Animation tương tác cho UI/nhân vật 2D |

### 4.3 Tạo & xử lý asset

| Công cụ | License | Dùng để |
|---|---|---|
| **LibreSprite** | GPL | Vẽ pixel + animation (nhánh mở của Aseprite cũ) |
| **Piskel** | Apache 2.0 | Vẽ sprite trên web, xuất sprite sheet |
| **Pixelorama** | MIT | Editor pixel-art + animation |
| **Krita** | GPL | Vẽ cartoon nét mềm, chỉnh màu, xuất PNG |
| **Inkscape** | GPL | Vector, xuất PNG đa kích thước |
| **Tiled** | GPL (công cụ; map xuất ra tự do) | Dựng bản đồ, tileset, collision |
| **LDtk** | MIT | Level editor hiện đại, autotile rất tiện |
| **Free Texture Packer** | MIT | Gộp ảnh thành atlas + JSON |
| **DragonBones** | Miễn phí | Animation xương 2D (thay thế Spine, vốn trả phí) |
| **Blender** | GPL | Render sprite 2.5D từ model 3D nếu muốn |

---

## 5. Kế hoạch theo hạng mục

### 5.1 Nhân vật & NPC
- **Mục tiêu**: nhân vật nhìn được 4 hướng, có animation hành động rõ ràng.
- **Bộ animation tối thiểu**: idle, đi, chạy, cuốc đất, gieo hạt, tưới nước, thu hoạch, bế/cho thú ăn, câu cá (nếu có), ngủ.
- **Công cụ phụ**: trang phục/phụ kiện theo layer (tóc, mũ, áo, ba lô) để thay đồ không cần vẽ lại cả bộ.
- **Cách làm**:
  1. Chọn pack nhân vật (LPC hoặc pack itch.io hợp license) làm base.
  2. Recolor về palette chính của game.
  3. Xuất sprite sheet + file JSON atlas.
  4. Viết state machine: `idle → walk → action(tool) → idle`.
- **Chất lượng**: bóng đổ dưới chân, nhún nhẹ khi đi, bụi nhỏ khi chạy.

### 5.2 Hành động & tương tác
| Hành động | Hiệu ứng đề xuất |
|---|---|
| Cuốc đất | Animation cuốc + hạt đất bắn + ô đất đổi texture ẩm |
| Gieo hạt | Hạt rơi nhỏ + mầm nhú lên |
| Tưới nước | Tia nước + đất sậm màu dần |
| Thu hoạch | Cây rung, vật phẩm nảy lên và bay vào túi (tween) |
| Cho thú ăn | Thức ăn rơi, thú ăn, icon trái tim bay lên |
| Nhận nhiệm vụ / hoàn thành | Popup có nảy, sparkle, tiếng "ting" |

### 5.3 Công trình
- **Hệ cấp độ**: mỗi công trình 3 cấp (cấp 1 đơn giản → cấp 3 có trang trí).
- **Biến thể**: nhà ở, chuồng gà, chuồng bò/cừu, kho, nhà kính, giếng, đài phun nước, cổng, hàng rào.
- **Chi tiết sống động**: khói ống khói (particle), cửa sổ sáng đèn ban đêm, cờ/biển hiệu lắc nhẹ, hoa ở bệ cửa theo mùa.
- **Nguồn**: Kenney Tiny Town làm khung tham khảo; pack farm trên itch.io/OpenGameArt; vẽ bổ sung bằng Krita/Inkscape để đúng phong cách.

### 5.4 Con vật & thú cưng
- **Bộ animation**: idle (chớp mắt/vẫy tai), đi, chạy, ăn, ngủ, được vuốt ve, vui, buồn/đói.
- **Thú cưng đặc biệt** (như Dew Bunny): thêm hiệu ứng riêng (sương lấp lánh, lá, tia sáng) để nhận ra ngay.
- **AI hành vi nhẹ**: đi lang thang trong vùng, dừng ngủ, tìm người chơi khi đói.
- **Cảm xúc**: bong bóng icon (❤️, 💤, 🍖) dùng Fluent Emoji hoặc vẽ riêng.
- **Nguồn**: Kenney Animal Pack (CC0), pack animal trên itch.io/OpenGameArt; recolor/vẽ lại cho đồng bộ.

### 5.5 Môi trường, mùa, thời tiết, ngày đêm
- **Mặt đất**: autotile cỏ–đường–đất–nước; decor ngẫu nhiên (hoa, đá, cỏ cao, nấm).
- **Mùa** (đã có Xuân): thêm bộ tile/cây theo Hạ, Thu, Đông (lá vàng, tuyết, cây trụi lá, hoa khác nhau).
- **Ngày – đêm**:
  - Lớp overlay màu theo giờ (sáng vàng nhạt → trưa trong → chiều cam → tối xanh đậm).
  - Đèn cửa sổ/đèn đường phát sáng bằng filter bloom/additive.
  - Đom đóm ban đêm (tsParticles).
- **Thời tiết**: mưa (hạt + gợn nước + tối nhẹ), nắng, sương, tuyết; cây/đất ướt khi mưa; cầu vồng sau mưa.
- **Nước**: shader sóng nhẹ cho ao/đài phun nước.

### 5.6 Cây trồng
- Mỗi loại cây có **4–5 giai đoạn**: hạt → mầm → lớn → sắp chín → chín.
- Biến thể theo mùa, hiệu ứng "sẵn sàng thu hoạch" (lấp lánh nhẹ hoặc icon).
- Cây ăn quả: quả hiện dần theo thời gian, rung khi hái.

### 5.7 UI/HUD
- Giữ phong cách kem–nâu hiện tại, thêm: icon tài nguyên đồng nhất, popup có hiệu ứng nảy, thanh tiến độ nhiệm vụ, tooltip vật phẩm.
- Dùng 9-slice (nine-patch) cho khung để co giãn không méo.
- Font có đủ dấu tiếng Việt (mục 3.3).

---

## 6. Quy trình kỹ thuật đề xuất

```
Asset gốc (PNG/SVG)
   └─► Recolor theo palette (Krita/LibreSprite)
        └─► Gộp atlas (Free Texture Packer) → atlas.png + atlas.json
             └─► Nạp vào game (PixiJS/Phaser) → AnimatedSprite
                  └─► State machine (idle/walk/action)
                       └─► Hiệu ứng (particle, filter, tween)
```

**Cấu trúc thư mục gợi ý**
```
/assets
  /characters     (player, npc, trang phục)
  /animals
  /buildings
  /tiles          (grass, path, water, season-*)
  /crops
  /fx             (particles, weather)
  /ui
  /audio
CREDITS.md        (nguồn + license từng asset)
```

**Hiệu năng**
- Gộp atlas để giảm draw call; texture ≤ 2048×2048 cho máy yếu.
- Dùng `pixelRatio` hợp lý trên mobile; giới hạn số particle.
- Tải lazy theo khu vực/mùa; cache bằng service worker.
- Có tùy chọn chất lượng đồ họa (Thấp/Vừa/Cao) trong cài đặt.

---

## 7. Lộ trình triển khai

| Giai đoạn | Nội dung | Kết quả |
|---|---|---|
| **0. Chuẩn bị** | Chốt phong cách, kích thước tile, palette, engine; tạo `CREDITS.md` | Style guide 1 trang |
| **1. Nền tảng** | Chuyển render sang PixiJS/Phaser (nếu cần), hệ thống atlas, bóng đổ, ánh sáng ngày–đêm | Cảnh đẹp hơn, chưa đổi asset nhiều |
| **2. Nhân vật & hành động**  | Sprite 4 hướng, animation cuốc/gieo/tưới/thu hoạch, FX đi kèm | Người chơi "cảm" được hành động |
| **3. Con vật & thú cưng**  | Bộ animation + hành vi + bong bóng cảm xúc | Nông trại sống động |
| **4. Công trình & cây trồng**  | Biến thể, cấp độ, stage cây | Nâng cấp cảm giác tiến triển |
| **5. Môi trường & thời tiết**  | Autotile, decor, mưa/tuyết, mùa Hạ–Thu–Đông | Thế giới có chiều sâu |
| **6. UI & hoàn thiện**  | Popup, icon, font, âm thanh, tối ưu | Bản phát hành thử |

*Thời gian chỉ mang tính ước lượng cho 1–2 người; điều chỉnh theo quy mô thực tế.*

---

## 8. Rủi ro & cách giảm thiểu

| Rủi ro | Giảm thiểu |
|---|---|
| Lẫn lộn phong cách giữa nhiều pack | Một pack chính + recolor theo palette + style guide |
| Vướng license (CC-BY-SA, GPL, NC) | Lập bảng license; tránh asset "NonCommercial" nếu có ý định kiếm tiền |
| Game nặng trên điện thoại | Atlas, giới hạn particle, tùy chọn chất lượng |
| Quá nhiều animation, tốn công | Làm trước vòng lặp cốt lõi (trồng → tưới → thu hoạch → chăm thú) |
| Asset AI tạo ra không đồng nhất/khó rõ bản quyền | Chỉ dùng làm concept; nếu dùng, kiểm tra điều khoản công cụ và chỉnh tay lại |

---

## 10. Gợi ý bổ sung

- Nếu cho tôi biết **công nghệ hiện tại** (canvas thuần, React, Phaser, Unity WebGL…) và **kích thước sprite đang dùng**, tôi có thể viết lại kế hoạch cụ thể hơn: cấu trúc code nạp atlas, state machine hành động, và đoạn code mẫu cho ánh sáng ngày–đêm, mưa, và animation thu hoạch.
