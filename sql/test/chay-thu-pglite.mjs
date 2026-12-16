// Chạy thử migration + kiểm thử quyền bằng PGlite (PostgreSQL chạy trong Node), không cần cài PostgreSQL.
// Dùng: node sql/test/chay-thu-pglite.mjs        (cần: npm install)
// Cùng danh sách file với chay-thu.sh. Hiểu các lệnh psql mà kiểm thử dùng: \set TEN 'giá trị', :'TEN', \echo, \set ON_ERROR_STOP.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const goc = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DANH_SACH = [
  'sql/test/00_gia_lap_openedu.sql', 'sql/test/01_ki_nang.sql',
  'sql/20261209000000_hotrotoan_schema.sql', 'sql/20261209000100_hotrotoan_seed.sql',
  'sql/test/05_du_lieu_nap.sql', 'sql/test/10_kiem_tra_quyen.sql',
  'sql/20261213000000_hotrotoan_song_ngu.sql', 'sql/test/15_song_ngu.sql',
  'sql/20261216000000_hotrotoan_view_openedu.sql', 'sql/test/16_view_openedu.sql',
];

function boLenhPsql(sql) {
  const bien = {};
  const ra = [];
  for (const dong of sql.split(/\r?\n/)) {
    const m = dong.match(/^\\set\s+(\w+)\s+'([^']*)'\s*$/);
    if (m) { bien[m[1]] = m[2]; continue; }
    const e = dong.match(/^\\echo\s+'([^']*)'\s*$/);
    if (e) { ra.push(`do $echo$ begin raise notice '%', ${"'" + e[1].replace(/'/g, "''") + "'"}; end $echo$;`); continue; }
    if (dong.startsWith('\\')) continue;
    ra.push(dong.replace(/:'(\w+)'/g, (_, k) => {
      if (!(k in bien)) throw new Error(`thiếu biến psql :${k}`);
      return `'${bien[k].replace(/'/g, "''")}'`;
    }));
  }
  return ra.join('\n');
}

const db = new PGlite();
let loi = 0;
for (const f of DANH_SACH) {
  console.log(`== ${f}`);
  const sql = boLenhPsql(readFileSync(join(goc, f), 'utf8'));
  try {
    await db.exec(sql, { onNotice: (n) => console.log(`NOTICE: ${n.message}`) });
  } catch (err) {
    loi++;
    console.log(`ERROR: ${err.message}${err.where ? `\nCONTEXT: ${err.where}` : ''}`);
    break;
  }
}
await db.close();
process.exit(loi ? 1 : 0);
