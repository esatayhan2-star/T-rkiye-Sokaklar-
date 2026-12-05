"""Adım 8: pub3/data/p/N.json -> out3/data/p/N.txt (gzip + base64), index.json {t, sz}, ov.txt"""
import json, gzip, base64, glob, os, shutil
shutil.rmtree('out3', ignore_errors=True); os.makedirs('out3/data/p')
full = json.load(open('pub3/data/index_full.json'))
sz = {}
for f in glob.glob('pub3/data/p/*.json'):
    n = os.path.basename(f)[:-5]; raw = open(f, 'rb').read(); sz[n] = len(raw)
    open(f'out3/data/p/{n}.txt', 'w').write(base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode())
json.dump({'t': full['t'], 'sz': sz}, open('out3/data/index.json', 'w'), separators=(',', ':'))
ov = {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in glob.glob('pub3/data/ov/*.json')}
open('out3/data/ov.txt', 'w').write(base64.b64encode(gzip.compress(json.dumps(ov, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0)).decode())
print('BİTTİ', len(sz), 'dosya')
