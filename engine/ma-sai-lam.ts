// Danh mục mã sai lầm mà bộ quy tắc biết.
// - 17 mã "co-san": đã có trong bảng v2.misconceptions của OPEN-EDU (nội dung chép nguyên văn).
// - 10 mã "de-xuat": app tự dùng; chỉ gửi sang OPEN-EDU sau khi thầy/cô thêm vào v2.misconceptions.

export type TrangThaiMa = 'co-san' | 'de-xuat';
export interface MaSaiLam {
  ma: string;
  trangThai: TrangThaiMa;
  moTa: string; // cho giáo viên
  goiYHS: string; // một câu gợi ý ngắn cho học sinh
  kiNang: string; // kĩ năng OPEN-EDU gắn với mã
}

export const MA_SAI_LAM: MaSaiLam[] = [
  // ---- 17 mã có sẵn trên OPEN-EDU ----
  { ma: 'CONG-TU-CONG-MAU', trangThai: 'co-san', kiNang: 'T4.PSPT.CONG-TRU', moTa: 'Cộng (trừ) tử số với tử số, mẫu số với mẫu số.', goiYHS: 'Cộng hai phân số: đưa về cùng mẫu số, rồi chỉ cộng tử số, giữ nguyên mẫu số nhé!' },
  { ma: 'KHONG-QUY-DONG', trangThai: 'co-san', kiNang: 'T4.PS.SO-SANH', moTa: 'So sánh hoặc cộng, trừ hai phân số khác mẫu mà không quy đồng (chỉ nhìn tử số).', goiYHS: 'Hai phân số khác mẫu thì quy đồng mẫu số trước rồi mới so sánh, cộng, trừ nhé!' },
  { ma: 'QUY-DONG-CHI-NHAN-MAU', trangThai: 'co-san', kiNang: 'T4.PS.QUY-DONG', moTa: 'Khi quy đồng chỉ nhân mẫu số, quên nhân tử số với cùng số đó.', goiYHS: 'Mẫu số nhân với số nào thì tử số cũng nhân với số đó em nhé!' },
  { ma: 'CONG-CUNG-SO-TU-MAU', trangThai: 'co-san', kiNang: 'T4.PS.TINH-CHAT', moTa: 'Nghĩ rằng cộng (hoặc trừ) cùng một số vào tử và mẫu thì được phân số bằng nó.', goiYHS: 'Chỉ khi NHÂN hoặc CHIA cả tử và mẫu với cùng một số thì phân số mới không đổi nhé!' },
  { ma: 'PS-MAU-LON-HON-LON-HON', trangThai: 'co-san', kiNang: 'T4.PS.SO-SANH', moTa: 'Nghĩ phân số có mẫu số lớn hơn thì lớn hơn (thật ra cùng tử số, mẫu lớn hơn thì phân số bé hơn).', goiYHS: 'Chia cái bánh thành càng nhiều phần thì mỗi phần càng nhỏ đó em!' },
  { ma: 'RUT-GON-CHUA-TOI-GIAN', trangThai: 'co-san', kiNang: 'T4.PS.RUT-GON', moTa: 'Rút gọn chưa hết: phân số kết quả vẫn còn rút gọn được.', goiYHS: 'Rút gọn xong, em thử xem tử và mẫu còn cùng chia hết cho số nào nữa không nhé!' },
  { ma: 'CHIA-PS-KHONG-DAO', trangThai: 'co-san', kiNang: 'T4.PSPT.NHAN-CHIA', moTa: 'Chia hai phân số nhưng nhân với phân số thứ hai (không đảo ngược), hoặc đảo nhầm phân số thứ nhất.', goiYHS: 'Chia cho một phân số là nhân với phân số đảo ngược của phân số THỨ HAI nhé!' },
  { ma: 'SO-SANH-STP-THEO-DO-DAI', trangThai: 'co-san', kiNang: 'T5.STP.SO-SANH', moTa: 'So sánh số thập phân theo độ dài phần thập phân như số tự nhiên (nghĩ 0,25 > 0,3 vì 25 > 3).', goiYHS: 'So sánh từng hàng từ trái sang phải: hàng phần mười trước, rồi mới tới hàng phần trăm nhé!' },
  { ma: 'STP-KHONG-THANG-DAU-PHAY', trangThai: 'co-san', kiNang: 'T5.STPPT.CONG-TRU', moTa: 'Đặt tính cộng, trừ số thập phân không thẳng dấu phẩy (thẳng chữ số cuối).', goiYHS: 'Đặt các dấu phẩy thẳng cột với nhau rồi mới tính em nhé!' },
  { ma: 'STP-NHAN-SAI-DAU-PHAY', trangThai: 'co-san', kiNang: 'T5.STPPT.NHAN', moTa: 'Đặt dấu phẩy ở tích sai (đếm sai tổng số chữ số ở phần thập phân của các thừa số).', goiYHS: 'Đếm xem hai thừa số có tất cả mấy chữ số ở phần thập phân, rồi tách ở tích bấy nhiêu chữ số nhé!' },
  { ma: 'NHAN-10-THEM-0-STP', trangThai: 'co-san', kiNang: 'T5.STPPT.NHAM-10', moTa: 'Nhân số thập phân với 10, 100… bằng cách viết thêm chữ số 0 vào cuối (thay vì dời dấu phẩy).', goiYHS: 'Nhân với 10, 100 thì dời dấu phẩy sang phải 1, 2 chữ số em nhé!' },
  { ma: 'DOI-DON-VI-SAI-HE-SO', trangThai: 'co-san', kiNang: 'T4.DL.CHUYEN-DOI', moTa: 'Đổi đơn vị đo dùng sai hệ số (vd 1 tạ = 10 kg, 3 m 5 cm = 3,5 m).', goiYHS: 'Em viết lại bảng đơn vị đo và nhớ mỗi đơn vị gấp bao nhiêu lần đơn vị liền sau nhé!' },
  { ma: 'PHAN-TRAM-CONG-THANG', trangThai: 'co-san', kiNang: 'T5.TSPT.GIA-TRI-PT', moTa: 'Cộng/trừ trực tiếp số phần trăm với số đã cho (vd 20% của 150 = 170 hoặc 130).', goiYHS: 'Tìm 20% của 150 là lấy 150 chia 100 rồi nhân 20 em nhé!' },
  { ma: 'PHAN-TRAM-QUEN-NHAN-100', trangThai: 'co-san', kiNang: 'T5.TSPT.TINH-TI-SO-PT', moTa: 'Tính thương của hai số nhưng quên nhân với 100 để ra tỉ số phần trăm.', goiYHS: 'Tìm thương rồi nhân với 100 và viết thêm kí hiệu % nhé!' },
  { ma: 'TONG-HIEU-NHAM-SO', trangThai: 'co-san', kiNang: 'T4.GQ.BA-BUOC', moTa: 'Bài toán tổng – hiệu: lấy (tổng + hiệu) : 2 nhưng gán kết quả cho số bé, hoặc quên chia 2.', goiYHS: '(Tổng + hiệu) : 2 là số LỚN, (tổng − hiệu) : 2 là số BÉ — em thử lại xem tổng có đúng không nhé!' },
  { ma: 'GIA-TRI-CHU-SO-NHAM-HANG', trangThai: 'co-san', kiNang: 'T4.STN.GIA-TRI-CHU-SO', moTa: 'Nhầm giá trị của chữ số với chính chữ số đó, hoặc xác định sai hàng.', goiYHS: 'Chữ số đứng ở hàng nào thì có giá trị theo hàng đó, em đếm hàng từ phải sang trái nhé!' },
  { ma: 'LAM-TRON-CAT-BO', trangThai: 'co-san', kiNang: 'T4.STN.LAM-TRON', moTa: 'Làm tròn bằng cách bỏ bớt chữ số phía sau, không xét chữ số liền sau (≥ 5 thì làm tròn lên).', goiYHS: 'Nhìn chữ số ngay bên phải: từ 5 trở lên thì làm tròn lên nhé!' },

  // ---- 10 mã đề xuất (chưa có trên OPEN-EDU) ----
  { ma: 'HON-SO-DOI-SAI', trangThai: 'de-xuat', kiNang: 'T5.PS.THAP-PHAN-HON-SO', moTa: 'Đổi hỗn số ra phân số sai: cộng phần nguyên vào tử số, hoặc nhân phần nguyên với tử số rồi cộng mẫu số.', goiYHS: 'Phần nguyên nhân với mẫu số, cộng thêm tử số; mẫu số giữ nguyên nhé!' },
  { ma: 'STP-CHIA-QUEN-DOI-PHAY', trangThai: 'de-xuat', kiNang: 'T5.STPPT.CHIA', moTa: 'Chia cho số thập phân: bỏ dấu phẩy ở số chia nhưng không dời dấu phẩy ở số bị chia tương ứng.', goiYHS: 'Số chia bỏ dấu phẩy, dời sang phải mấy chữ số thì số bị chia cũng dời bấy nhiêu chữ số nhé!' },
  { ma: 'STP-THUONG-SAI-DAU-PHAY', trangThai: 'de-xuat', kiNang: 'T5.STPPT.CHIA', moTa: 'Đặt sai dấu phẩy ở thương (kết quả gấp hoặc kém 10, 100 lần), hoặc dời dấu phẩy sai chiều khi chia nhẩm cho 10, 100…', goiYHS: 'Ước lượng trước xem thương khoảng bao nhiêu; chia cho 10 thì dời dấu phẩy sang TRÁI nhé!' },
  { ma: 'STP-LAM-TRON-SAI-HANG', trangThai: 'de-xuat', kiNang: 'T5.STP.LAM-TRON', moTa: 'Làm tròn đến sai hàng (giữ nhiều hơn hoặc ít hơn số chữ số thập phân đề yêu cầu).', goiYHS: 'Gạch chân hàng cần làm tròn trước, rồi mới nhìn chữ số ngay bên phải nhé!' },
  { ma: 'TI-SO-DAO-THU-TU', trangThai: 'de-xuat', kiNang: 'T5.TSPT.NHAN-BIET', moTa: 'Viết tỉ số ngược thứ tự (b : a thay vì a : b), hoặc gán kết quả cho nhầm số.', goiYHS: 'Tỉ số của a và b: a viết trước (trên gạch ngang), b viết sau (dưới gạch ngang) nhé!' },
  { ma: 'TONG-TI-QUEN-TONG-PHAN', trangThai: 'de-xuat', kiNang: 'T5.TSPT.TONG-HIEU-TI', moTa: 'Bài toán tổng (hiệu) – tỉ: nhầm tổng số phần với hiệu số phần, hoặc chia cho số phần của một số thay cho tổng (hiệu) số phần.', goiYHS: 'Vẽ sơ đồ đoạn thẳng rồi đếm: bài tổng thì cộng số phần, bài hiệu thì trừ số phần nhé!' },
  { ma: 'TI-LE-BD-QUEN-DOI-DV', trangThai: 'de-xuat', kiNang: 'T5.TSPT.TI-LE-BAN-DO', moTa: 'Dùng tỉ lệ bản đồ nhưng quên đổi đơn vị, hoặc đổi sai từ xăng-ti-mét sang mét, ki-lô-mét.', goiYHS: 'Nhân với tỉ lệ ra số xăng-ti-mét trước, rồi mới đổi sang mét hoặc ki-lô-mét nhé!' },
  { ma: 'STP-TACH-PHAN-NGUYEN', trangThai: 'de-xuat', kiNang: 'T5.STPPT.CONG-TRU', moTa: 'Tính riêng phần nguyên và phần thập phân như hai số tự nhiên, không nhớ sang phần nguyên (vd 2,75 + 7,25 = 9,100; 1,25 × 8 = 8,200).', goiYHS: '100 phần trăm là 1 đơn vị đó em! Phần thập phân đủ 1 đơn vị thì nhớ sang phần nguyên nhé.' },
  { ma: 'PT-KHAC-CO-SO', trangThai: 'de-xuat', kiNang: 'T5.TSPT.GIA-TRI-PT', moTa: 'Nhầm số được coi là 100%: nghĩ giảm rồi tăng cùng một số phần trăm thì về số cũ, hoặc lấy ngược thương khi tính tỉ số phần trăm.', goiYHS: 'Đề hỏi "so với số nào" thì số đó là 100%. Sau mỗi lần tăng hay giảm, 100% là số mới nhé!' },
  { ma: 'PT-CHI-TIM-PHAN-TANG-GIAM', trangThai: 'de-xuat', kiNang: 'T5.TSPT.GIA-TRI-PT', moTa: 'Bài tăng, giảm phần trăm: chỉ tìm phần tăng thêm hoặc phần giảm đi, quên cộng vào (trừ khỏi) số ban đầu (vd 150 tăng 20% → trả lời 30).', goiYHS: 'Tìm xong phần tăng (giảm), em nhớ cộng vào (trừ khỏi) số ban đầu nhé!' },
];

export const MA_CO_SAN = new Set(MA_SAI_LAM.filter((m) => m.trangThai === 'co-san').map((m) => m.ma));
export const timMa = (ma: string) => MA_SAI_LAM.find((m) => m.ma === ma);
