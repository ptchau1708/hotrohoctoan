#!/bin/sh
# Chạy thử migration + dữ liệu khởi tạo + kiểm thử quyền trên một CSDL PostgreSQL 16 TRỐNG ở máy cục bộ.
# Dùng: PGHOST=... PGPORT=... PGUSER=postgres sh sql/test/chay-thu.sh
set -e
cd "$(dirname "$0")/../.."
P="psql -v ON_ERROR_STOP=1 -q"
$P -d postgres -c "drop database if exists hotrotoan_thu" -c "create database hotrotoan_thu"
for f in sql/test/00_gia_lap_openedu.sql sql/test/01_ki_nang.sql \
         sql/20261209000000_hotrotoan_schema.sql sql/20261209000100_hotrotoan_seed.sql \
         sql/test/05_du_lieu_nap.sql sql/test/10_kiem_tra_quyen.sql \
         sql/20261213000000_hotrotoan_song_ngu.sql sql/test/15_song_ngu.sql \
         sql/20261216000000_hotrotoan_view_openedu.sql sql/test/16_view_openedu.sql; do
  echo "== $f"
  $P -d hotrotoan_thu -f "$f" 2>&1 | grep -E 'NOTICE|ERROR|ĐẠT|CONTEXT' || true
done
