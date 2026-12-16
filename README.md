# Hỗ trợ học toán — app web, bộ quy tắc sai, file mẫu nạp, thiết kế cơ sở dữ liệu

App giúp học sinh lớp 5 (SGK Kết nối tri thức) tìm và lấp lỗ hổng kiến thức Toán; cắm vào OPEN-EDU.
Thư mục này là phần lõi đã viết và kiểm thử. **Ngày 13/12/2026 đã cài schema `hotrotoan` và dữ liệu khởi tạo lên OPEN-LMS-V2** (dữ liệu khớp từng dòng với bản gốc). Migration song ngữ (`20261213…`) cũng đã cài cùng ngày (dữ liệu khớp từng dòng); nội dung tiếng Anh vẫn chờ giáo viên duyệt.

## Có gì trong thư mục

| Thư mục | Nội dung |
| --- | --- |
| `src/` | App web (React 18 + Vite + TypeScript). Hiện có **bài khởi động (sàng lọc)**, bản chạy thử: chấm ngay trên máy, chưa nối OPEN-EDU, kết quả lưu trên máy |
| `src/ui/` | Giao diện chép từ `@openedu/ui` (OPEN-LMS): token màu "Trời quê", nút nổi khối, thẻ, nút loa, âm thanh, phông Nunito/Baloo 2 (SIL OFL) |
| `engine/` | Bộ quy tắc sai (TypeScript, chạy trên Deno/Edge Function, Node 22+, trình duyệt) |
| `engine/quy-tac-sai.ts` | 26 dạng bài (có biểu thức nhiều bước – tính thuận tiện, đoán sai ở từng bước), 27 quy tắc: giải đúng, đoán đáp án sai, chẩn đoán câu trả lời, xuất sang OPEN-EDU |
| `engine/ma-sai-lam.ts` | 27 mã sai lầm: 17 mã có sẵn trên OPEN-EDU (chép nguyên văn) + 10 mã đề xuất |
| `engine/nap-mau.ts` | Kiểm tra file Excel giáo viên nạp (lỗi/cảnh báo theo số dòng Excel) |
| `engine/tham-so.ts` | Đọc/viết "tham số máy" trong file mẫu câu hỏi |
| `engine/chan-doan-nguoc.ts` | Chẩn đoán ngược (kế hoạch mục 5): 3 câu mỗi kĩ năng, dò xuống tiên quyết, nhảy thẳng theo mã sai lầm, tối đa 15 câu mỗi phiên, tìm lỗ hổng gốc |
| `data/openedu_prereqs_lop5.json` | Tiên quyết của 56 kĩ năng Toán 5 chụp từ OPEN-LMS-V2 (16/12/2026), dùng trong kiểm thử |
| `templates/` | 3 file Excel: mẫu tình huống sai + sổ lỗi sai thực tế, mẫu câu hỏi, 72 câu sàng lọc |
| `data/cau-sang-loc.ts` | 72 câu sàng lọc (24 kĩ năng × Mức 1-2-3), đáp án sai do máy tính |
| `sql/20261209000000_hotrotoan_schema.sql` | Migration schema `hotrotoan`: 25 bảng, RLS, 12 hàm |
| `sql/20261209000100_hotrotoan_seed.sql` | Dữ liệu khởi tạo: 75 bài KNTT, 27 mã, 7 nhà toán học, 72 câu (chờ duyệt) |
| `sql/20261216000000_hotrotoan_view_openedu.sql` | 5 view chỉ đọc `hotrotoan.openedu_*` trên `v2.skills`, `v2.misconceptions`, `v2.classes`, `v2.class_members`, `v2.profiles` (đã cài 16/12/2026) |
| `sql/test/` | Giả lập OPEN-EDU (có RLS như OPEN-LMS-V2) + kiểm thử quyền; chạy bằng PGlite hoặc PostgreSQL 16 |
| `tests/` | 63 bài kiểm thử: bộ quy tắc, bộ nạp, chẩn đoán ngược, đọc to đề bài |
| `data/song-ngu/` | Song ngữ Anh–Việt (chờ duyệt): 83 thuật ngữ đối chiếu sách Bennett và cộng sự (2012), đề tiếng Anh 72 câu, 27 gợi ý tiếng Anh |
| `templates/Duyet-song-ngu.xlsx` | File để giáo viên Toán và tiếng Anh duyệt bản song ngữ |
| `sql/20261213000000_hotrotoan_song_ngu.sql` | Migration song ngữ: bảng thuật ngữ, cột tiếng Anh, chế độ song ngữ (đã cài 13/12/2026) |
| `tai-lieu/` | Bản Word của tài liệu kế hoạch |
| `tools/` | Script dựng lại file Excel, câu sàng lọc, dữ liệu khởi tạo, dữ liệu song ngữ |

## Chạy app

```
npm install
npm run dev        # mở http://localhost:5173
npm run build      # bản dựng trong dist/ (đưa lên Vercel)
```

Bài khởi động: học sinh chọn một chủ đề (Phân số, Số thập phân, Các phép tính với số thập phân, Tỉ số – tỉ số phần trăm) hoặc cả 4.
App bắt đầu từ các kĩ năng "đỉnh" của chủ đề, dò ngược xuống tiên quyết theo `engine/chan-doan-nguoc.ts`,
tối đa 15 câu mỗi lần, lần sau làm tiếp. Học sinh không thấy đúng/sai từng câu (đây là bài chẩn đoán);
cuối bài có mục "Dành cho thầy/cô" ghi lỗ hổng gốc, mã sai lầm, kĩ năng lớp 4 nên kiểm tra thêm và từng câu trả lời.

**Bản chạy thử chưa an toàn để dùng với học sinh thật**: đáp án nằm trong mã trang. Khi nối OPEN-EDU, việc chấm và
chẩn đoán chuyển sang Edge Function (cùng các hàm trong `engine/`), kết quả ghi vào `hotrotoan.sessions`, `attempts`, `skill_states`.

## Đưa lên Vercel

Đang chạy tại **https://hotrohoctoan.vercel.app** (dự án Vercel `hotrohoctoan`, nhóm CHAUphan, tạo 16/12/2026).

`vercel.json` đã ghi sẵn cách dựng (`npm ci`, `npm run build`, thư mục `dist`) và header bảo mật
(CSP chỉ cho trang nói chuyện với chính nó và Supabase OPEN-LMS-V2; tệp trong `/assets` được lưu đệm lâu dài).

1. Vào vercel.com → **Add New… → Project** → **Import** kho GitHub `ptchau1708/hotrohoctoan`.
2. Để nguyên mọi ô (Vercel đọc `vercel.json`), không cần biến môi trường → **Deploy**.
3. Từ đó mỗi lần `git push` lên `main`, Vercel tự dựng lại.

Khi app được mở bên trong OPEN-EDU (LTI, khung iframe), thêm địa chỉ OPEN-EDU vào `frame-ancestors` trong `vercel.json`.
Khi gọi Edge Function, thêm địa chỉ Vercel của app vào `CORS_ORIGINS` của Supabase.

## Chạy kiểm thử

```
npm install
npm test                                                     # 63 bài
npm run test:sql                                             # migration + kiểm thử quyền, không cần cài PostgreSQL (PGlite)
PGHOST=... PGUSER=postgres sh sql/test/chay-thu.sh           # cách cũ: cần PostgreSQL 16 trống
```

## Dựng lại sau khi sửa

```
node --experimental-strip-types tools/xuat-cau-sang-loc.ts   # sau khi sửa data/cau-sang-loc.ts
node --experimental-strip-types tools/xuat-meta-mau-nap.ts
python3 tools/dung-excel.py                                  # dựng lại 3 file Excel
python3 tools/doc-excel.py
node --experimental-strip-types tools/sinh-seed.ts           # dựng lại file dữ liệu khởi tạo
python3 tools/tu-vung-song-ngu.py <sach.txt> <muc-luc.txt>    # bảng thuật ngữ (cần bản text của sách)
python3 tools/dich-cau-hoi-en.py                             # đề và gợi ý tiếng Anh (kiểm tra số khớp)
python3 tools/sinh-song-ngu-sql.py                           # migration song ngữ
python3 tools/dung-excel-song-ngu.py                         # file Excel duyệt song ngữ
```

## Đã cài / còn phải làm trên Supabase

1. Đã cài (13/12/2026): migration `hotrotoan_schema`, 4 phần dữ liệu khởi tạo và 2 phần song ngữ (cấu trúc, dữ liệu); số liệu OPEN-EDU không đổi.
2. Đã làm (16/12/2026): thêm `hotrotoan` vào "Exposed schemas" của Data API (đang mở: public, graphql_public, v2, hotrotoan). Đã gọi thử bằng khoá công khai: khách chưa đăng nhập bị từ chối (42501) khi đọc hay ghi.
3. Còn phải làm: đăng kí app `ho-tro-hoc-toan` trong `v2.external_apps` của OPEN-EDU.
4. Đã cài (16/12/2026): migration view chỉ đọc `hotrotoan_view_openedu` (5 view `hotrotoan.openedu_*`). Đã kiểm tra trên OPEN-LMS-V2: đọc 226 kĩ năng Toán; học sinh và giáo viên thấy qua view đúng bằng số dòng OPEN-EDU cho phép; anon bị chặn; không ai ghi được qua view.
