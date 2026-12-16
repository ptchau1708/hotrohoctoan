import { tachDe } from '../lib/loi-doc';

/** Đề bài với phân số viết chồng tử/mẫu như trong sách. */
export function DeBai({ de }: { de: string }) {
  return (
    <p className="ht-de">
      {tachDe(de).map((m, i) =>
        m.loai === 'chu' ? (
          <span key={i}>{m.chu}</span>
        ) : (
          <span key={i} className="ht-hs" role="img" aria-label={`${m.nguyen ? m.nguyen + ' và ' : ''}${m.tu === '…' ? 'chỗ chấm' : m.tu} phần ${m.mau}`}>
            {m.nguyen && <span className="ht-hs__nguyen">{m.nguyen}</span>}
            <span className="ht-ps">
              <span className="ht-ps__tu">{m.tu}</span>
              <span className="ht-ps__mau">{m.mau}</span>
            </span>
          </span>
        ),
      )}
    </p>
  );
}
