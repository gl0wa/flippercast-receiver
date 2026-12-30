"""Check the signed build contains the local web runtime and no hybrid entrypoint."""
from pathlib import Path
from zipfile import ZipFile

with ZipFile('build/outputs/apk/debug/flippercast-tv-debug.apk') as apk:
    assets = {name[7:] for name in apk.namelist() if name.startswith('assets/')}
    for name in assets:
        assert name.startswith(('phone/', 'tv/', 'shared/')) or name in {
            'NOTICE.txt', 'LICENSE.txt', 'Apache-2.0.txt'
        }, name
        assert 'node_modules' not in name and not name.endswith('.test.mjs'), name
    for target, required in (
        ('tv', 'index.html sdk.js snapshot.js tv.css tv.js art.js views.js THIRD_PARTY.txt'),
        ('phone', 'index.html phone.js phone.css studio.js library.js imports.js ui.js '
                  'backup.js sdk.js qr.js snapshots.js mark.svg tv.svg THIRD_PARTY.txt')
    ):
        for filename in required.split():
            path = f'{target}/{filename}'
            original = (Path('../web') / path).read_bytes()
            assert original and apk.read('assets/' + path) == original, path
    print('Bundled phone and TV runtime verified')
