# Đọc trang nhập liệu của file mẫu thành JSON (giống SheetJS sheet_to_json với defval ''), để kiểm thử bộ nạp.
import json, sys
from openpyxl import load_workbook
ra = {}
for f, trang in [('templates/Mau-nap-tinh-huong-sai.xlsx', ['Tình huống sai', 'Lỗi sai thực tế']), ('templates/Mau-nap-cau-hoi.xlsx', ['Câu hỏi']), ('templates/72-cau-sang-loc-lop5.xlsx', ['Câu hỏi'])]:
    wb = load_workbook(f, data_only=True)
    for t in trang:
        ws = wb[t]
        hd = [c.value for c in ws[1]]
        dongs = []
        for r in ws.iter_rows(min_row=2, values_only=True):
            if all(v in (None, '') for v in r):
                continue
            dongs.append({h: ('' if v is None else str(v)) for h, v in zip(hd, r)})
        ra[f'{f.split("/")[1]}|{t}'] = dongs
json.dump(ra, open('data/doc-excel.json', 'w', encoding='utf-8'), ensure_ascii=False)
print({k: len(v) for k, v in ra.items()})
wb = load_workbook('templates/72-cau-sang-loc-lop5.xlsx', data_only=True)
print([c.value for c in wb['Tổng hợp'][26]])
