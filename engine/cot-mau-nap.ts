// Tên cột của các file mẫu nạp. File Excel và bộ kiểm tra khi nạp cùng dùng danh sách này,
// nên đổi tên cột ở đây là cả hai bên đổi theo.

export interface Cot { khoa: string; tieuDe: string; batBuoc: boolean; rong: number; giaiThich: string }

const c = (khoa: string, tieuDe: string, batBuoc: boolean, rong: number, giaiThich: string): Cot => ({ khoa, tieuDe, batBuoc, rong, giaiThich });

export const COT_NAP = c('nap', 'Nạp?', true, 9, 'Chọn "Có" để nạp dòng này. Dòng "Ví dụ" và dòng trống được bỏ qua.');

export const COT_TINH_HUONG: Cot[] = [
  COT_NAP,
  c('ma', 'Mã sai lầm *', true, 26, 'Chọn mã có sẵn trong trang Danh mục, hoặc tự đặt mã mới: CHỮ IN HOA không dấu, số, gạch nối (vd THUONG-THIEU-SO-0).'),
  c('ten', 'Tên ngắn (chỉ khi mã mới)', false, 26, 'Bắt buộc nếu là mã mới. Vài chữ, vd "Thương thiếu chữ số 0".'),
  c('moTa', 'Mô tả sai lầm (cho giáo viên)', false, 40, 'Bắt buộc nếu là mã mới. Học sinh làm gì, nghĩ gì mà ra đáp án sai.'),
  c('kiNang', 'Kĩ năng OPEN-EDU *', true, 26, 'Chọn trong danh sách. Kĩ năng của bài đang học.'),
  c('kiNangGoc', 'Kĩ năng gốc (lỗ hổng nền)', false, 26, 'Kĩ năng lớp dưới mà em bị hổng, nếu biết (vd T4.PS.QUY-DONG).'),
  c('bai', 'Bài KNTT', false, 10, 'Bài trong SGK Toán 5 Kết nối tri thức, vd "Bài 22".'),
  c('dang', 'Dạng bài', false, 18, 'Chọn trong danh sách nếu có; không có thì chọn "khac".'),
  c('viDu', 'Ví dụ đề bài *', true, 34, 'Một câu cụ thể học sinh đã làm sai.'),
  c('dapAnDung', 'Đáp án đúng *', true, 14, 'Viết số thập phân bằng dấu phẩy: 1,06.'),
  c('dapAnSai', 'Đáp án sai học sinh viết * (cách nhau bằng ;)', true, 22, 'Một hoặc nhiều đáp án sai cùng kiểu, vd "1,6; 1,60".'),
  c('dauHieu', 'Dấu hiệu nhận biết', false, 30, 'Học sinh nói/viết gì, làm bước nào thì biết là mắc sai lầm này.'),
  c('cauPhanBiet', 'Câu hỏi phân biệt', false, 30, 'Một câu hỏi thêm để chắc chắn đúng là sai lầm này (không phải tính nhầm).'),
  c('goiYHS', 'Gợi ý ngắn cho học sinh * (≤ 150 kí tự)', true, 34, 'Câu app hiện ngay cho em khi em trả lời sai kiểu này. Không chê, không nói đáp án.'),
  c('b1', 'Bước 1 – Nhắc lại kiến thức *', true, 34, 'Nhắc lại điều em cần nhớ, có ví dụ nhỏ.'),
  c('b2', 'Bước 2 – Dùng đồ dùng / hình vẽ *', true, 34, 'Cho em làm với đồ dùng hoặc hình vẽ (cụ thể → hình ảnh).'),
  c('doDung', 'Đồ dùng (học liệu ảo)', false, 22, 'Chọn trong danh sách đồ dùng ảo của app.'),
  c('b3', 'Bước 3 – Làm mẫu cùng em *', true, 34, 'Một bài làm mẫu từng bước, em điền tiếp từng bước.'),
  c('b4', 'Bước 4 – Em tự làm (câu luyện) *', true, 34, 'Một hoặc vài câu luyện, kèm đáp án trong ngoặc. Cách nhau bằng ;'),
  c('goiYGV', 'Gợi ý cho giáo viên', false, 34, 'Cách dạy lại cho nhóm nhỏ trên lớp.'),
  c('nguon', 'Nguồn', false, 18, 'Thầy/cô tự quan sát, SGK, sách giáo viên, tài liệu…'),
  c('nguoiSoan', 'Người soạn', false, 16, 'Tên giáo viên soạn (không phải tên học sinh).'),
  c('ghiChu', 'Ghi chú', false, 24, ''),
];

export const COT_LOI_THUC_TE: Cot[] = [
  COT_NAP,
  c('ngay', 'Ngày *', true, 12, 'Ngày quan sát, dạng 09/12/2026.'),
  c('lop', 'Lớp *', true, 8, 'Vd 5A2.'),
  c('maCau', 'Mã câu (nếu có)', false, 13, 'Mã câu trong app, nếu lỗi xảy ra trong app.'),
  c('kiNang', 'Kĩ năng OPEN-EDU', false, 26, 'Chọn nếu biết.'),
  c('deBai', 'Đề bài *', true, 34, 'Chép lại đề bài.'),
  c('dapAnDung', 'Đáp án đúng *', true, 14, ''),
  c('traLoi', 'Câu trả lời sai của học sinh *', true, 18, 'Chép đúng như em viết.'),
  c('soHS', 'Số học sinh mắc *', true, 10, 'Số em trả lời như vậy (không ghi tên).'),
  c('giaiThich', 'Em giải thích thế nào (không ghi tên)', false, 36, 'Lời em kể lại cách làm, nếu thầy/cô hỏi được.'),
  c('maDoan', 'Mã sai lầm (nếu đoán được)', false, 26, 'Chọn mã có sẵn, hoặc để trống để app và tổ chuyên môn xem sau.'),
  c('ghiChu', 'Ghi chú', false, 24, ''),
];

export const COT_CAU_HOI: Cot[] = [
  COT_NAP,
  c('ma', 'Mã câu *', true, 13, 'Không trùng nhau, vd STP-SS-1.'),
  c('kiNang', 'Kĩ năng OPEN-EDU *', true, 26, 'Chọn trong danh sách.'),
  c('bai', 'Bài KNTT', false, 10, 'Vd "Bài 11".'),
  c('muc', 'Mức (1, 2, 3) *', true, 9, 'Mức 1 nhận biết, Mức 2 kết nối, Mức 3 vận dụng (TT 27/2020).'),
  c('deBai', 'Đề bài *', true, 46, 'Đề bài học sinh nhìn thấy.'),
  c('donVi', 'Đơn vị', false, 9, 'Viết sau ô trả lời, vd "kg".'),
  c('kieu', 'Kiểu câu *', true, 14, 'Điền đáp án / Trắc nghiệm / Điền dấu / Sắp xếp.'),
  c('dapAnDung', 'Đáp án đúng *', true, 16, 'Số thập phân dùng dấu phẩy; sắp xếp thì cách nhau bằng ;'),
  c('dang', 'Dạng bài máy', false, 18, 'Không bắt buộc. Chọn để app TỰ ĐOÁN đáp án sai và kiểm tra đáp án đúng.'),
  c('thamSo', 'Tham số máy', false, 30, 'Đi kèm Dạng bài máy. Xem trang "Dạng bài máy". Vd: a=1; b=2; c=1; d=3; phep=+'),
  c('sai1', 'Đáp án sai 1', false, 13, 'Thầy/cô tự thêm đáp án sai (ngoài đáp án app tự đoán).'),
  c('ma1', 'Mã sai 1', false, 24, 'Mã sai lầm của đáp án sai 1.'),
  c('sai2', 'Đáp án sai 2', false, 13, ''),
  c('ma2', 'Mã sai 2', false, 24, ''),
  c('sai3', 'Đáp án sai 3', false, 13, ''),
  c('ma3', 'Mã sai 3', false, 24, ''),
  c('ghiChu', 'Ghi chú', false, 30, ''),
];

export const KIEU_CAU = ['Điền đáp án', 'Trắc nghiệm', 'Điền dấu', 'Sắp xếp'] as const;
export const GIA_TRI_NAP = ['Có', 'Không', 'Ví dụ'] as const;

export const DO_DUNG_AO = [
  'Thanh phân số', 'Hình tròn chia phần', 'Lưới 10×10 ô vuông', 'Bảng hàng số thập phân', 'Trục số',
  'Bảng đơn vị đo', 'Sơ đồ đoạn thẳng', 'Bản đồ có tỉ lệ', 'Máy tính cầm tay ảo', 'Tiền giấy ảo', 'Khác',
];
