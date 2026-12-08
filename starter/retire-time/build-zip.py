"""Rebuild retire-time-starter.zip after changing anything in app/, sql/ or supabase/.
Run from anywhere:  python3 starter/retire-time/build-zip.py"""
import os, zipfile
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, 'retire-time-starter.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for top in ('app', 'sql', 'supabase'):
        for root, dirs, files in os.walk(os.path.join(here, top)):
            dirs.sort()
            for f in sorted(files):
                p = os.path.join(root, f)
                z.write(p, os.path.join('retire-time-starter', os.path.relpath(p, here)))
print('wrote', out)
