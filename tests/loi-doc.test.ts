import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loiDoc, tachDe } from '../src/lib/loi-doc.ts';
import { CAU_SANG_LOC } from '../data/cau-sang-loc.ts';

test('đọc to đề bài', () => {
  assert.equal(loiDoc('Viết hỗn số 2 1/3 thành phân số.'), 'Viết hỗn số 2 và 1 phần 3 thành phân số.');
  assert.equal(loiDoc('Tính: 2/3 : 4/5'), 'Tính: 2 phần 3 chia 4 phần 5');
  assert.equal(loiDoc('Tìm số thích hợp: 2/3 = …/12'), 'Tìm số thích hợp: 2 phần 3 = chỗ chấm phần 12');
  assert.equal(loiDoc('Điền dấu >, <, = : 0,25 … 0,3'), 'Điền dấu lớn hơn, bé hơn hoặc bằng vào chỗ chấm: 0,25 chỗ chấm 0,3');
  assert.equal(loiDoc('Bản đồ tỉ lệ 1 : 1 000 000. Quãng đường dài 5 cm'), 'Bản đồ tỉ lệ 1 phần 1000000. Quãng đường dài 5 cm');
  assert.equal(loiDoc('Tính: 4,6 × 1,5'), 'Tính: 4,6 nhân 1,5');
});

test('tách phân số để vẽ chồng', () => {
  assert.deepEqual(tachDe('Hỗn số 2 1/3 và 3/4.'), [
    { loai: 'chu', chu: 'Hỗn số ' }, { loai: 'ps', nguyen: '2', tu: '1', mau: '3' },
    { loai: 'chu', chu: ' và ' }, { loai: 'ps', nguyen: undefined, tu: '3', mau: '4' }, { loai: 'chu', chu: '.' },
  ]);
  assert.deepEqual(tachDe('2/3 = …/12').map((m) => (m.loai === 'ps' ? `${m.tu}|${m.mau}` : m.chu)), ['2|3', ' = ', '…|12']);
  // ghép lại các mảnh phải ra đúng đề cũ, với mọi câu sàng lọc
  for (const c of CAU_SANG_LOC) {
    const ghep = tachDe(c.deBai).map((m) => (m.loai === 'chu' ? m.chu : `${m.nguyen ? m.nguyen + ' ' : ''}${m.tu}/${m.mau}`)).join('');
    assert.equal(ghep, c.deBai, c.id);
  }
});
