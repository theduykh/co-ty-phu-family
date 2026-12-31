#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
python3 - <<'PY'
import sqlite3, datetime, pathlib
folder = pathlib.Path('backups')
target = folder / datetime.datetime.now().strftime('family-%Y%m%d.sqlite')
tmp = target.with_suffix('.tmp')
src = sqlite3.connect('file:data/family.sqlite?mode=ro', uri=True)
dst = sqlite3.connect(tmp)
src.backup(dst)
dst.execute('PRAGMA journal_mode=DELETE')
if dst.execute('PRAGMA integrity_check').fetchone() != ('ok',):
    raise ValueError('backup integrity failure')
dst.execute('SELECT count(*) FROM family_season')
dst.close()
src.close()
tmp.replace(target)
for old in sorted(folder.glob('family-????????.sqlite'))[:-7]:
    old.unlink()
PY
