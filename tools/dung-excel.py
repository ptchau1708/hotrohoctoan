# Dựng các file mẫu nạp Excel cho app "Hỗ trợ học toán" từ data/mau-nap-meta.json
#   templates/Mau-nap-tinh-huong-sai.xlsx  (Tình huống sai & hướng dẫn hỗ trợ + Lỗi sai thực tế)
#   templates/Mau-nap-cau-hoi.xlsx         (Câu hỏi, có dạng bài máy để app tự đoán đáp án sai)
#   templates/72-cau-sang-loc-lop5.xlsx    (72 câu sàng lọc đã điền sẵn theo đúng mẫu câu hỏi)
import json, os, sys
from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = json.load(open(os.path.join(GOC, 'data/mau-nap-meta.json'), encoding='utf-8'))
KN = json.load(open(os.path.join(GOC, 'data/openedu_skills.json'), encoding='utf-8'))
RA = os.path.join(GOC, 'templates')
os.makedirs(RA, exist_ok=True)

F = 'Arial'
font = lambda **k: Font(name=F, size=k.pop('size', 10), **k)
fill = lambda c: PatternFill('solid', start_color=c, end_color=c)
NEN_BAT_BUOC, NEN_TUY_CHON, NEN_O_DIEN, NEN_VI_DU, NEN_TIEU_DE = fill('F8CBAD'), fill('D9E1F2'), fill('FFF8DC'), fill('E7E6E6'), fill('1F4E79')
VIEN = Border(*(Side(style='thin', color='BFBFBF'),) * 4)
SO_DONG_DIEN = 300
KN24 = sorted({c['kiNang'] for c in META['cauSangLoc']})


def tieu_de_trang(ws, chu, cot_cuoi):
    ws['A1'] = chu
    ws['A1'].font = font(size=14, bold=True, color='FFFFFF')
    ws['A1'].fill = NEN_TIEU_DE
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=cot_cuoi)
    ws.row_dimensions[1].height = 26


# ---------------- trang danh mục ----------------
def them_danh_muc(wb, co_dang_khac=True):
    # Kĩ năng
    ws = wb.create_sheet('DM Kĩ năng')
    ws.append(['Mã kĩ năng', 'Lớp', 'Chủ đề', 'Tên ngắn', 'Thuộc 24 kĩ năng app làm trước'])
    for k in KN:
        ws.append([k['code'], k['grade'], k['topic'], k['short'], 'Có' if k['code'] in KN24 else ''])
    dinh_dang_bang(ws, [26, 6, 34, 34, 16])
    wb.defined_names['DS_KiNang'] = DefinedName('DS_KiNang', attr_text=f"'DM Kĩ năng'!$A$2:$A${len(KN) + 1}")

    # Mã sai lầm
    ws = wb.create_sheet('DM Mã sai lầm')
    ws.append(['Mã sai lầm', 'Trạng thái', 'Kĩ năng gắn', 'Mô tả (cho giáo viên)', 'Gợi ý ngắn cho học sinh'])
    for m in META['maSaiLam']:
        ws.append([m['ma'], 'Có trên OPEN-EDU' if m['trangThai'] == 'co-san' else 'Đề xuất (app dùng, chờ thêm vào OPEN-EDU)', m['kiNang'], m['moTa'], m['goiYHS']])
    n = len(META['maSaiLam'])
    ws.cell(row=n + 3, column=1, value='Mã mới do thầy/cô đặt sẽ được thêm vào danh sách này sau khi tổ chuyên môn duyệt.').font = font(italic=True)
    dinh_dang_bang(ws, [28, 22, 24, 60, 50], n + 1)
    wb.defined_names['DS_MaSai'] = DefinedName('DS_MaSai', attr_text=f"'DM Mã sai lầm'!$A$2:$A${n + 1}")

    # Dạng bài máy
    ws = wb.create_sheet('Dạng bài máy')
    ws.append(['Dạng bài máy', 'Tên dạng', 'Tham số cần ghi', 'Ví dụ đề', 'Ví dụ cột "Tham số máy"'])
    for d in META['dangBai']:
        ws.append([d['ma'], d['ten'], d['truong'], d['viDuDe'], d['viDuThamSo']])
    if co_dang_khac:
        ws.append(['khac', 'Dạng khác (app chưa tự giải được)', '—', '—', '—'])
    n = ws.max_row
    ghi = [
        'Cách ghi: tên=giá trị, cách nhau bằng dấu chấm phẩy. Số thập phân dùng dấu phẩy (3,5).',
        'nguyen = số tự nhiên; stp = số (có thể thập phân); chuoi = chữ (đơn vị đo: km, m, dm, cm, mm, tấn, tạ, yến, kg, hg, dag, g, km², ha, m², dm², cm², m³, dm³, cm³).',
        'Danh sách số (sắp xếp) cách nhau bằng dấu |   ·   Các hàng: hàng:chữ số, vd 0:3 | -2:7 (0 = đơn vị, -1 = phần mười, -2 = phần trăm, 1 = chục).',
        'Khi có dạng bài máy, app tự tính đáp án đúng để soát lỗi gõ nhầm và tự đoán các đáp án sai kèm mã sai lầm.',
    ]
    for i, g in enumerate(ghi):
        ws.cell(row=n + 2 + i, column=1, value=g).font = font(italic=True)
    dinh_dang_bang(ws, [20, 40, 52, 30, 40], n)
    wb.defined_names['DS_DangBai'] = DefinedName('DS_DangBai', attr_text=f"'Dạng bài máy'!$A$2:$A${n}")

    # Danh sách khác
    ws = wb.create_sheet('DM Khác')
    ws.append(['Đồ dùng (học liệu ảo)', 'Bài KNTT Toán 5', 'Kiểu câu', 'Nạp?'])
    dai = max(len(META['doDung']), 75)
    for i in range(dai):
        ws.append([
            META['doDung'][i] if i < len(META['doDung']) else None,
            f'Bài {i + 1}' if i < 75 else None,
            META['kieuCau'][i] if i < len(META['kieuCau']) else None,
            META['giaTriNap'][i] if i < len(META['giaTriNap']) else None,
        ])
    dinh_dang_bang(ws, [26, 16, 16, 10])
    wb.defined_names['DS_DoDung'] = DefinedName('DS_DoDung', attr_text=f"'DM Khác'!$A$2:$A${len(META['doDung']) + 1}")
    wb.defined_names['DS_Bai'] = DefinedName('DS_Bai', attr_text="'DM Khác'!$B$2:$B$76")


def dinh_dang_bang(ws, rong, dong_cuoi=None):
    dong_cuoi = dong_cuoi or ws.max_row
    for j, w in enumerate(rong, 1):
        ws.column_dimensions[get_column_letter(j)].width = w
        c = ws.cell(row=1, column=j)
        c.font = font(bold=True, color='FFFFFF')
        c.fill = NEN_TIEU_DE
        c.alignment = Alignment(wrap_text=True, vertical='center')
    for r in ws.iter_rows(min_row=2, max_row=dong_cuoi, max_col=len(rong)):
        for c in r:
            c.font = font()
            c.alignment = Alignment(wrap_text=True, vertical='top')
            c.border = VIEN
    ws.freeze_panes = 'B2'
    ws.auto_filter.ref = f'A1:{get_column_letter(len(rong))}{dong_cuoi}'


# ---------------- trang nhập liệu ----------------
def trang_nhap(wb, ten, cot, dong_mau, kiem_tra, dong_dien=SO_DONG_DIEN):
    ws = wb.create_sheet(ten)
    for j, c in enumerate(cot, 1):
        o = ws.cell(row=1, column=j, value=c['tieuDe'])
        o.font = font(bold=True)
        o.fill = NEN_BAT_BUOC if c['batBuoc'] else NEN_TUY_CHON
        o.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center')
        o.border = VIEN
        if c['giaiThich']:
            o.comment = Comment(c['giaiThich'], 'Hỗ trợ học toán', width=260, height=110)
        ws.column_dimensions[get_column_letter(j)].width = c['rong']
    ws.row_dimensions[1].height = 48
    so_mau = len(dong_mau)
    so_cot = {'muc', 'soHS'}
    for d in dong_mau:
        ws.append([(int(d[c['khoa']]) if c['khoa'] in so_cot and str(d.get(c['khoa'], '')).isdigit() else d.get(c['khoa'], '')) for c in cot])
    cuoi = 1 + max(dong_dien, so_mau)
    for r in range(2, cuoi + 1):
        vi_du = r - 2 < so_mau and dong_mau[r - 2].get('nap') == 'Ví dụ'
        for j in range(1, len(cot) + 1):
            o = ws.cell(row=r, column=j)
            o.font = font(italic=vi_du, color='595959' if vi_du else '000000')
            o.fill = NEN_VI_DU if vi_du else NEN_O_DIEN
            o.alignment = Alignment(wrap_text=True, vertical='top')
            o.border = VIEN
            if cot[j - 1]['khoa'] not in ('muc', 'soHS'):
                o.number_format = '@'  # giữ nguyên cách gõ: 0,50 không bị Excel đổi thành 0.5
    ws.freeze_panes = 'C2'
    khoa = {c['khoa']: get_column_letter(j) for j, c in enumerate(cot, 1)}
    for k, dv in kiem_tra.items():
        if k in khoa:
            dv.add(f'{khoa[k]}2:{khoa[k]}{cuoi}')
            ws.add_data_validation(dv)
    return ws


def ds(cong_thuc, cho_phep_khac=False, thong_bao=None):
    dv = DataValidation(type='list', formula1=cong_thuc, allow_blank=True)
    dv.showErrorMessage = True
    if cho_phep_khac:
        dv.errorStyle = 'information'
        dv.error = thong_bao or 'Giá trị chưa có trong danh sách. Nếu là mã mới, bấm OK để giữ.'
    else:
        dv.error = 'Chọn một giá trị trong danh sách.'
    dv.errorTitle = 'Hỗ trợ học toán'
    return dv


def so_nguyen(a, b):
    dv = DataValidation(type='whole', operator='between', formula1=str(a), formula2=str(b), allow_blank=True)
    dv.showErrorMessage = True
    dv.error = f'Nhập số tự nhiên từ {a} đến {b}.'
    return dv


def do_dai_toi_da(n):
    dv = DataValidation(type='textLength', operator='lessThanOrEqual', formula1=str(n), allow_blank=True)
    dv.showErrorMessage = True
    dv.errorStyle = 'warning'
    dv.error = f'Gợi ý nên ngắn, tối đa {n} kí tự.'
    return dv


def trang_huong_dan(wb, tieu_de, muc):
    ws = wb.active
    ws.title = 'Hướng dẫn'
    ws.column_dimensions['A'].width = 4
    ws.column_dimensions['B'].width = 120
    tieu_de_trang(ws, tieu_de, 2)
    r = 3
    for dau, dong in muc:
        ws.cell(row=r, column=1, value=dau).font = font(size=11, bold=True, color='1F4E79')
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2)
        r += 1
        for d in dong:
            if isinstance(d, tuple):  # ô màu chú thích
                ws.cell(row=r, column=1).fill = d[0]
                ws.cell(row=r, column=1).border = VIEN
                d = d[1]
            c = ws.cell(row=r, column=2, value=d)
            c.font = font(size=11)
            c.alignment = Alignment(wrap_text=True, vertical='top')
            r += 1
        r += 1
    ws.sheet_view.showGridLines = False


CHU_THICH = [
    (NEN_BAT_BUOC, 'Tiêu đề màu cam: cột bắt buộc (có dấu *).'),
    (NEN_TUY_CHON, 'Tiêu đề màu xanh: cột không bắt buộc, điền càng đủ app hỗ trợ càng tốt.'),
    (NEN_O_DIEN, 'Ô màu vàng nhạt: ô thầy/cô điền. Di chuột vào tiêu đề cột để xem giải thích.'),
    (NEN_VI_DU, 'Dòng xám chữ nghiêng: dòng VÍ DỤ (cột "Nạp?" = Ví dụ), app bỏ qua khi nạp. Có thể giữ lại để tham khảo.'),
]
QUY_TAC_CHUNG = [
    'Mỗi dòng là một bản ghi. Không gộp ô, không thêm hoặc đổi tên cột, không đổi tên trang.',
    'Cột "Nạp?": chọn "Có" để nạp; "Không" để tạm giữ dòng mà chưa nạp; "Ví dụ" cho dòng mẫu.',
    'Số thập phân viết bằng dấu phẩy: 1,06 (không viết 1.06). Phân số viết 3/4. Hỗn số viết 2 1/3.',
    'Mã kĩ năng, mã sai lầm, dạng bài, đồ dùng: chọn trong danh sách thả xuống (lấy từ các trang "DM …").',
    'TUYỆT ĐỐI không ghi tên học sinh, số điện thoại, địa chỉ. App sẽ cảnh báo nếu thấy chữ giống họ tên người.',
]
CACH_NAP = [
    'Vào app Hỗ trợ học toán → Giáo viên → Ngân hàng → "Nạp từ file Excel" → chọn file này.',
    'App kiểm tra từng dòng và hiện bảng kết quả theo SỐ DÒNG EXCEL: LỖI (đỏ) phải sửa mới nạp được; CẢNH BÁO (vàng) vẫn nạp được nhưng nên xem lại.',
    'Còn một lỗi là cả file chưa được ghi. Sửa trong Excel rồi nạp lại — không sợ nạp trùng: câu hỏi cùng mã câu, hoặc tình huống cùng mã sai lầm và cùng ví dụ, sẽ cập nhật bản cũ thay vì thêm bản mới.',
    'Sau khi nạp, mọi dòng mới ở trạng thái "Chờ duyệt". Tổ trưởng (hoặc thầy/cô được giao) bấm Duyệt thì học sinh mới thấy.',
]


# ======================= FILE 1: TÌNH HUỐNG SAI + LỖI SAI THỰC TẾ =======================
def file_tinh_huong():
    wb = Workbook()
    trang_huong_dan(wb, 'MẪU NẠP TÌNH HUỐNG SAI & HƯỚNG DẪN HỖ TRỢ — app Hỗ trợ học toán (lớp 5, KNTT)', [
        ('Dùng file này để làm gì?', [
            'Trang "Tình huống sai": thầy/cô thêm một kiểu sai mới học sinh hay mắc, hoặc thêm cách hỗ trợ mới cho kiểu sai đã có. Mỗi dòng = một tình huống + 4 bước hỗ trợ.',
            'Trang "Lỗi sai thực tế": sổ ghi nhanh những câu trả lời sai thầy/cô gặp trên lớp (chưa cần biết là sai lầm gì). App gom lại để tổ chuyên môn biến thành tình huống mới.',
        ]),
        ('App áp dụng tình huống thầy/cô nạp như thế nào?', [
            '1. Mỗi tình huống gắn với một MÃ SAI LẦM. Mọi câu hỏi trong app có đáp án sai mang mã đó (câu thầy/cô soạn hoặc câu app tự đoán) đều dùng chung tình huống này.',
            '2. Khi học sinh trả lời trùng một "Đáp án sai học sinh viết", app hiện ngay "Gợi ý ngắn cho học sinh" (không nói đáp án).',
            '3. Nếu em vẫn sai, app mở 4 bước hỗ trợ: Nhắc lại → Đồ dùng/hình vẽ → Làm mẫu cùng em → Em tự làm. Đồ dùng chọn trong danh sách sẽ mở đúng đồ dùng ảo.',
            '4. "Câu hỏi phân biệt" giúp app chắc chắn em mắc đúng sai lầm này trước khi giao bài bù; "Gợi ý cho giáo viên" hiện ở bảng điều khiển khi nhiều em cùng mắc.',
            '5. Một mã sai lầm có thể có nhiều dòng (nhiều cách hỗ trợ). App luân phiên dùng các cách khác nhau nếu em sai lại.',
        ]),
        ('Mã sai lầm mới', [
            'Có thể dùng 25 mã trong trang "DM Mã sai lầm" (17 mã có trên OPEN-EDU, 8 mã app đề xuất) hoặc tự đặt mã mới.',
            'Mã mới: CHỮ IN HOA không dấu, số và dấu gạch nối, 3–60 kí tự, vd THUONG-THIEU-SO-0. Phải điền thêm "Tên ngắn" và "Mô tả sai lầm".',
            'Mã mới dùng ngay trong app sau khi được duyệt. Chỉ khi quản trị OPEN-EDU thêm mã vào OPEN-EDU, kết quả mới ghi sang hồ sơ học tập OPEN-EDU.',
        ]),
        ('Chú thích màu', CHU_THICH),
        ('Quy tắc chung', QUY_TAC_CHUNG),
        ('Cách nạp vào app', CACH_NAP),
    ])
    vi_du_th = [
        {'nap': 'Ví dụ', 'ma': 'SO-SANH-STP-THEO-DO-DAI', 'kiNang': 'T5.STP.SO-SANH', 'kiNangGoc': 'T5.STP.CAU-TAO', 'bai': 'Bài 11', 'dang': 'stp_so_sanh',
         'viDu': 'Điền dấu >, <, = : 0,25 … 0,3', 'dapAnDung': '<', 'dapAnSai': '>',
         'dauHieu': 'Em nói "25 lớn hơn 3 nên 0,25 lớn hơn".', 'cauPhanBiet': '0,5 và 0,50 số nào lớn hơn? (Nếu em chọn 0,50 là đúng sai lầm này.)',
         'goiYHS': 'So sánh hàng phần mười trước nhé: 2 phần mười và 3 phần mười, bên nào nhiều hơn?',
         'b1': 'So sánh số thập phân: phần nguyên trước, rồi hàng phần mười, rồi hàng phần trăm — từ trái sang phải.',
         'b2': 'Tô 0,25 và 0,3 trên hai lưới 10×10 ô: 25 ô và 30 ô. Phần nào được tô nhiều hơn?', 'doDung': 'Lưới 10×10 ô vuông',
         'b3': 'Viết 0,3 thành 0,30. So sánh 0,25 và 0,30: 25 phần trăm < 30 phần trăm, vậy 0,25 < 0,3.',
         'b4': '0,4 … 0,38 (>); 1,7 … 1,65 (>); 0,09 … 0,1 (<)',
         'goiYGV': 'Cho nhóm xếp thẻ số lên bảng hàng; nhấn mạnh: viết thêm chữ số 0 ở cuối phần thập phân thì số không đổi.',
         'nguon': 'Mô tả mã trên OPEN-EDU', 'nguoiSoan': '(tên thầy/cô)'},
        {'nap': 'Ví dụ', 'ma': 'THUONG-THIEU-SO-0', 'ten': 'Thương thiếu chữ số 0',
         'moTa': 'Chia số thập phân cho số tự nhiên: hạ một chữ số mà chưa chia được thì không viết 0 vào thương (vd 4,24 : 4 = 1,6 thay vì 1,06).',
         'kiNang': 'T5.STPPT.CHIA', 'kiNangGoc': 'T3.PT.CHIA-1-CS', 'bai': 'Bài 22', 'dang': 'khac',
         'viDu': 'Đặt tính rồi tính: 4,24 : 4', 'dapAnDung': '1,06', 'dapAnSai': '1,6',
         'dauHieu': 'Hạ 2 xuống, 2 không chia được cho 4 nhưng em hạ tiếp 4 luôn.', 'cauPhanBiet': 'Tính 8,16 : 8 (đúng 1,02; nếu em ra 1,2 là cùng sai lầm).',
         'goiYHS': 'Mỗi lần hạ một chữ số mà chưa chia được thì viết 0 vào thương rồi mới hạ tiếp nhé!',
         'b1': 'Trong phép chia, mỗi lần hạ một chữ số thì thương có thêm một chữ số — kể cả chữ số 0.',
         'b2': 'Chia 4 đồng 2 hào 4 xu cho 4 bạn: mỗi bạn 1 đồng; 2 hào không đủ chia 4 bạn → mỗi bạn 0 hào; đổi 2 hào thành 20 xu, cộng 4 xu là 24 xu → mỗi bạn 6 xu.', 'doDung': 'Tiền giấy ảo',
         'b3': '4,24 : 4 → 4 : 4 = 1, viết dấu phẩy; hạ 2: 2 : 4 được 0, viết 0; hạ 4: 24 : 4 = 6. Kết quả 1,06.',
         'b4': '6,18 : 6 (1,03); 9,45 : 9 (1,05); 3,21 : 3 (1,07)',
         'goiYGV': 'Cho em ước lượng trước: 4,24 : 4 khoảng 1, nên 1,6 là quá lớn.', 'nguon': 'Giáo viên quan sát trên lớp', 'nguoiSoan': '(tên thầy/cô)'},
    ]
    trang_nhap(wb, 'Tình huống sai', META['cot']['tinhHuong'], vi_du_th, {
        'nap': ds('"Có,Không,Ví dụ"'), 'ma': ds('=DS_MaSai', True), 'kiNang': ds('=DS_KiNang'), 'kiNangGoc': ds('=DS_KiNang'),
        'bai': ds('=DS_Bai'), 'dang': ds('=DS_DangBai'), 'doDung': ds('=DS_DoDung', True, 'Đồ dùng chưa có trong app, sẽ hiện như chữ.'),
        'goiYHS': do_dai_toi_da(150),
    })
    vi_du_lt = [
        {'nap': 'Ví dụ', 'ngay': '09/12/2026', 'lop': '5A2', 'maCau': 'STPPT-C-1', 'kiNang': 'T5.STPPT.CHIA', 'deBai': '4,5 : 0,5', 'dapAnDung': '9',
         'traLoi': '0,9', 'soHS': '4', 'giaiThich': 'Em bỏ dấu phẩy ở 0,5 thành 5 rồi lấy 4,5 chia cho 5.', 'maDoan': 'STP-CHIA-QUEN-DOI-PHAY'},
        {'nap': 'Ví dụ', 'ngay': '09/12/2026', 'lop': '5A2', 'deBai': 'Viết 3/4 dưới dạng số thập phân', 'dapAnDung': '0,75',
         'traLoi': '3,4', 'soHS': '2', 'giaiThich': 'Em viết tử số, dấu phẩy rồi mẫu số.', 'ghiChu': 'Chưa có mã phù hợp — nhờ tổ chuyên môn xem.'},
    ]
    trang_nhap(wb, 'Lỗi sai thực tế', META['cot']['loiThucTe'], vi_du_lt, {
        'nap': ds('"Có,Không,Ví dụ"'), 'kiNang': ds('=DS_KiNang'), 'maDoan': ds('=DS_MaSai', True, 'Mã chưa có trong ngân hàng: dòng sẽ vào hàng chờ "lỗi chưa có mã".'),
        'soHS': so_nguyen(1, 60),
    }, dong_dien=500)
    them_danh_muc(wb)
    p = os.path.join(RA, 'Mau-nap-tinh-huong-sai.xlsx')
    wb.save(p)
    return p


# ======================= FILE 2 + 3: CÂU HỎI =======================
HD_CAU_HOI = [
    ('Dùng file này để làm gì?', [
        'Thêm câu hỏi vào app (câu sàng lọc, câu luyện tập, câu kiểm tra nhanh). Mỗi dòng là một câu.',
        'Nếu chọn "Dạng bài máy" và ghi "Tham số máy", app TỰ TÍNH đáp án đúng (để bắt lỗi gõ nhầm) và TỰ ĐOÁN các đáp án sai học sinh hay viết, kèm mã sai lầm. Thầy/cô không phải soạn đáp án sai.',
        'Câu không thuộc dạng nào (bài nhiều bước, hình học…) vẫn nạp được: để trống dạng bài máy, tự ghi tối đa 3 đáp án sai và mã sai lầm của từng đáp án.',
    ]),
    ('Kiểu câu', [
        'Điền đáp án: em gõ đáp án. App chấp nhận cách viết tương đương (0,5 = 0,50; 5/6 = 10/12; riêng câu rút gọn phân số phải tối giản).',
        'Trắc nghiệm: app lấy đáp án đúng + các đáp án sai (thầy/cô ghi hoặc app đoán) làm phương án, trộn thứ tự.',
        'Điền dấu: câu so sánh (>, <, =). Sắp xếp: em kéo thả các số. Hai kiểu này dùng với dạng bài máy so sánh / sắp xếp.',
    ]),
    ('Gửi sang OPEN-EDU', [
        'Khi bật ghi hồ sơ, câu trả lời của em được gửi sang OPEN-EDU theo mã kĩ năng. Chỉ các mã sai lầm "Có trên OPEN-EDU" được gửi kèm; mã đề xuất và mã mới chỉ dùng trong app.',
    ]),
    ('Chú thích màu', CHU_THICH),
    ('Quy tắc chung', QUY_TAC_CHUNG),
    ('Cách nạp vào app', [c.replace('Ngân hàng', 'Câu hỏi') for c in CACH_NAP]),
]
KIEM_TRA_CAU = lambda: {
    'nap': ds('"Có,Không,Ví dụ"'), 'kiNang': ds('=DS_KiNang'), 'bai': ds('=DS_Bai'), 'muc': so_nguyen(1, 3),
    'kieu': ds('"Điền đáp án,Trắc nghiệm,Điền dấu,Sắp xếp"'), 'dang': ds('=DS_DangBai'),
    'ma1': ds('=DS_MaSai', True), 'ma2': ds('=DS_MaSai', True), 'ma3': ds('=DS_MaSai', True),
}


def file_cau_hoi():
    wb = Workbook()
    trang_huong_dan(wb, 'MẪU NẠP CÂU HỎI — app Hỗ trợ học toán (lớp 5, KNTT)', HD_CAU_HOI)
    vi_du = [
        {'nap': 'Ví dụ', 'ma': 'STP-SS-9', 'kiNang': 'T5.STP.SO-SANH', 'bai': 'Bài 11', 'muc': '2', 'deBai': 'Điền dấu >, <, = : 4,7 … 4,65',
         'kieu': 'Điền dấu', 'dapAnDung': '>', 'dang': 'stp_so_sanh', 'thamSo': 'x=4,7; y=4,65', 'ghiChu': 'App tự đoán: em chọn "<" là mắc SO-SANH-STP-THEO-DO-DAI'},
        {'nap': 'Ví dụ', 'ma': 'TS-GT-9', 'kiNang': 'T5.TSPT.GIA-TRI-PT', 'bai': 'Bài 41', 'muc': '1', 'deBai': 'Tìm 25% của 240 kg.', 'donVi': 'kg',
         'kieu': 'Trắc nghiệm', 'dapAnDung': '60', 'sai1': '265', 'ma1': 'PHAN-TRAM-CONG-THANG', 'sai2': '215', 'ma2': 'PHAN-TRAM-CONG-THANG',
         'ghiChu': 'Không dùng dạng bài máy: thầy/cô tự ghi đáp án sai'},
    ]
    trang_nhap(wb, 'Câu hỏi', META['cot']['cauHoi'], vi_du, KIEM_TRA_CAU())
    them_danh_muc(wb, co_dang_khac=False)
    p = os.path.join(RA, 'Mau-nap-cau-hoi.xlsx')
    wb.save(p)
    return p


def file_72_cau():
    wb = Workbook()
    trang_huong_dan(wb, '72 CÂU SÀNG LỌC LỚP 5 (BẢN NHÁP) — app Hỗ trợ học toán', [
        ('File này là gì?', [
            '72 câu sàng lọc: 24 kĩ năng OPEN-EDU lớp 5 × 3 câu (Mức 1 nhận biết, Mức 2 kết nối, Mức 3 vận dụng), bám SGK Toán 5 Kết nối tri thức.',
            'File dùng ĐÚNG mẫu nạp câu hỏi: thầy/cô sửa đề, đổi số, thêm câu rồi nạp thẳng vào app.',
            'Đáp án đúng và đáp án sai dự đoán do bộ quy tắc sai của app tự tính từ cột "Tham số máy" — xem trang "Đáp án sai app tự đoán". Nếu đổi số trong đề, nhớ đổi cả tham số máy.',
            'Câu có ghi chú "Tham số máy là bước cuối": đề nhiều bước, app chỉ đoán sai ở bước tính cuối.',
        ]),
        ('Cần thầy/cô duyệt', [
            'Lời văn đề bài, mức độ, số liệu có phù hợp học sinh lớp mình không.',
            'Đáp án sai dự đoán nào ít gặp thực tế thì đánh dấu ở cột Ghi chú; đáp án sai thực tế chưa có thì ghi vào sổ "Lỗi sai thực tế".',
        ]),
        ('Chú thích màu', CHU_THICH),
        ('Quy tắc chung', QUY_TAC_CHUNG),
    ])
    ws = trang_nhap(wb, 'Câu hỏi', META['cot']['cauHoi'], META['cauSangLoc'], KIEM_TRA_CAU(), dong_dien=200)
    # trang đáp án sai dự đoán
    ws2 = wb.create_sheet('Đáp án sai app tự đoán')
    ws2.append(['Mã câu', 'Kĩ năng', 'Đề bài', 'Đáp án đúng', 'Đáp án sai dự đoán', 'Mã sai lầm', 'Cũng khớp mã', 'Học sinh đã làm gì', 'Mã có trên OPEN-EDU?'])
    for c in META['cauSangLoc']:
        for d in c['duDoan']:
            ws2.append([c['ma'], c['kiNang'], c['deBai'], c['dapAnDung'], d['dapAn'], d['ma'], d['maKhac'], d['ghiChu'], 'Có' if d['trangThai'] == 'co-san' else 'Đề xuất'])
    so_du_doan = ws2.max_row - 1
    dinh_dang_bang(ws2, [12, 24, 48, 14, 18, 28, 26, 46, 12])
    for r in ws2.iter_rows(min_row=2, min_col=4, max_col=5):
        for c in r:
            c.number_format = '@'
    # trang tổng hợp (công thức đếm)
    ws3 = wb.create_sheet('Tổng hợp', 1)
    ws3.append(['Kĩ năng', 'Tên ngắn', 'Số câu', 'Số đáp án sai dự đoán', 'Trong đó theo mã có trên OPEN-EDU'])
    ten = {k['code']: k['short'] for k in KN}
    for i, k in enumerate(KN24, 2):
        ws3.append([k, ten.get(k, ''),
                    f"=COUNTIF('Câu hỏi'!$C$2:$C$201,A{i})",
                    f"=COUNTIF('Đáp án sai app tự đoán'!$B$2:$B${so_du_doan + 1},A{i})",
                    f"=COUNTIFS('Đáp án sai app tự đoán'!$B$2:$B${so_du_doan + 1},A{i},'Đáp án sai app tự đoán'!$I$2:$I${so_du_doan + 1},\"Có\")"])
    t = len(KN24) + 2
    ws3.append(['Tổng', '', f'=SUM(C2:C{t - 1})', f'=SUM(D2:D{t - 1})', f'=SUM(E2:E{t - 1})'])
    dinh_dang_bang(ws3, [26, 34, 10, 22, 26], t)
    for c in ws3[t]:
        c.font = font(bold=True)
    them_danh_muc(wb, co_dang_khac=False)
    p = os.path.join(RA, '72-cau-sang-loc-lop5.xlsx')
    wb.save(p)
    return p


if __name__ == '__main__':
    for p in (file_tinh_huong(), file_cau_hoi(), file_72_cau()):
        print(p)
