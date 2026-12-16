# Tạo file Excel để giáo viên duyệt bản song ngữ: templates/Duyet-song-ngu.xlsx
import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation

tv = json.load(open("data/song-ngu/tu-vung.json", encoding="utf-8"))
ch = json.load(open("data/song-ngu/cau-hoi-en.json", encoding="utf-8"))["cau"]
gy = json.load(open("data/song-ngu/goi-y-en.json", encoding="utf-8"))["goiY"]


F = "Arial"; head = PatternFill("solid", fgColor="1F4E79"); nhap = PatternFill("solid", fgColor="FFF2CC")
mong = Side(style="thin", color="BFBFBF"); vien = Border(left=mong, right=mong, top=mong, bottom=mong)
wb = Workbook()

def to(ws, cot, dong, rong):
    ws.append(cot)
    for c in ws[1]:
        c.font = Font(name=F, bold=True, color="FFFFFF"); c.fill = head
        c.alignment = Alignment(wrap_text=True, vertical="center")
    for r in dong:
        ws.append(r)
    for i, w in enumerate(rong, 1):
        ws.column_dimensions[chr(64 + i)].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.font = Font(name=F); c.alignment = Alignment(wrap_text=True, vertical="top"); c.border = vien
    ws.freeze_panes = "A2"
    n = ws.max_row
    dv = DataValidation(type="list", formula1='"Đồng ý,Sửa,Bỏ"', allow_blank=True)
    ws.add_data_validation(dv)
    cd = chr(64 + len(cot) - 1); cs = chr(64 + len(cot))
    dv.add(f"{cd}2:{cd}{n}")
    for r in range(2, n + 1):
        ws[f"{cd}{r}"].fill = nhap; ws[f"{cs}{r}"].fill = nhap

hd = wb.active; hd.title = "Hướng dẫn"
for dong in [
    ["Duyệt bản song ngữ Anh–Việt cho app Hỗ trợ học toán"],
    [""],
    ["Chỉ điền vào hai cột tô vàng ở mỗi trang: 'Duyệt' (chọn Đồng ý / Sửa / Bỏ) và 'Đề xuất sửa'."],
    ["Trang 'Thuật ngữ': 83 từ. Cột 'Đối chiếu sách' cho biết cụm tiếng Anh xuất hiện bao nhiêu lần trong sách Bennett, Burton & Nelson (2012); số 0 là cách nói thông dụng không có trong sách, cần xem kĩ."],
    ["Trang 'Đề tiếng Anh': 72 câu sàng lọc. Quy ước: dấu chấm thập phân (0.25), dấu ÷ cho phép chia, tách nghìn bằng dấu cách (1 250)."],
    ["Trang 'Gợi ý tiếng Anh': 27 gợi ý khi em làm sai, tối đa 150 ký tự."],
    ["Ví dụ một dòng đã điền: Duyệt = Sửa; Đề xuất sửa = 'Find the missing number' → 'Fill in the missing number'."],
    ["Nộp lại file này; app chỉ cho học sinh thấy những dòng 'Đồng ý'."],
]:
    hd.append(dong)
hd["A1"].font = Font(name=F, bold=True, size=14)
for r in range(2, hd.max_row + 1):
    hd[f"A{r}"].font = Font(name=F); hd[f"A{r}"].alignment = Alignment(wrap_text=True)
hd.column_dimensions["A"].width = 110

ten_cd = {k: v["vi"] for k, v in tv["chuDe"].items()}
to(wb.create_sheet("Thuật ngữ"),
   ["Mã", "Chủ đề", "Tiếng Việt", "Tiếng Anh", "Ví dụ tiếng Việt", "Ví dụ tiếng Anh", "Đối chiếu sách (số lần)", "Duyệt", "Đề xuất sửa"],
   [[t["ma"], ten_cd[t["chuDe"]], t["vi"], t["en"], t["viDuVi"], t["viDuEn"], t["doiChieuSach"]["soLanXuatHien"], None, None] for t in tv["tu"]],
   [9, 16, 26, 28, 36, 40, 14, 11, 30])
to(wb.create_sheet("Đề tiếng Anh"),
   ["Mã câu", "Đề tiếng Việt", "Đề tiếng Anh", "Đơn vị (EN)", "Duyệt", "Đề xuất sửa"],
   [[c["ma"], c["vi"], c["en"], c["donViEn"], None, None] for c in ch],
   [13, 50, 55, 12, 11, 35])
mv = {l.split("|")[0]: l.split("|")[1] for l in open("/tmp/ma_goi_y.txt", encoding="utf-8").read().splitlines() if "|" in l}
to(wb.create_sheet("Gợi ý tiếng Anh"),
   ["Mã sai lầm", "Gợi ý tiếng Việt", "Gợi ý tiếng Anh", "Số ký tự", "Duyệt", "Đề xuất sửa"],
   [[g["ma"], mv.get(g["ma"], ""), g["en"], len(g["en"]), None, None] for g in gy],
   [28, 50, 55, 10, 11, 35])
wb.save("templates/Duyet-song-ngu.xlsx")
print("ok")
