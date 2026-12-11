# 5N SafeSchool AI – ĐƯỜNG QUEN, KHÔNG CHỦ QUAN

**Tên đầy đủ sáng kiến:** Mô hình giáo dục an toàn giao thông 5N kết hợp trí tuệ nhân tạo và bản đồ tình huống thực tế nhằm phát triển năng lực phòng tránh nguy cơ tai nạn cho học sinh THCS.  
**Tác giả:** Lê Xuân Dương — **Đơn vị:** Trường THCS Phùng Chí Kiên, xã Hùng Châu, tỉnh Nghệ An.  
**Cuộc thi tham chiếu:** Sáng kiến An toàn giao thông Việt Nam 2026 (Chủ đề 3: Học đường – Học từ đường).  
**Thông điệp:** *Mỗi cung đường một bài học – Mỗi học sinh một hành trình an toàn.*

> **Lưu ý minh bạch:** Đây là **Bản thử nghiệm cục bộ – dữ liệu minh họa** dành cho tác giả và giáo viên trải nghiệm chức năng. Thông tin tác giả và đơn vị chỉ dùng để giới thiệu sáng kiến, không coi là chứng nhận, sự phê duyệt triển khai của nhà trường hoặc bằng chứng sản phẩm đã được thí điểm.

---

## 1. Lệnh cài đặt, chạy, kiểm thử và đóng gói

```bash
npm install
npm run dev      # Chạy bản thử nghiệm cục bộ tại http://localhost:3000
npm run test     # Chạy kiểm thử tự động các quy tắc nghiệp vụ, chấm điểm và bảo mật nhập JSON/CSV
npm run lint     # Kiểm tra kiểu TypeScript (tsc --noEmit)
npm run build    # Tạo bản build sản phẩm (dist/) kèm Service Worker PWA
```

Ứng dụng chạy **không cần API key**, không cài hay gọi Gemini SDK, không gửi câu hỏi/bài làm/dữ liệu học sinh ra ngoài và không yêu cầu GPS.

---

## 2. Kiến trúc mã nguồn & Schema dữ liệu

- `src/types/domain.ts`: Schema tách rõ các nhóm thực thể `Scenario`, `ContentVersion`, `SourceRecord`, `ReviewRecord`, `LearnerAlias`, `Assignment`, `Attempt`, `AssessmentScore`, `ReviewSchedule`, `OfflinePackMeta`, `AppSettings`.
- `src/data/scenarios.ts`: 12 tình huống luyện tập giả định (`TH-01`..`TH-12`, trong đó `TH-01..TH-10` ở trạng thái đã phát hành minh họa, `TH-11` chờ duyệt, `TH-12` bản nháp thiếu trường kiểm chứng).
- `src/data/assessments.ts`: 18 tình huống đánh giá tách biệt chia thành 3 bộ **A / B / C** (6 tình huống mỗi bộ, ghi rõ chưa chuẩn hóa độ khó và cần giáo viên rà soát trước khi dùng thật).
- `src/engine/scoring.ts`: Quy tắc chấm câu đóng theo **ID đáp án** (không phụ thuộc vị trí chữ cái A/B/C/D), quy tắc 24 ô / 48 điểm (`S = tổng / 48 × 100` chỉ khi đủ 24 ô hợp lệ), phân biệt bỏ trống hợp lệ (`0`) với thiếu/chờ chấm, ghép cặp `T1 − T0` và `T2 − T1`, gợi ý bài ôn theo quy tắc minh bạch.
- `src/engine/validation.ts`: Kiểm tra 9 điều kiện bắt buộc trước phát hành, lọc an toàn JSON nhập (chặn `<script>`, `<svg>`, `javascript:`, luôn ép về `draft` và bỏ qua `published`/`approvedBy` tự khai), và chống CSV formula injection.
- `src/storage/repository.ts`: Giao diện `DataRepository` cài đặt bằng IndexedDB (`SafeSchool5N_DemoDB`, có dự phòng `localStorage`), sẵn sàng thay bằng lớp máy chủ có xác thực khi nâng cấp thí điểm.

---

## 3. Bảng trạng thái chức năng (Đã chạy / Minh họa / Chưa triển khai)

| Phân hệ / Chức năng | Trạng thái | Ghi chú phạm vi |
|---|---|---|
| Bản đồ đường quen (SVG giả định + danh sách + lọc) | **Đã chạy (Demo cục bộ)** | Không dùng GPS, không gán sự cố cho địa điểm thật, chỉ hiện bài đã phát hành |
| Thử thách 5N (Nhìn–Nhận–Nghĩ–Ngấm–Nhớ, TH-01..TH-10) | **Đã chạy đầy đủ** | Lưu bài dở, lưu N2 trước gợi ý, xáo trộn đáp án theo ID, N4 chờ giáo viên chấm, biến thể N5 |
| Hộ chiếu năng lực & 60 giây an toàn | **Đã chạy (Demo cục bộ)** | 4 năng lực, bài chờ chấm, gợi ý ôn minh bạch, phiếu in giấy 60 giây |
| Đánh giá T0 / T1 / T2 (Bộ A/B/C) | **Minh họa cục bộ** | Đáp án nằm trong gói offline; cần in phiếu giấy khi đo kiểm soát trên lớp |
| Mắt nhìn AI & Trợ lý AI giao thông học đường | **Hỗ trợ quy trình thủ công** | Biểu mẫu tạo câu lệnh sao chép cho giáo viên + nhập JSON an toàn; không gọi AI trong app |
| Khu vực giáo viên (Ngân hàng, Kiểm duyệt, Chấm bài, Báo cáo) | **Đã chạy (Demo cục bộ)** | Quy trình Nháp→Chờ duyệt→Đã duyệt→Phát hành→Thu hồi; chấm độc lập lần 2; xuất CSV/JSON |
| Chế độ trình chiếu & Phiếu in 5N | **Đã chạy** | Học sinh không có điện thoại vẫn tham gia được qua máy chiếu hoặc phiếu giấy |
| PWA & Gói học liệu ngoại tuyến | **Đã chạy (Demo cục bộ)** | Chỉ đóng gói bài đã phát hành; không tự thu hồi được trên thiết bị đang mất mạng |
| Xác thực nhiều người dùng & Phân quyền máy chủ | **Chưa triển khai** | Nằm ngoài phạm vi bản demo; nút đổi vai trò chỉ để xem thử giao diện |

---

## 4. Giới hạn hiện tại & Điều kiện nâng cấp thí điểm nhiều người dùng

1. **Bảo mật & Phân quyền thật:** Bản demo lưu trên IndexedDB/localStorage cục bộ; ai có quyền dùng thiết bị đều có thể xem dữ liệu. Khi thí điểm thật cần máy chủ backend có xác thực tài khoản, kiểm tra quyền phía máy chủ (RBAC) để bảo vệ bản nháp, đề đo A/B/C và điểm số.
2. **Bảo vệ dữ liệu gán mã:** Nếu mã người học gắn với học sinh thật qua bảng đối chiếu của nhà trường, dữ liệu thuộc dạng *dữ liệu gán mã* (không phải ẩn danh hoàn toàn). Nhà trường phải xác định rõ mục đích, quyền truy cập, thời hạn lưu, quy trình xóa và đối chiếu Luật Bảo vệ dữ liệu cá nhân (Luật số 91/2025/QH15).
3. **Thẩm định học liệu & pháp lý:** Cần rà soát lại toàn bộ đường dẫn nguồn tham chiếu (thể lệ, 55/VBHN-VPQH, phân loại phương tiện THCS) và thẩm định chuyên môn cho 12 bài luyện + 18 bài đánh giá A/B/C trước khi đưa vào giảng dạy chính thức.
