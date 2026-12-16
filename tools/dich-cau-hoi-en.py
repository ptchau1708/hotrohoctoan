# Bản tiếng Anh của 72 câu sàng lọc và 27 gợi ý cho học sinh — bản nháp, CHỜ GIÁO VIÊN DUYỆT.
# Quy ước: dấu chấm thập phân (0.25), dấu ÷ cho phép chia, tách nghìn bằng dấu cách (1 250).
# Chạy: python3 tools/dich-cau-hoi-en.py  → data/song-ngu/cau-hoi-en.json, data/song-ngu/goi-y-en.json
import json, re

CAU = {
 "PS-RG-1": "Simplify the fraction 12/18 to simplest form.",
 "PS-RG-2": "Simplify the fraction 24/36 to simplest form.",
 "PS-RG-3": "Class 5A has 60 students. 45 of them like shuttlecock kicking. Write a fraction in simplest form for the students who like shuttlecock kicking out of the whole class.",
 "PS-QD-1": "Write >, < or = : 3/4 … 3/8",
 "PS-QD-2": "Find the missing number: 2/3 = …/12",
 "PS-QD-3": "An has read 5/6 of a storybook. Binh has read 7/12 of the same storybook. Write >, < or = : 5/6 … 7/12",
 "PS-HS-1": "Write the mixed number 2 1/3 as a fraction.",
 "PS-HS-2": "Write the mixed number 3 2/5 as a fraction.",
 "PS-HS-3": "A rope is 4 3/10 m long. Write the length of the rope as a decimal fraction (in meters).",
 "PS-4PT-1": "Calculate: 1/4 + 3/8",
 "PS-4PT-2": "Calculate: 5/6 − 1/3",
 "PS-4PT-3": "Calculate: 2/3 ÷ 4/5",
 "PS-KM-1": "Calculate: 1/2 + 1/3",
 "PS-KM-2": "Calculate: 2/3 + 1/4",
 "PS-KM-3": "Calculate: 3/4 − 2/5",
 "PS-GT-1": "Mom bought 3/4 kg of sugar and used 1/2 kg. How many kilograms of sugar are left?",
 "PS-GT-2": "In the morning, a shop sold 2/5 of its rice. In the afternoon, it sold 1/3 of its rice. What fraction of the rice did it sell in both parts of the day?",
 "PS-GT-3": "A piece of cloth is 2/3 m long. It is cut into pieces that are each 2/9 m long. How many pieces are there?",
 "STP-DV-1": "Write the decimal that has 3 ones and 7 hundredths.",
 "STP-DV-2": "Write the decimal that has 25 ones and 4 thousandths.",
 "STP-DV-3": "Write the decimal \"zero point five zero eight\" (0 ones, 5 tenths, 8 thousandths).",
 "STP-CT-1": "What is the value of the digit 9 in 52.9?",
 "STP-CT-2": "What is the value of the digit 7 in 3.475?",
 "STP-CT-3": "What is the value of the digit 6 in 108.36?",
 "STP-SS-1": "Write >, < or = : 0.25 … 0.3",
 "STP-SS-2": "Write >, < or = : 2.5 … 2.45",
 "STP-SS-3": "Nam jumped 0.7 m. Ha jumped 0.65 m. Write >, < or = : 0.7 … 0.65",
 "STP-SX-1": "Order the numbers from least to greatest: 0.5; 0.45; 0.6",
 "STP-SX-2": "Order the numbers from least to greatest: 3.2; 3.15; 3.09",
 "STP-SX-3": "Four children ran 100 m. Their times were 1.08 minutes, 1.8 minutes, 1.75 minutes and 1.5 minutes. Order the times from least to greatest.",
 "STP-SD-1": "Write the missing decimal: 3 m 5 cm = … m",
 "STP-SD-2": "Write the missing decimal: 4 kg 25 g = … kg",
 "STP-SD-3": "A pack of cakes weighs 450 g. Write its mass as a decimal in kilograms.",
 "STP-LT-1": "Round 3.46 to the nearest tenth.",
 "STP-LT-2": "Round 12.58 to the nearest whole number.",
 "STP-LT-3": "The road from Lan's house to school is 5.678 km long. Round this number to the nearest hundredth.",
 "STPPT-CT-1": "Write it in columns, then calculate: 3.5 + 1.25",
 "STPPT-CT-2": "Write it in columns, then calculate: 15 + 2.7",
 "STPPT-CT-3": "Write it in columns, then calculate: 7.25 − 2.5",
 "STPPT-N-1": "Calculate: 1.2 × 3",
 "STPPT-N-2": "Calculate: 4.6 × 1.5",
 "STPPT-N-3": "Calculate: 2.5 × 0.12",
 "STPPT-C-1": "Calculate: 4.5 ÷ 0.5",
 "STPPT-C-2": "Calculate: 7.2 ÷ 2.4",
 "STPPT-C-3": "Calculate: 6 ÷ 0.25",
 "STPPT-10-1": "Use mental math: 2.5 × 10",
 "STPPT-10-2": "Use mental math: 0.72 × 100",
 "STPPT-10-3": "Use mental math: 34.5 ÷ 100",
 "STPPT-TC-1": "Calculate in a convenient way: 2.75 + 4.6 + 7.25",
 "STPPT-TC-2": "Calculate in a convenient way: 4.7 × 2.5 + 4.7 × 7.5",
 "STPPT-TC-3": "Calculate in a convenient way: 1.25 × 3.6 × 8",
 "STPPT-GT-1": "The first can has 2.75 l of oil. The second can has 1.5 l of oil. How many liters of oil are there in both cans?",
 "STPPT-GT-2": "1 m of an iron bar weighs 2.4 kg. How many kilograms does 0.5 m of the same bar weigh?",
 "STPPT-GT-3": "9 l of sugarcane juice is poured equally into bottles. Each bottle holds 0.75 l. How many bottles are filled?",
 "TS-NB-1": "Write the ratio of 3 to 4.",
 "TS-NB-2": "Class 5B has 12 boys and 15 girls. Write the ratio of the number of girls to the number of boys.",
 "TS-NB-3": "A box has 5 blue marbles and 3 red marbles. Write the ratio of the number of blue marbles to the number of marbles in the box.",
 "TS-BD-1": "A map has a scale of 1 : 500. A line 4 cm long on the map stands for how many meters in real life?",
 "TS-BD-2": "A map has a scale of 1 : 1 000 000. A road is 5 cm long on the map. How many kilometers long is it in real life?",
 "TS-BD-3": "A map has a scale of 1 : 100 000. A road is 2.5 cm long on the map. How many kilometers long is it in real life?",
 "TS-THT-1": "The sum of two numbers is 60. The ratio of the smaller number to the greater number is 2/3. Find the smaller number.",
 "TS-THT-2": "The difference of two numbers is 20. The ratio of the smaller number to the greater number is 2/3. Find the greater number.",
 "TS-THT-3": "Two classes collected 120 kg of waste paper. Class 5A collected 3/5 as much paper as Class 5B. How many kilograms did Class 5B collect?",
 "TS-PT-1": "Find the percent ratio of 15 to 60.",
 "TS-PT-2": "Find the percent ratio of 18 to 24.",
 "TS-PT-3": "Class 5C has 40 students. 14 students got an award. What percent of the class got an award?",
 "TS-GT-1": "Find 20% of 150.",
 "TS-GT-2": "A garden has 80 trees. 15% of them are orange trees. How many orange trees are there?",
 "TS-GT-3": "A school bag costs 200 000 dong. The shop lowers the price by 10%. The next week, it raises the new price by 10%. What is the final price of the bag in dong?",
 "TS-MT-1": "Use a calculator to find the percent ratio of 45 to 120.",
 "TS-MT-2": "Use a calculator to find 12% of 2 500.",
 "TS-MT-3": "A school has 1 250 students. This year the number of students increases by 8%. Use a calculator to find the number of students this year.",
}

DON_VI = {"kg": "kg", "m": "m", "km": "km", "l": "l", "mảnh": "pieces", "chai": "bottles",
          "cây": "trees", "đồng": "dong", "học sinh": "students"}

GOI_Y = {
 "CONG-TU-CONG-MAU": "To add fractions, make the denominators the same. Then add only the numerators and keep the denominator!",
 "KHONG-QUY-DONG": "If the denominators are different, find a common denominator first. Then compare, add or subtract!",
 "QUY-DONG-CHI-NHAN-MAU": "If you multiply the denominator by a number, multiply the numerator by the same number!",
 "CONG-CUNG-SO-TU-MAU": "A fraction stays the same only when you MULTIPLY or DIVIDE the numerator and denominator by the same number!",
 "PS-MAU-LON-HON-LON-HON": "When you cut a cake into more pieces, each piece is smaller!",
 "RUT-GON-CHUA-TOI-GIAN": "After you simplify, check: can the numerator and denominator still be divided by the same number?",
 "CHIA-PS-KHONG-DAO": "To divide by a fraction, multiply by the reciprocal of the SECOND fraction!",
 "SO-SANH-STP-THEO-DO-DAI": "Compare place by place from left to right: tenths first, then hundredths!",
 "STP-KHONG-THANG-DAU-PHAY": "Line up the decimal points before you calculate!",
 "STP-NHAN-SAI-DAU-PHAY": "Count all the decimal places in both factors. The product has that many decimal places!",
 "NHAN-10-THEM-0-STP": "To multiply by 10 or 100, move the decimal point 1 or 2 places to the right!",
 "DOI-DON-VI-SAI-HE-SO": "Write the unit table again and remember how many times bigger each unit is than the next one!",
 "PHAN-TRAM-CONG-THANG": "To find 20% of 150, divide 150 by 100, then multiply by 20!",
 "PHAN-TRAM-QUEN-NHAN-100": "Find the quotient, then multiply by 100 and write the % sign!",
 "TONG-HIEU-NHAM-SO": "(Sum + difference) ÷ 2 is the GREATER number. (Sum − difference) ÷ 2 is the SMALLER number. Check that they add up to the sum!",
 "GIA-TRI-CHU-SO-NHAM-HANG": "A digit's value depends on its place. Count the places carefully!",
 "LAM-TRON-CAT-BO": "Look at the digit just to the right: 5 or more, round up!",
 "HON-SO-DOI-SAI": "Multiply the whole number by the denominator, then add the numerator. Keep the denominator!",
 "STP-CHIA-QUEN-DOI-PHAY": "If you move the decimal point in the divisor, move it the same number of places in the dividend!",
 "STP-THUONG-SAI-DAU-PHAY": "Estimate the quotient first. To divide by 10, move the decimal point to the LEFT!",
 "STP-LAM-TRON-SAI-HANG": "Underline the place you are rounding to first. Then look at the digit just to the right!",
 "TI-SO-DAO-THU-TU": "The ratio of a to b: write a first (on top), then b (below)!",
 "TONG-TI-QUEN-TONG-PHAN": "Draw a bar model and count the parts: add the parts for a sum problem, subtract them for a difference problem!",
 "TI-LE-BD-QUEN-DOI-DV": "Multiply by the scale to get centimeters first. Then change to meters or kilometers!",
 "STP-TACH-PHAN-NGUYEN": "100 hundredths make 1 whole! When the decimal part makes a whole, carry it to the ones place.",
 "PT-KHAC-CO-SO": "The number you compare with is 100%. After each increase or decrease, the new number is the new 100%!",
 "PT-CHI-TIM-PHAN-TANG-GIAM": "After you find the increase (or decrease), add it to (or subtract it from) the starting number!",
}


def kiem_tra_so(vi, en):
    # Mỗi số trong câu tiếng Việt (đổi dấu phẩy thành dấu chấm, bỏ dấu cách nghìn) phải có trong câu tiếng Anh.
    def so(s, thap_phan):
        s = re.sub(r"(?<=\d) (?=\d{3}\b)", "", s)
        if thap_phan == ",":
            s = re.sub(r"(?<=\d),(?=\d)", ".", s)
        return sorted(re.findall(r"\d+(?:\.\d+)?", s))
    return so(vi, ","), so(en, ".")


def main():
    goc = json.load(open("data/cau-sang-loc.json", encoding="utf-8"))
    ra, loi = [], []
    for c in goc:
        ma = c.get("ma") or c.get("id")
        vi = c.get("deBai") or c.get("stem")
        if ma not in CAU:
            loi.append(f"thiếu bản dịch: {ma}")
            continue
        en = CAU[ma]
        a, b = kiem_tra_so(vi, en)
        if a != b:
            loi.append(f"{ma}: số lệch {a} ≠ {b}")
        dv = c.get("donVi")
        ra.append({"ma": ma, "vi": vi, "en": en, "donViEn": DON_VI.get(dv) if dv else None, "trangThai": "cho-duyet"})
    assert len(ra) == len(CAU) == 72, (len(ra), len(CAU))
    json.dump({"quyUoc": "Dấu chấm thập phân; ÷ cho phép chia; tách nghìn bằng dấu cách.", "cau": ra},
              open("data/song-ngu/cau-hoi-en.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump({"goiY": [{"ma": k, "en": v, "trangThai": "cho-duyet"} for k, v in GOI_Y.items()]},
              open("data/song-ngu/goi-y-en.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    dai = [k for k, v in GOI_Y.items() if len(v) > 150]
    print("cau:", len(ra), "| goi y:", len(GOI_Y), "| goi y > 150 ky tu:", dai)
    print("\n".join(loi) or "so lieu khop het")


if __name__ == "__main__":
    main()
