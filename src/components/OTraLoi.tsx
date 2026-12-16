import { useRef } from 'react';
import { sfx } from '../ui';

/* ---------- Ô số + bàn phím số (không bật bàn phím của điện thoại) ---------- */
const PHIM = ['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0', '⌫'];

export function ONhapSo({ giaTri, onDoi, donVi, onGui }: { giaTri: string; onDoi: (s: string) => void; donVi?: string; onGui: () => void }) {
  const o = useRef<HTMLInputElement>(null);
  const bam = (k: string) => {
    sfx.tap();
    if (k === '⌫') onDoi(giaTri.slice(0, -1));
    else if (giaTri.length < 16) onDoi(giaTri + k);
  };
  return (
    <div className="ht-nhap">
      <label className="ht-nhap__dong">
        <span className="k-sr-only">Câu trả lời của em</span>
        <input
          ref={o}
          className="ht-nhap__o"
          value={giaTri}
          inputMode="none"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => onDoi(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onGui(); }}
          placeholder="?"
        />
        {donVi && <span className="ht-nhap__donvi">{donVi}</span>}
      </label>
      <div className="ht-phim" role="group" aria-label="Bàn phím số">
        {PHIM.map((k) => (
          <button key={k} type="button" className="ht-phim__nut" onClick={() => bam(k)} aria-label={k === '⌫' ? 'Xoá một chữ' : k === ',' ? 'dấu phẩy' : k}>
            {k}
          </button>
        ))}
        <button type="button" className="ht-phim__nut ht-phim__nut--phu" onClick={() => bam('/')} aria-label="gạch phân số">
          /
        </button>
        <button type="button" className="ht-phim__nut ht-phim__nut--phu ht-phim__nut--rong" onClick={() => bam(' ')} aria-label="dấu cách, dùng cho hỗn số">
          cách
        </button>
      </div>
      <p className="k-small k-muted ht-goiy">
        Phân số: 3/4 · Hỗn số: 2 cách 1/3 · Số thập phân: 2,5
      </p>
    </div>
  );
}

/* ---------- Chọn dấu so sánh ---------- */
const DAU: Array<{ dau: string; ten: string }> = [
  { dau: '<', ten: 'bé hơn' },
  { dau: '=', ten: 'bằng' },
  { dau: '>', ten: 'lớn hơn' },
];

export function ChonDau({ giaTri, onDoi }: { giaTri: string; onDoi: (s: string) => void }) {
  return (
    <div className="ht-dauss" role="radiogroup" aria-label="Chọn dấu">
      {DAU.map((d) => (
        <button
          key={d.dau}
          type="button"
          role="radio"
          aria-checked={giaTri === d.dau}
          aria-label={d.ten}
          className={`ht-dauss__nut${giaTri === d.dau ? ' is-chon' : ''}`}
          onClick={() => { sfx.tap(); onDoi(d.dau); }}
        >
          {d.dau}
        </button>
      ))}
    </div>
  );
}

/* ---------- Xếp thứ tự: chạm lần lượt từ bé đến lớn ---------- */
export function XepThuTu({ cacSo, daXep, onDoi }: { cacSo: string[]; daXep: string[]; onDoi: (ds: string[]) => void }) {
  const con = cacSo.filter((s) => !daXep.includes(s));
  return (
    <div className="ht-xep">
      <p className="k-small k-muted">Chạm các số lần lượt từ bé đến lớn. Chạm số đã xếp để bỏ ra.</p>
      <ol className="ht-xep__hang" aria-label="Thứ tự em đã xếp">
        {cacSo.map((_, i) => (
          <li key={i} className="ht-xep__cho">
            {daXep[i] ? (
              <button type="button" className="ht-the ht-the--da" onClick={() => { sfx.tap(); onDoi(daXep.filter((x) => x !== daXep[i])); }} aria-label={`Bỏ ${daXep[i]} ra`}>
                {daXep[i]}
              </button>
            ) : (
              <span className="ht-xep__trong" aria-hidden="true">{i + 1}</span>
            )}
            {i < cacSo.length - 1 && <span className="ht-xep__be" aria-hidden="true">&lt;</span>}
          </li>
        ))}
      </ol>
      <div className="ht-xep__kho">
        {con.map((s) => (
          <button key={s} type="button" className="ht-the" onClick={() => { sfx.tap(); onDoi([...daXep, s]); }}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
