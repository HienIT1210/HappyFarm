# Happy Farm — Quy chuẩn Đồ họa, Nguồn Mở & Giấy phép

Tài liệu này tổng hợp quy chuẩn mỹ thuật hợp nhất của **Happy Farm** cùng toàn bộ nguồn tham khảo kiến trúc, bảng màu, font chữ và âm thanh mở được sử dụng trong dự án.

---

## 1. Quy chuẩn Đồ họa (Style Guide)

- **Lưới chuẩn (Tile Grid):** `48×48 px` đồng nhất cho toàn bộ bản đồ, ô đất, đường đi, hàng rào và công trình đặt tay.
- **Nhân vật & Thú cưng:** Tỉ lệ chibi mềm đồng bộ; nông dân & NPC có 4 hướng di chuyển, hiệu ứng nhún khi hành động (*squash & stretch*), dụng cụ cầm tay khớp với thanh hotbar, và biểu cảm bong bóng vector.
- **Ánh sáng & Bóng đổ:** Nguồn sáng cố định từ **trên-trái**, đổ bóng mềm chéo xuống **dưới-phải** và tự điều chỉnh độ vươn theo thời gian trong ngày (`minuteOfDay`).
- **Biến thể 4 Mùa:** Mái ngói, cây ăn quả, bụi hoa và đường viền tự biến đổi theo mùa (hoa anh đào Xuân, nắng rực Hạ, lá phong Thu, tuyết phủ & khăn choàng ấm Đông).
- **Bảng màu & Viền:** Tông pastel ấm kết hợp viền mực nâu ấm (`#3B2314` / `#523420`) giữ đồng bộ giữa canvas 2D và giao diện giấy/gỗ.
- **Ngân sách hiệu năng:** Hỗ trợ 3 mức chất lượng (`Thấp`, `Vừa`, `Cao`) giới hạn DPR (`1.0x / 1.5x / 2.0x`), mật độ hạt hành động (`18 / 42 / 80`), tia nắng và bóng đổ.

---

## 2. Nguồn Font chữ, Kiến trúc & Tài nguyên Mở

| Hạng mục | Nguồn / Dự án | Giấy phép | Vai trò trong Happy Farm |
|---|---|---|---|
| **Font hiển thị & UI** | *Baloo 2*, *Fraunces*, *Plus Jakarta Sans*, *JetBrains Mono* (Google Fonts) | **SIL OFL 1.1** | Typography ấm áp cho tiêu đề, bảng sổ nông trại và số liệu |
| **Icon giao diện** | `lucide-react` | **ISC** | Bộ icon vector đồng nhất cho thanh công cụ, HUD và modal |
| **Kiến trúc Engine tách UI** | `jeremyckahn/farmhand` | **MIT** | Tách logic trạng thái nông trại thuần TypeScript khỏi lớp hiển thị React |
| **Lưới bản đồ & Auto-tiling** | `jhvozdovich/stardew_harvest_crossing`, `devhitp/FarmSimulator` | **MIT / Nguồn mở tham khảo** | Bản đồ lưới nhiều tầng, Y-sorting công trình và 4-bit bitmask auto-tiling |
| **Cơ chế Câu cá & Đào mỏ** | `afaur/fishing-sim`, `ericmaddox/html-dungeon-crawl` | **Nguồn mở tham khảo** | Thanh lực căng quán tính khi câu cá & sinh tầng hầm mỏ theo seed |
| **Đồng bộ Phòng chơi chung** | `colyseus/tutorial-phaser` | **MIT** | Mẫu đồng bộ phòng nhiều người chơi và thăm nông trại bạn bè |
| **Mỹ thuật & Âm thanh Cozy** | Tự vẽ bằng Canvas 2D / SVG & Web Audio API (lấy cảm hứng bảng màu từ Kenney `kenney.nl` & OpenGameArt) | **CC0 1.0 (cảm hứng chuẩn hóa)** | Sprite atlas thủ công theo bảng màu pastel, particle hành động và BGM/SFX tổng hợp trực tiếp |

---

## 3. Checklist Tuân thủ Giấy phép

- [x] Không sử dụng asset có điều khoản cấm thương mại hoặc copyleft không tương thích mà chưa tách rõ.
- [x] Toàn bộ font Google Fonts sử dụng dưới giấy phép SIL Open Font License 1.1.
- [x] Sprite thế giới, nhân vật, công trình và hiệu ứng thời tiết được vẽ thống nhất theo quy chuẩn `48×48` nội bộ.
- [x] Màn hình *Giới thiệu & Nguồn mở* tích hợp trực tiếp trong thanh HUD để người chơi tra cứu minh bạch.
