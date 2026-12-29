"""Reproducible, root-level distribution ZIPs. Run after node scripts/build.cjs."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import sys

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
version = json.loads((root / 'package.json').read_text(encoding='utf-8-sig'))['version']
def pack(out, base, paths):
    with ZipFile(out, 'w') as archive:
        for path in sorted(paths):
            name = path.relative_to(base).as_posix()
            header = ZipInfo(name, (2026, 12, 27, 0, 0, 0))
            header.external_attr = 0o100644 << 16
            archive.writestr(header, path.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(out) as check:
        assert check.testzip() is None
    print(out.name, out.stat().st_size, sha256(out.read_bytes()).hexdigest())

files = [root / 'package.json', root / 'index.html', dist / 'LitterLoot.html']
for target in ['web', 'xhs']:
    folder = dist / target
    content = [folder / x for x in ('index.html', 'game.css', 'game.js')]
    if target == 'web':
        content.extend([folder / 'start.js', folder / 'scene.js', folder / 'cat-model.js'])
    out = dist / ('LitterLoot-' + target + '.zip')
    if '--web-only' not in sys.argv or target == 'web':
        pack(out, folder, content)
    files.extend(content + [out])
files.append(root / 'Model' / 'Cat2.glb')
# Keep only the cached WebPs for the current external coats.
skins = root / 'Model' / 'Skins'
coats = json.loads((skins / 'cats.json').read_text(encoding='utf-8-sig'))[1:]
cache = {sha256((skins / name).read_bytes()).hexdigest()[:20] + '.webp'
         for name in coats if (skins / name).is_file()}
for folder in ('Model/Skins','src','scripts','tests','docs','release-assets'):
    files.extend(p for p in (root/folder).rglob('*') if p.is_file()
        and (p.parent != root / 'src' / 'skins' or p.name in cache)
        and p.suffix.lower() in (
        '.html','.js','.css','.md','.py','.cjs','.json','.png','.jpg','.webp','.txt'))
files.extend(p for p in (root/'README.md',root/'.gitignore') if p.exists())
(root/'archives').mkdir(exist_ok=True)
pack(root/'archives'/('LitterLoot-'+version+'-source.zip'), root, files)
