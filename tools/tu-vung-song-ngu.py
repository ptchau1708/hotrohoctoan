# Bảng thuật ngữ Toán lớp 5 Anh–Việt cho app "Hỗ trợ học toán".
# Thuật ngữ tiếng Anh được đối chiếu với sách: Bennett, Burton & Nelson (2012),
# Mathematics for Elementary Teachers: A Conceptual Approach, 9th ed., McGraw-Hill.
# Câu ví dụ tiếng Anh do nhóm soạn, không chép từ sách.
# Chạy: python3 tools/tu-vung-song-ngu.py <file-text-cua-sach> <file-muc-luc-tra-cuu>
import json, re, sys

CHU_DE = {
    "chung": ("Từ dùng chung", "General words", []),
    "PS": ("Phân số", "Fractions", ["T5.PS", "T4.PS", "T4.PSPT"]),
    "STP": ("Số thập phân", "Decimals", ["T5.STP"]),
    "STPPT": ("Phép tính với số thập phân", "Operations with decimals", ["T5.STPPT"]),
    "TSPT": ("Tỉ số và tỉ số phần trăm", "Ratio and percent", ["T5.TSPT"]),
    "DL": ("Đo lường", "Measurement", ["T5.DL", "T4.DL"]),
}

# (chủ đề, tiếng Việt, tiếng Anh, cụm cần tìm trong sách, câu ví dụ tiếng Anh, câu ví dụ tiếng Việt)
TU = [
    ("chung", "tính", "calculate", "calculate", "Calculate 3.5 + 1.25.", "Tính 3,5 + 1,25."),
    ("chung", "tính nhẩm", "mental calculation (mental math)", "mental calculation", "Use mental math: 2.5 × 10.", "Tính nhẩm: 2,5 × 10."),
    ("chung", "đặt tính rồi tính", "write it in columns, then calculate", "line up the decimal", "Write it in columns, then calculate.", "Đặt tính rồi tính."),
    ("chung", "tổng", "sum", "sum", "The sum of 2 and 3 is 5.", "Tổng của 2 và 3 là 5."),
    ("chung", "hiệu", "difference", "difference", "The difference of 7 and 4 is 3.", "Hiệu của 7 và 4 là 3."),
    ("chung", "tích", "product", "product", "The product of 4 and 5 is 20.", "Tích của 4 và 5 là 20."),
    ("chung", "thương", "quotient", "quotient", "The quotient of 12 and 3 is 4.", "Thương của 12 và 3 là 4."),
    ("chung", "số hạng", "addend", "addend", "In 2 + 3, the addends are 2 and 3.", "Trong 2 + 3, các số hạng là 2 và 3."),
    ("chung", "thừa số", "factor", "factor", "In 4 × 5, the factors are 4 and 5.", "Trong 4 × 5, các thừa số là 4 và 5."),
    ("chung", "số bị chia", "dividend", "dividend", "In 12 ÷ 3, the dividend is 12.", "Trong 12 : 3, số bị chia là 12."),
    ("chung", "số chia", "divisor", "divisor", "In 12 ÷ 3, the divisor is 3.", "Trong 12 : 3, số chia là 3."),
    ("chung", "lớn hơn", "greater than", "greater than", "5 is greater than 3.", "5 lớn hơn 3."),
    ("chung", "bé hơn", "less than", "less than", "3 is less than 5.", "3 bé hơn 5."),
    ("chung", "bằng", "equal to", "equal to", "4/8 is equal to 1/2.", "4/8 bằng 1/2."),
    ("chung", "xếp theo thứ tự từ bé đến lớn", "order from least to greatest", "least to greatest", "Order from least to greatest.", "Xếp theo thứ tự từ bé đến lớn."),
    ("chung", "tính bằng cách thuận tiện", "calculate in a convenient way", "compatible numbers", "Calculate in a convenient way: 2.75 + 4.6 + 7.25.", "Tính bằng cách thuận tiện: 2,75 + 4,6 + 7,25."),
    ("chung", "tính chất giao hoán", "commutative property", "commutative property", "2.75 + 7.25 = 7.25 + 2.75 (commutative property).", "2,75 + 7,25 = 7,25 + 2,75 (tính chất giao hoán)."),
    ("chung", "tính chất kết hợp", "associative property", "associative property", "(2.75 + 7.25) + 4.6 uses the associative property.", "(2,75 + 7,25) + 4,6 dùng tính chất kết hợp."),
    ("chung", "nhân một số với một tổng", "distributive property", "distributive property", "4.7 × 2.5 + 4.7 × 7.5 = 4.7 × (2.5 + 7.5).", "4,7 × 2,5 + 4,7 × 7,5 = 4,7 × (2,5 + 7,5)."),
    ("chung", "ước lượng", "estimate", "estimate", "Estimate first: 6 ÷ 0.25 is about 24.", "Ước lượng trước: 6 : 0,25 khoảng 24."),
    ("chung", "bài toán có lời văn", "word problem", "word problem", "Read the word problem twice.", "Đọc bài toán có lời văn hai lần."),
    ("PS", "phân số", "fraction", "fraction", "3/4 is a fraction.", "3/4 là một phân số."),
    ("PS", "tử số", "numerator", "numerator", "In 3/4, the numerator is 3.", "Trong 3/4, tử số là 3."),
    ("PS", "mẫu số", "denominator", "denominator", "In 3/4, the denominator is 4.", "Trong 3/4, mẫu số là 4."),
    ("PS", "phân số bằng nhau", "equivalent fractions", "equivalent fraction", "2/3 and 8/12 are equivalent fractions.", "2/3 và 8/12 là hai phân số bằng nhau."),
    ("PS", "rút gọn phân số", "simplify a fraction", "simplest form", "Simplify 12/18.", "Rút gọn phân số 12/18."),
    ("PS", "phân số tối giản", "fraction in simplest form", "simplest form", "2/3 is in simplest form.", "2/3 là phân số tối giản."),
    ("PS", "quy đồng mẫu số", "find a common denominator", "common denominator", "Find a common denominator for 1/2 and 1/3.", "Quy đồng mẫu số 1/2 và 1/3."),
    ("PS", "mẫu số chung", "common denominator", "common denominator", "6 is a common denominator of 1/2 and 1/3.", "6 là mẫu số chung của 1/2 và 1/3."),
    ("PS", "hỗn số", "mixed number", "mixed number", "2 1/3 is a mixed number.", "2 1/3 là một hỗn số."),
    ("PS", "phần nguyên", "whole-number part", "whole number part", "In 2 1/3, the whole-number part is 2.", "Trong 2 1/3, phần nguyên là 2."),
    ("PS", "phân số thập phân", "decimal fraction", "decimal fraction", "43/10 is a decimal fraction.", "43/10 là một phân số thập phân."),
    ("PS", "phân số đảo ngược", "reciprocal", "reciprocal", "The reciprocal of 4/5 is 5/4.", "Phân số đảo ngược của 4/5 là 5/4."),
    ("STP", "số thập phân", "decimal", "decimal", "0.25 is a decimal.", "0,25 là một số thập phân."),
    ("STP", "dấu phẩy (thập phân)", "decimal point", "decimal point", "In English we write 0.25 with a decimal point.", "Tiếng Việt viết 0,25 với dấu phẩy."),
    ("STP", "hàng", "place", "place value", "Each digit has a place.", "Mỗi chữ số đứng ở một hàng."),
    ("STP", "giá trị theo vị trí (giá trị của chữ số)", "place value", "place value", "The place value of 9 in 52.9 is 0.9.", "Chữ số 9 trong 52,9 có giá trị 0,9."),
    ("STP", "chữ số", "digit", "digit", "52.9 has three digits.", "52,9 có ba chữ số."),
    ("STP", "hàng đơn vị", "units place (ones place)", "units place", "In 3.07, 3 is in the ones place.", "Trong 3,07, chữ số 3 ở hàng đơn vị."),
    ("STP", "hàng phần mười", "tenths place", "tenths", "In 3.46, 4 is in the tenths place.", "Trong 3,46, chữ số 4 ở hàng phần mười."),
    ("STP", "hàng phần trăm", "hundredths place", "hundredths", "In 3.46, 6 is in the hundredths place.", "Trong 3,46, chữ số 6 ở hàng phần trăm."),
    ("STP", "hàng phần nghìn", "thousandths place", "thousandths", "In 0.508, 8 is in the thousandths place.", "Trong 0,508, chữ số 8 ở hàng phần nghìn."),
    ("STP", "phần thập phân", "decimal part", "decimal part", "The decimal part of 3.46 is 0.46.", "Phần thập phân của 3,46 là 0,46."),
    ("STP", "làm tròn", "round", "round", "Round 3.46 to the nearest tenth.", "Làm tròn 3,46 đến hàng phần mười."),
    ("STP", "làm tròn đến hàng phần mười", "round to the nearest tenth", "nearest tenth", "3.46 rounded to the nearest tenth is 3.5.", "3,46 làm tròn đến hàng phần mười là 3,5."),
    ("STP", "làm tròn đến số tự nhiên gần nhất", "round to the nearest whole number", "nearest whole number", "12.58 rounded to the nearest whole number is 13.", "12,58 làm tròn đến số tự nhiên gần nhất là 13."),
    ("STP", "so sánh", "compare", "compare", "Compare 0.25 and 0.3.", "So sánh 0,25 và 0,3."),
    ("STP", "số tự nhiên", "whole number", "whole number", "13 is a whole number.", "13 là một số tự nhiên."),
    ("STPPT", "cộng", "add", "addend", "Add 3.5 and 1.25.", "Cộng 3,5 và 1,25."),
    ("STPPT", "trừ", "subtract", "subtract", "Subtract 2.5 from 7.25.", "Lấy 7,25 trừ 2,5."),
    ("STPPT", "nhân", "multiply", "multiply", "Multiply 1.2 by 3.", "Nhân 1,2 với 3."),
    ("STPPT", "chia", "divide", "divide", "Divide 4.5 by 0.5.", "Chia 4,5 cho 0,5."),
    ("STPPT", "thẳng cột dấu phẩy", "line up the decimal points", "line up the decimal", "Line up the decimal points before you add.", "Đặt các dấu phẩy thẳng cột rồi mới cộng."),
    ("STPPT", "dời dấu phẩy sang phải", "move the decimal point to the right", "decimal point", "To multiply by 10, move the decimal point one place to the right.", "Nhân với 10: dời dấu phẩy sang phải một chữ số."),
    ("STPPT", "dời dấu phẩy sang trái", "move the decimal point to the left", "decimal point", "To divide by 100, move the decimal point two places to the left.", "Chia cho 100: dời dấu phẩy sang trái hai chữ số."),
    ("STPPT", "nhớ (sang hàng bên trái)", "regroup (carry)", "regroup", "100 hundredths make 1 one, so regroup.", "100 phần trăm là 1 đơn vị, nhớ sang hàng đơn vị."),
    ("TSPT", "tỉ số", "ratio", "ratio", "The ratio of 3 to 4 is 3 : 4 or 3/4.", "Tỉ số của 3 và 4 là 3 : 4 hay 3/4."),
    ("TSPT", "tỉ số phần trăm", "percent", "percent", "The percent of 15 out of 60 is 25%.", "Tỉ số phần trăm của 15 và 60 là 25%."),
    ("TSPT", "phần trăm (%)", "percent (%)", "percent", "20% means 20 out of 100.", "20% nghĩa là 20 phần trong 100 phần."),
    ("TSPT", "tìm 20% của 150", "find 20% of 150", "percent of", "Find 20% of 150.", "Tìm 20% của 150."),
    ("TSPT", "tăng … %", "increase by … %", "percent increase", "The price increases by 10%.", "Giá tăng 10%."),
    ("TSPT", "giảm … %", "decrease by … %", "percent decrease", "The price decreases by 10%.", "Giá giảm 10%."),
    ("TSPT", "giảm giá", "discount", "discount", "The shop gives a 10% discount.", "Cửa hàng giảm giá 10%."),
    ("TSPT", "tỉ lệ bản đồ", "scale (map scale)", "scale drawing", "The map scale is 1 : 500.", "Bản đồ tỉ lệ 1 : 500."),
    ("TSPT", "độ dài thật", "actual length", "actual", "4 cm on the map is 20 m in actual length.", "4 cm trên bản đồ ứng với 20 m độ dài thật."),
    ("TSPT", "số bé / số lớn", "smaller number / greater number", "greater number", "Find the smaller number.", "Tìm số bé."),
    ("TSPT", "sơ đồ đoạn thẳng", "bar model (tape diagram)", "bar model", "Draw a bar model with 2 parts and 3 parts.", "Vẽ sơ đồ đoạn thẳng gồm 2 phần và 3 phần."),
    ("TSPT", "máy tính cầm tay", "calculator", "calculator", "Use a calculator to find 12% of 2 500.", "Dùng máy tính cầm tay, tìm 12% của 2 500."),
    ("DL", "đơn vị đo", "unit of measurement", "unit of measure", "Kilogram is a unit of measurement.", "Ki-lô-gam là một đơn vị đo."),
    ("DL", "bảng đơn vị đo", "metric conversion table", "metric", "Use the metric table: 1 m = 100 cm.", "Dùng bảng đơn vị đo: 1 m = 100 cm."),
    ("DL", "đổi đơn vị", "convert units", "convert", "Convert 450 g to kilograms.", "Đổi 450 g ra ki-lô-gam."),
    ("DL", "mét, xăng-ti-mét, ki-lô-mét", "meter, centimeter, kilometer", "centimeter", "3 m 5 cm = 3.05 m.", "3 m 5 cm = 3,05 m."),
    ("DL", "ki-lô-gam, gam", "kilogram, gram", "kilogram", "4 kg 25 g = 4.025 kg.", "4 kg 25 g = 4,025 kg."),
    ("DL", "lít, mi-li-lít", "liter, milliliter", "liter", "The can holds 2.75 l of oil.", "Can chứa 2,75 l dầu."),
    ("DL", "khối lượng", "mass (weight)", "mass", "The mass of the pack is 0.45 kg.", "Khối lượng gói bánh là 0,45 kg."),
    ("DL", "thể tích", "volume", "volume", "The volume of the stone is 250 cm³.", "Thể tích viên đá là 250 cm³."),
    ("DL", "xăng-ti-mét khối", "cubic centimeter", "cubic centimeter", "1 ml is 1 cubic centimeter.", "1 ml bằng 1 xăng-ti-mét khối."),
    ("DL", "hình hộp chữ nhật", "rectangular prism", "rectangular prism", "A box is a rectangular prism.", "Cái hộp có dạng hình hộp chữ nhật."),
    ("DL", "hình lập phương", "cube", "cube", "A dice is a cube.", "Con xúc xắc có dạng hình lập phương."),
    ("DL", "diện tích", "area", "area", "The area of the rectangle is 32 cm².", "Diện tích hình chữ nhật là 32 cm²."),
    ("DL", "chu vi", "perimeter", "perimeter", "The perimeter of the rectangle is 24 cm.", "Chu vi hình chữ nhật là 24 cm."),
    ("DL", "hình tròn, chu vi hình tròn", "circle, circumference", "circumference", "The circumference of a circle is about 3.14 × diameter.", "Chu vi hình tròn bằng khoảng 3,14 × đường kính."),
    ("DL", "bán kính, đường kính", "radius, diameter", "radius", "The diameter is twice the radius.", "Đường kính gấp đôi bán kính."),
]

QUY_UOC = [
    {"noiDung": "Dấu thập phân", "vi": "0,25 (dấu phẩy)", "en": "0.25 (decimal point)"},
    {"noiDung": "Tách nhóm ba chữ số", "vi": "1 250; 200 000 (dấu cách)", "en": "1 250; 200 000 (app dùng dấu cách, không dùng dấu phẩy để tránh nhầm với dấu thập phân)"},
    {"noiDung": "Phép chia", "vi": "12 : 3", "en": "12 ÷ 3"},
    {"noiDung": "Tỉ số", "vi": "3 : 4 hoặc 3/4", "en": "3 : 4 or 3/4 (read: 3 to 4)"},
    {"noiDung": "Hỗn số", "vi": "2 1/3 (đọc: hai và một phần ba)", "en": "2 1/3 (read: two and one third)"},
    {"noiDung": "Lít", "vi": "l", "en": "L hoặc l (app giữ l như SGK)"},
]


def main():
    sach = open(sys.argv[1], encoding="utf-8").read().lower()
    mucluc = open(sys.argv[2], encoding="utf-8").read().lower()
    ra, thieu = [], []
    for i, (cd, vi, en, tim, vd_en, vd_vi) in enumerate(TU, 1):
        n = len(re.findall(re.escape(tim.lower()), sach))
        trong_muc_luc = tim.lower() in mucluc
        if n == 0:
            thieu.append(en)
        ra.append({
            "ma": f"TV-{i:03d}", "chuDe": cd, "kiNang": CHU_DE[cd][2],
            "vi": vi, "en": en, "viDuEn": vd_en, "viDuVi": vd_vi,
            "doiChieuSach": {"cumTim": tim, "soLanXuatHien": n, "coTrongMucTraCuu": trong_muc_luc,
                             "ghiChu": None if n else "Không có trong sách; là cách nói thông dụng trong sách giáo khoa tiếng Anh tiểu học, cần giáo viên tiếng Anh duyệt."},
            "trangThai": "cho-duyet",
        })
    out = {
        "nguon": "Thuật ngữ tiếng Anh đối chiếu với Bennett, A. B., Burton, L. J., & Nelson, L. T. (2012). Mathematics for Elementary Teachers: A Conceptual Approach (9th ed.). McGraw-Hill. ISBN 978-0-07-351957-9. Câu ví dụ do nhóm soạn.",
        "chuDe": {k: {"vi": v[0], "en": v[1], "kiNang": v[2]} for k, v in CHU_DE.items()},
        "quyUoc": QUY_UOC,
        "tu": ra,
    }
    json.dump(out, open("data/song-ngu/tu-vung.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("so tu:", len(ra), "| khong thay trong sach:", thieu)
    for t in ra:
        if t["doiChieuSach"]["soLanXuatHien"] < 3:
            print("  it gap:", t["en"], t["doiChieuSach"])


if __name__ == "__main__":
    main()
