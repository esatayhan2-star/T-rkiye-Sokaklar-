"""Claude bağlantısı (artifact) paketi: depo -> /home/user/art
- config.js, sw.js, tools yok; ?v= ekleri silinir
- Bursa çevresi bölge dosyaları tek tek, kalan bölgeler yakınlığa göre ~3 MB'lık paketlerde (data/pk/K.txt), index.json'da "pk"
- bir sürüm en çok 256 MiB tutar: sığmayan en uzak bölgeler dışarıda kalır (liste yazdırılır)"""
import os, json, math, shutil, re, sys
SRC = '/home/user/t-rkiye-sokaklar-'; DST = '/home/user/art'; LIM = 250 * 2**20 + 1379228; PK = 3 * 2**20
shutil.rmtree(DST, ignore_errors=True); os.makedirs(DST + '/data/pk'); os.makedirs(DST + '/data/p'); os.makedirs(DST + '/data/g')
for f in os.listdir(SRC):
    if f.endswith('.js') and f not in ('config.js', 'sw.js') or f == 'index.html':
        t = open(f'{SRC}/{f}', encoding='utf-8').read(); t = re.sub(r"\?v=\d+", '', t); open(f'{DST}/{f}', 'w', encoding='utf-8').write(t)
for d in ('people', 'faces', 'tex', 'sound', 'models', 'overrides'): shutil.copytree(f'{SRC}/{d}', f'{DST}/{d}')
for f in os.listdir(SRC + '/data'):
    if os.path.isfile(f'{SRC}/data/{f}') and f != 'index.json': shutil.copy(f'{SRC}/data/{f}', f'{DST}/data/{f}')
IX = json.load(open(SRC + '/data/index.json')); T = IX['t']
def t2ll(x, y, z): n = 1 << z; return x / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))
cen = {}
for k, f in T.items():
    x, y = map(int, k.split('_')); a = cen.setdefault(str(f), [0, 0, 0]); a[0] += x; a[1] += y; a[2] += 1
info = {}
for f, (sx, sy, n) in cen.items():
    lo, la = t2ll(sx / n + .5, sy / n + .5, 12); info[f] = (math.hypot((la - 40.19) * 111, (lo - 29.06) * 85), int(sx / n), int(sy / n))
def morton(x, y):
    m = 0
    for i in range(12): m |= ((x >> i) & 1) << (2 * i) | ((y >> i) & 1) << (2 * i + 1)
    return m
size = lambda f: sum(os.path.getsize(p) for p in (f'{SRC}/data/p/{f}.txt', f'{SRC}/data/g/{f}.txt') if os.path.exists(p))
tot = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(DST) for f in fs) + 300000
keep = []; out = []
for f in sorted(info, key=lambda f: info[f][0]):
    if tot + size(f) > LIM: out.append(f); continue
    tot += size(f); keep.append(f)
near = [f for f in keep if info[f][0] < 45]; far = sorted((f for f in keep if info[f][0] >= 45), key=lambda f: morton(info[f][1], info[f][2]))
for f in near:
    for d in 'pg':
        if os.path.exists(f'{SRC}/data/{d}/{f}.txt'): shutil.copy(f'{SRC}/data/{d}/{f}.txt', f'{DST}/data/{d}/{f}.txt')
pk = {}; buf = []; n = 0; cur = 0
def flush():
    global buf, n, cur
    if buf: open(f'{DST}/data/pk/{n}.txt', 'w').write(''.join(buf)); n += 1; buf = []; cur = 0
for f in far:
    if cur and cur + size(f) > PK: flush()
    for d, key in (('p', f), ('g', 'g' + f)):
        p = f'{SRC}/data/{d}/{f}.txt'
        if os.path.exists(p): t = open(p).read(); pk[key] = [n, cur, len(t)]; buf.append(t); cur += len(t)
flush()
IX['pk'] = pk
for f in out:
    for k in [k for k, v in T.items() if str(v) == f]: del T[k]
    IX['sz'].pop(f, None); IX.get('g', {}).pop(f, None)
json.dump(IX, open(DST + '/data/index.json', 'w'), separators=(',', ':'))
files = sorted(os.path.join(d, f)[len(DST) + 1:] for d, _, fs in os.walk(DST) for f in fs)
json.dump(files, open(DST + '/../art_files.json', 'w'))
print('dosya', len(files), 'toplam MiB', round(sum(os.path.getsize(f'{DST}/{f}') for f in files) / 2**20, 1), 'tek tek bölge', len(near), 'paket', n, 'dışarıda kalan bölge', len(out), 'en büyük MiB', round(max(os.path.getsize(f'{DST}/{f}') for f in files) / 2**20, 1))
