// 72 câu sàng lọc lớp 5 (bản nháp để thầy/cô duyệt): 24 kĩ năng OPEN-EDU × 3 câu, Mức 1 → Mức 3 (TT 27/2020).
// Đáp án đúng và đáp án sai dự đoán KHÔNG gõ tay: do bộ quy tắc sai tính từ "tham số máy".
// Với câu có lời văn hoặc nhiều bước, tham số máy mô tả bước tính quyết định (ghi rõ ở cột ghiChu).
import type { CauHoi } from '../engine/quy-tac-sai.ts';

export interface CauSangLoc {
  id: string;
  kiNang: string;
  baiKNTT: string;
  muc: 1 | 2 | 3;
  deBai: string;
  may: CauHoi;
  donVi?: string; // đơn vị viết sau ô trả lời
  ghiChu?: string;
}

export const CAU_SANG_LOC: CauSangLoc[] = [
  // ===== PHÂN SỐ =====
  { id: 'PS-RG-1', kiNang: 'T5.PS.RUT-GON', baiKNTT: 'Bài 3', muc: 1, deBai: 'Rút gọn phân số 12/18 thành phân số tối giản.', may: { dang: 'ps_rut_gon', a: 12, b: 18 } },
  { id: 'PS-RG-2', kiNang: 'T5.PS.RUT-GON', baiKNTT: 'Bài 3', muc: 2, deBai: 'Rút gọn phân số 24/36 thành phân số tối giản.', may: { dang: 'ps_rut_gon', a: 24, b: 36 } },
  { id: 'PS-RG-3', kiNang: 'T5.PS.RUT-GON', baiKNTT: 'Bài 3', muc: 3, deBai: 'Lớp 5A có 60 bạn, trong đó 45 bạn thích đá cầu. Viết phân số tối giản chỉ số bạn thích đá cầu so với cả lớp.', may: { dang: 'ps_rut_gon', a: 45, b: 60 } },

  { id: 'PS-QD-1', kiNang: 'T5.PS.QUY-DONG-SO-SANH', baiKNTT: 'Bài 3', muc: 1, deBai: 'Điền dấu >, <, = : 3/4 … 3/8', may: { dang: 'ps_so_sanh', a: 3, b: 4, c: 3, d: 8 } },
  { id: 'PS-QD-2', kiNang: 'T5.PS.QUY-DONG-SO-SANH', baiKNTT: 'Bài 3', muc: 2, deBai: 'Tìm số thích hợp: 2/3 = …/12', may: { dang: 'ps_bang_nhau', a: 2, b: 3, m: 12 } },
  { id: 'PS-QD-3', kiNang: 'T5.PS.QUY-DONG-SO-SANH', baiKNTT: 'Bài 3', muc: 3, deBai: 'An đã đọc 5/6 cuốn truyện, Bình đọc 7/12 cuốn truyện như thế. Điền dấu >, <, = : 5/6 … 7/12', may: { dang: 'ps_so_sanh', a: 5, b: 6, c: 7, d: 12 } },

  { id: 'PS-HS-1', kiNang: 'T5.PS.THAP-PHAN-HON-SO', baiKNTT: 'Bài 4', muc: 1, deBai: 'Viết hỗn số 2 1/3 thành phân số.', may: { dang: 'hon_so_ra_ps', w: 2, a: 1, b: 3 } },
  { id: 'PS-HS-2', kiNang: 'T5.PS.THAP-PHAN-HON-SO', baiKNTT: 'Bài 4', muc: 2, deBai: 'Viết hỗn số 3 2/5 thành phân số.', may: { dang: 'hon_so_ra_ps', w: 3, a: 2, b: 5 } },
  { id: 'PS-HS-3', kiNang: 'T5.PS.THAP-PHAN-HON-SO', baiKNTT: 'Bài 7', muc: 3, deBai: 'Một sợi dây dài 4 3/10 m. Viết độ dài sợi dây dưới dạng phân số thập phân (đơn vị mét).', may: { dang: 'hon_so_ra_ps', w: 4, a: 3, b: 10 }, donVi: 'm' },

  { id: 'PS-4PT-1', kiNang: 'T5.PS.BON-PHEP-TINH', baiKNTT: 'Bài 5', muc: 1, deBai: 'Tính: 1/4 + 3/8', may: { dang: 'ps_cong_tru', a: 1, b: 4, c: 3, d: 8, phep: '+' } },
  { id: 'PS-4PT-2', kiNang: 'T5.PS.BON-PHEP-TINH', baiKNTT: 'Bài 5', muc: 2, deBai: 'Tính: 5/6 − 1/3', may: { dang: 'ps_cong_tru', a: 5, b: 6, c: 1, d: 3, phep: '-' } },
  { id: 'PS-4PT-3', kiNang: 'T5.PS.BON-PHEP-TINH', baiKNTT: 'Bài 5', muc: 3, deBai: 'Tính: 2/3 : 4/5', may: { dang: 'ps_chia', a: 2, b: 3, c: 4, d: 5 } },

  { id: 'PS-KM-1', kiNang: 'T5.PS.CONG-KHAC-MAU', baiKNTT: 'Bài 6', muc: 1, deBai: 'Tính: 1/2 + 1/3', may: { dang: 'ps_cong_tru', a: 1, b: 2, c: 1, d: 3, phep: '+' } },
  { id: 'PS-KM-2', kiNang: 'T5.PS.CONG-KHAC-MAU', baiKNTT: 'Bài 6', muc: 2, deBai: 'Tính: 2/3 + 1/4', may: { dang: 'ps_cong_tru', a: 2, b: 3, c: 1, d: 4, phep: '+' } },
  { id: 'PS-KM-3', kiNang: 'T5.PS.CONG-KHAC-MAU', baiKNTT: 'Bài 6', muc: 3, deBai: 'Tính: 3/4 − 2/5', may: { dang: 'ps_cong_tru', a: 3, b: 4, c: 2, d: 5, phep: '-' } },

  { id: 'PS-GT-1', kiNang: 'T5.PS.GIAI-TOAN', baiKNTT: 'Bài 5', muc: 1, deBai: 'Mẹ mua 3/4 kg đường, đã dùng 1/2 kg. Hỏi còn lại bao nhiêu ki-lô-gam đường?', may: { dang: 'ps_cong_tru', a: 3, b: 4, c: 1, d: 2, phep: '-' }, donVi: 'kg' },
  { id: 'PS-GT-2', kiNang: 'T5.PS.GIAI-TOAN', baiKNTT: 'Bài 9', muc: 2, deBai: 'Buổi sáng cửa hàng bán 2/5 số gạo, buổi chiều bán 1/3 số gạo. Cả hai buổi bán được mấy phần số gạo?', may: { dang: 'ps_cong_tru', a: 2, b: 5, c: 1, d: 3, phep: '+' } },
  { id: 'PS-GT-3', kiNang: 'T5.PS.GIAI-TOAN', baiKNTT: 'Bài 9', muc: 3, deBai: 'Một tấm vải dài 2/3 m được cắt thành các mảnh, mỗi mảnh dài 2/9 m. Cắt được bao nhiêu mảnh?', may: { dang: 'ps_chia', a: 2, b: 3, c: 2, d: 9 }, donVi: 'mảnh' },

  // ===== SỐ THẬP PHÂN =====
  { id: 'STP-DV-1', kiNang: 'T5.STP.DOC-VIET', baiKNTT: 'Bài 10', muc: 1, deBai: 'Viết số thập phân gồm: 3 đơn vị, 7 phần trăm.', may: { dang: 'viet_stp_tu_hang', hang: { '0': 3, '-2': 7 } } },
  { id: 'STP-DV-2', kiNang: 'T5.STP.DOC-VIET', baiKNTT: 'Bài 10', muc: 2, deBai: 'Viết số thập phân gồm: 25 đơn vị, 4 phần nghìn.', may: { dang: 'viet_stp_tu_hang', hang: { '1': 2, '0': 5, '-3': 4 } } },
  { id: 'STP-DV-3', kiNang: 'T5.STP.DOC-VIET', baiKNTT: 'Bài 10', muc: 3, deBai: 'Viết số thập phân: "không phẩy năm trăm linh tám" (0 đơn vị, 5 phần mười, 8 phần nghìn).', may: { dang: 'viet_stp_tu_hang', hang: { '-1': 5, '-3': 8 } } },

  { id: 'STP-CT-1', kiNang: 'T5.STP.CAU-TAO', baiKNTT: 'Bài 10', muc: 1, deBai: 'Chữ số 9 trong số 52,9 có giá trị là bao nhiêu?', may: { dang: 'gia_tri_chu_so', x: '52,9', chuSo: '9' } },
  { id: 'STP-CT-2', kiNang: 'T5.STP.CAU-TAO', baiKNTT: 'Bài 10', muc: 2, deBai: 'Chữ số 7 trong số 3,475 có giá trị là bao nhiêu?', may: { dang: 'gia_tri_chu_so', x: '3,475', chuSo: '7' } },
  { id: 'STP-CT-3', kiNang: 'T5.STP.CAU-TAO', baiKNTT: 'Bài 10', muc: 3, deBai: 'Chữ số 6 trong số 108,36 có giá trị là bao nhiêu?', may: { dang: 'gia_tri_chu_so', x: '108,36', chuSo: '6' } },

  { id: 'STP-SS-1', kiNang: 'T5.STP.SO-SANH', baiKNTT: 'Bài 11', muc: 1, deBai: 'Điền dấu >, <, = : 0,25 … 0,3', may: { dang: 'stp_so_sanh', x: '0,25', y: '0,3' } },
  { id: 'STP-SS-2', kiNang: 'T5.STP.SO-SANH', baiKNTT: 'Bài 11', muc: 2, deBai: 'Điền dấu >, <, = : 2,5 … 2,45', may: { dang: 'stp_so_sanh', x: '2,5', y: '2,45' } },
  { id: 'STP-SS-3', kiNang: 'T5.STP.SO-SANH', baiKNTT: 'Bài 11', muc: 3, deBai: 'Bạn Nam nhảy xa được 0,7 m, bạn Hà nhảy được 0,65 m. Điền dấu >, <, = : 0,7 … 0,65', may: { dang: 'stp_so_sanh', x: '0,7', y: '0,65' } },

  { id: 'STP-SX-1', kiNang: 'T5.STP.SAP-XEP', baiKNTT: 'Bài 11', muc: 1, deBai: 'Xếp các số theo thứ tự từ bé đến lớn: 0,5; 0,45; 0,6', may: { dang: 'stp_sap_xep', cacSo: ['0,5', '0,45', '0,6'] } },
  { id: 'STP-SX-2', kiNang: 'T5.STP.SAP-XEP', baiKNTT: 'Bài 11', muc: 2, deBai: 'Xếp các số theo thứ tự từ bé đến lớn: 3,2; 3,15; 3,09', may: { dang: 'stp_sap_xep', cacSo: ['3,2', '3,15', '3,09'] } },
  { id: 'STP-SX-3', kiNang: 'T5.STP.SAP-XEP', baiKNTT: 'Bài 11', muc: 3, deBai: 'Bốn bạn chạy 100 m hết: 1,08 phút; 1,8 phút; 1,75 phút; 1,5 phút. Xếp thời gian từ bé đến lớn.', may: { dang: 'stp_sap_xep', cacSo: ['1,08', '1,8', '1,75', '1,5'] } },

  { id: 'STP-SD-1', kiNang: 'T5.STP.SO-DO', baiKNTT: 'Bài 12', muc: 1, deBai: 'Viết số thập phân thích hợp: 3 m 5 cm = … m', may: { dang: 'so_do_ra_stp', lon: 3, donViLon: 'm', nho: 5, donViNho: 'cm' }, donVi: 'm' },
  { id: 'STP-SD-2', kiNang: 'T5.STP.SO-DO', baiKNTT: 'Bài 12', muc: 2, deBai: 'Viết số thập phân thích hợp: 4 kg 25 g = … kg', may: { dang: 'so_do_ra_stp', lon: 4, donViLon: 'kg', nho: 25, donViNho: 'g' }, donVi: 'kg' },
  { id: 'STP-SD-3', kiNang: 'T5.STP.SO-DO', baiKNTT: 'Bài 12', muc: 3, deBai: 'Một gói bánh nặng 450 g. Viết khối lượng gói bánh dưới dạng số thập phân với đơn vị ki-lô-gam.', may: { dang: 'doi_don_vi', giaTri: '450', tu: 'g', sang: 'kg' }, donVi: 'kg' },

  { id: 'STP-LT-1', kiNang: 'T5.STP.LAM-TRON', baiKNTT: 'Bài 13', muc: 1, deBai: 'Làm tròn số 3,46 đến hàng phần mười.', may: { dang: 'stp_lam_tron', x: '3,46', chuSo: 1 } },
  { id: 'STP-LT-2', kiNang: 'T5.STP.LAM-TRON', baiKNTT: 'Bài 13', muc: 2, deBai: 'Làm tròn số 12,58 đến số tự nhiên gần nhất.', may: { dang: 'stp_lam_tron', x: '12,58', chuSo: 0 } },
  { id: 'STP-LT-3', kiNang: 'T5.STP.LAM-TRON', baiKNTT: 'Bài 13', muc: 3, deBai: 'Quãng đường từ nhà Lan đến trường dài 5,678 km. Làm tròn số đó đến hàng phần trăm.', may: { dang: 'stp_lam_tron', x: '5,678', chuSo: 2 }, donVi: 'km' },

  // ===== CÁC PHÉP TÍNH VỚI SỐ THẬP PHÂN =====
  { id: 'STPPT-CT-1', kiNang: 'T5.STPPT.CONG-TRU', baiKNTT: 'Bài 19', muc: 1, deBai: 'Đặt tính rồi tính: 3,5 + 1,25', may: { dang: 'stp_cong_tru', x: '3,5', y: '1,25', phep: '+' } },
  { id: 'STPPT-CT-2', kiNang: 'T5.STPPT.CONG-TRU', baiKNTT: 'Bài 19', muc: 2, deBai: 'Đặt tính rồi tính: 15 + 2,7', may: { dang: 'stp_cong_tru', x: '15', y: '2,7', phep: '+' } },
  { id: 'STPPT-CT-3', kiNang: 'T5.STPPT.CONG-TRU', baiKNTT: 'Bài 20', muc: 3, deBai: 'Đặt tính rồi tính: 7,25 − 2,5', may: { dang: 'stp_cong_tru', x: '7,25', y: '2,5', phep: '-' } },

  { id: 'STPPT-N-1', kiNang: 'T5.STPPT.NHAN', baiKNTT: 'Bài 21', muc: 1, deBai: 'Tính: 1,2 × 3', may: { dang: 'stp_nhan', x: '1,2', y: '3' } },
  { id: 'STPPT-N-2', kiNang: 'T5.STPPT.NHAN', baiKNTT: 'Bài 21', muc: 2, deBai: 'Tính: 4,6 × 1,5', may: { dang: 'stp_nhan', x: '4,6', y: '1,5' } },
  { id: 'STPPT-N-3', kiNang: 'T5.STPPT.NHAN', baiKNTT: 'Bài 21', muc: 3, deBai: 'Tính: 2,5 × 0,12', may: { dang: 'stp_nhan', x: '2,5', y: '0,12' } },

  { id: 'STPPT-C-1', kiNang: 'T5.STPPT.CHIA', baiKNTT: 'Bài 22', muc: 1, deBai: 'Tính: 4,5 : 0,5', may: { dang: 'stp_chia', x: '4,5', y: '0,5' } },
  { id: 'STPPT-C-2', kiNang: 'T5.STPPT.CHIA', baiKNTT: 'Bài 22', muc: 2, deBai: 'Tính: 7,2 : 2,4', may: { dang: 'stp_chia', x: '7,2', y: '2,4' } },
  { id: 'STPPT-C-3', kiNang: 'T5.STPPT.CHIA', baiKNTT: 'Bài 22', muc: 3, deBai: 'Tính: 6 : 0,25', may: { dang: 'stp_chia', x: '6', y: '0,25' } },

  { id: 'STPPT-10-1', kiNang: 'T5.STPPT.NHAM-10', baiKNTT: 'Bài 23', muc: 1, deBai: 'Tính nhẩm: 2,5 × 10', may: { dang: 'stp_nhan_chia_10', x: '2,5', k: 1, phep: 'x' } },
  { id: 'STPPT-10-2', kiNang: 'T5.STPPT.NHAM-10', baiKNTT: 'Bài 23', muc: 2, deBai: 'Tính nhẩm: 0,72 × 100', may: { dang: 'stp_nhan_chia_10', x: '0,72', k: 2, phep: 'x' } },
  { id: 'STPPT-10-3', kiNang: 'T5.STPPT.NHAM-10', baiKNTT: 'Bài 23', muc: 3, deBai: 'Tính nhẩm: 34,5 : 100', may: { dang: 'stp_nhan_chia_10', x: '34,5', k: 2, phep: ':' } },

  { id: 'STPPT-TC-1', kiNang: 'T5.STPPT.TINH-CHAT', baiKNTT: 'Bài 19', muc: 1, deBai: 'Tính bằng cách thuận tiện: 2,75 + 4,6 + 7,25', may: { dang: 'bieu_thuc', bieuThuc: '2,75 + 4,6 + 7,25', thuanTien: '(2,75 + 7,25) + 4,6' }, ghiChu: 'App đoán sai ở từng bước, kể cả bước đầu, theo cả cách tính lần lượt và cách nhóm thuận tiện' },
  { id: 'STPPT-TC-2', kiNang: 'T5.STPPT.TINH-CHAT', baiKNTT: 'Bài 21', muc: 2, deBai: 'Tính bằng cách thuận tiện: 4,7 × 2,5 + 4,7 × 7,5', may: { dang: 'bieu_thuc', bieuThuc: '4,7 × 2,5 + 4,7 × 7,5', thuanTien: '4,7 × (2,5 + 7,5)' }, ghiChu: 'App đoán sai ở từng bước, kể cả bước đầu, theo cả cách tính lần lượt và cách nhóm thuận tiện' },
  { id: 'STPPT-TC-3', kiNang: 'T5.STPPT.TINH-CHAT', baiKNTT: 'Bài 21', muc: 3, deBai: 'Tính bằng cách thuận tiện: 1,25 × 3,6 × 8', may: { dang: 'bieu_thuc', bieuThuc: '1,25 × 3,6 × 8', thuanTien: '(1,25 × 8) × 3,6' }, ghiChu: 'App đoán sai ở từng bước, kể cả bước đầu, theo cả cách tính lần lượt và cách nhóm thuận tiện' },

  { id: 'STPPT-GT-1', kiNang: 'T5.STPPT.GIAI-TOAN', baiKNTT: 'Bài 24', muc: 1, deBai: 'Can thứ nhất có 2,75 l dầu, can thứ hai có 1,5 l dầu. Cả hai can có bao nhiêu lít dầu?', may: { dang: 'stp_cong_tru', x: '2,75', y: '1,5', phep: '+' }, donVi: 'l' },
  { id: 'STPPT-GT-2', kiNang: 'T5.STPPT.GIAI-TOAN', baiKNTT: 'Bài 24', muc: 2, deBai: '1 m thanh sắt nặng 2,4 kg. Hỏi 0,5 m thanh sắt đó nặng bao nhiêu ki-lô-gam?', may: { dang: 'stp_nhan', x: '2,4', y: '0,5' }, donVi: 'kg' },
  { id: 'STPPT-GT-3', kiNang: 'T5.STPPT.GIAI-TOAN', baiKNTT: 'Bài 24', muc: 3, deBai: 'Có 9 l nước mía rót đều vào các chai, mỗi chai 0,75 l. Rót được bao nhiêu chai?', may: { dang: 'stp_chia', x: '9', y: '0,75' }, donVi: 'chai' },

  // ===== TỈ SỐ, TỈ SỐ PHẦN TRĂM =====
  { id: 'TS-NB-1', kiNang: 'T5.TSPT.NHAN-BIET', baiKNTT: 'Bài 36', muc: 1, deBai: 'Viết tỉ số của 3 và 4.', may: { dang: 'ti_so', a: 3, b: 4 } },
  { id: 'TS-NB-2', kiNang: 'T5.TSPT.NHAN-BIET', baiKNTT: 'Bài 36', muc: 2, deBai: 'Lớp 5B có 12 bạn nam và 15 bạn nữ. Viết tỉ số của số bạn nữ và số bạn nam.', may: { dang: 'ti_so', a: 15, b: 12 } },
  { id: 'TS-NB-3', kiNang: 'T5.TSPT.NHAN-BIET', baiKNTT: 'Bài 36', muc: 3, deBai: 'Trong hộp có 5 viên bi xanh và 3 viên bi đỏ. Viết tỉ số của số bi xanh và số bi trong hộp.', may: { dang: 'ti_so', a: 5, b: 8 }, ghiChu: 'Phải tính tổng số bi (8) trước' },

  { id: 'TS-BD-1', kiNang: 'T5.TSPT.TI-LE-BAN-DO', baiKNTT: 'Bài 37', muc: 1, deBai: 'Bản đồ tỉ lệ 1 : 500. Đoạn thẳng 4 cm trên bản đồ ứng với độ dài thật bao nhiêu mét?', may: { dang: 'ti_le_ban_do', tiLe: 500, doDaiCm: '4', sang: 'm' }, donVi: 'm' },
  { id: 'TS-BD-2', kiNang: 'T5.TSPT.TI-LE-BAN-DO', baiKNTT: 'Bài 37', muc: 2, deBai: 'Bản đồ tỉ lệ 1 : 1 000 000. Quãng đường dài 5 cm trên bản đồ. Độ dài thật là bao nhiêu ki-lô-mét?', may: { dang: 'ti_le_ban_do', tiLe: 1000000, doDaiCm: '5', sang: 'km' }, donVi: 'km' },
  { id: 'TS-BD-3', kiNang: 'T5.TSPT.TI-LE-BAN-DO', baiKNTT: 'Bài 37', muc: 3, deBai: 'Bản đồ tỉ lệ 1 : 100 000. Đoạn đường trên bản đồ dài 2,5 cm. Độ dài thật là bao nhiêu ki-lô-mét?', may: { dang: 'ti_le_ban_do', tiLe: 100000, doDaiCm: '2,5', sang: 'km' }, donVi: 'km' },

  { id: 'TS-THT-1', kiNang: 'T5.TSPT.TONG-HIEU-TI', baiKNTT: 'Bài 38', muc: 1, deBai: 'Tổng của hai số là 60. Tỉ số của số bé và số lớn là 2/3. Tìm số bé.', may: { dang: 'tong_ti', tong: 60, m: 2, n: 3, hoi: 'be' } },
  { id: 'TS-THT-2', kiNang: 'T5.TSPT.TONG-HIEU-TI', baiKNTT: 'Bài 39', muc: 2, deBai: 'Hiệu của hai số là 20. Tỉ số của số bé và số lớn là 2/3. Tìm số lớn.', may: { dang: 'hieu_ti', hieu: 20, m: 2, n: 3, hoi: 'lon' } },
  { id: 'TS-THT-3', kiNang: 'T5.TSPT.TONG-HIEU-TI', baiKNTT: 'Bài 38', muc: 3, deBai: 'Hai lớp thu được 120 kg giấy vụn. Số giấy lớp 5A bằng 3/5 số giấy lớp 5B. Hỏi lớp 5B thu được bao nhiêu ki-lô-gam?', may: { dang: 'tong_ti', tong: 120, m: 3, n: 5, hoi: 'lon' }, donVi: 'kg' },

  { id: 'TS-PT-1', kiNang: 'T5.TSPT.TINH-TI-SO-PT', baiKNTT: 'Bài 40', muc: 1, deBai: 'Tìm tỉ số phần trăm của 15 và 60.', may: { dang: 'ti_so_pt', a: '15', b: '60' } },
  { id: 'TS-PT-2', kiNang: 'T5.TSPT.TINH-TI-SO-PT', baiKNTT: 'Bài 40', muc: 2, deBai: 'Tìm tỉ số phần trăm của 18 và 24.', may: { dang: 'ti_so_pt', a: '18', b: '24' } },
  { id: 'TS-PT-3', kiNang: 'T5.TSPT.TINH-TI-SO-PT', baiKNTT: 'Bài 40', muc: 3, deBai: 'Lớp 5C có 40 bạn, 14 bạn được khen thưởng. Số bạn được khen thưởng chiếm bao nhiêu phần trăm số bạn cả lớp?', may: { dang: 'ti_so_pt', a: '14', b: '40' } },

  { id: 'TS-GT-1', kiNang: 'T5.TSPT.GIA-TRI-PT', baiKNTT: 'Bài 41', muc: 1, deBai: 'Tìm 20% của 150.', may: { dang: 'pt_cua_mot_so', n: '150', p: '20', kieu: 'cua' } },
  { id: 'TS-GT-2', kiNang: 'T5.TSPT.GIA-TRI-PT', baiKNTT: 'Bài 41', muc: 2, deBai: 'Một vườn có 80 cây, trong đó 15% là cây cam. Vườn có bao nhiêu cây cam?', may: { dang: 'pt_cua_mot_so', n: '80', p: '15', kieu: 'cua' }, donVi: 'cây' },
  { id: 'TS-GT-3', kiNang: 'T5.TSPT.GIA-TRI-PT', baiKNTT: 'Bài 41', muc: 3, deBai: 'Một chiếc cặp giá 200 000 đồng. Cửa hàng giảm giá 10%, tuần sau lại tăng 10% so với giá đã giảm. Giá chiếc cặp lúc sau là bao nhiêu đồng?', may: { dang: 'pt_hai_lan', n: '200000', p: '10', thuTu: 'giam-tang' }, donVi: 'đồng' },

  { id: 'TS-MT-1', kiNang: 'T5.TSPT.MAY-TINH', baiKNTT: 'Bài 42', muc: 1, deBai: 'Dùng máy tính cầm tay, tìm tỉ số phần trăm của 45 và 120.', may: { dang: 'ti_so_pt', a: '45', b: '120' } },
  { id: 'TS-MT-2', kiNang: 'T5.TSPT.MAY-TINH', baiKNTT: 'Bài 43', muc: 2, deBai: 'Dùng máy tính cầm tay, tìm 12% của 2 500.', may: { dang: 'pt_cua_mot_so', n: '2500', p: '12', kieu: 'cua' } },
  { id: 'TS-MT-3', kiNang: 'T5.TSPT.MAY-TINH', baiKNTT: 'Bài 43', muc: 3, deBai: 'Một trường có 1 250 học sinh. Năm nay số học sinh tăng 8%. Dùng máy tính cầm tay, tính số học sinh năm nay.', may: { dang: 'pt_cua_mot_so', n: '1250', p: '8', kieu: 'tang' }, donVi: 'học sinh' },
];
