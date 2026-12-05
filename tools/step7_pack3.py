"""Adım 3: data/t/*.json (z12 paketleri) -> pub3/data/p/N.json (en fazla ~2.5MB birleşik dosyalar), aynı z10 içinde.
pub3/data/index.json: {"t": {z12key: dosyaNo}, "ov": [...], "sz": {dosyaNo: bayt}}"""
import json, os, glob, shutil, math
from collections import defaultdict
CITIES=[(41.0369,28.985),(40.9905,29.0287),(39.9208,32.8541),(38.4365,27.1428),(40.1885,29.061),(36.8969,30.7133),(37.0,35.3213),(37.8746,32.4932),(37.0662,37.3833),(38.7225,35.4875),(39.7767,30.5206),(41.2867,36.33),(41.0027,39.7168),(37.9144,40.2306),(39.9043,41.2679),(36.8,34.6333),(37.7765,29.0864),(38.5012,43.3729),(41.6771,26.5557)]
def t12(lat,lon):
    n=4096;s=math.sin(math.radians(lat));return int((lon+180)/360*n),int((0.5-math.log((1+s)/(1-s))/(4*math.pi))*n)
cc=[t12(*c) for c in CITIES]
def dl(f):
    e=json.load(open(f));o=[e[0]]+[e[i]-e[i-1] for i in range(1,len(e))]
    return json.dumps(o,separators=(',',':'))
shutil.rmtree('pub3/data',ignore_errors=True);os.makedirs('pub3/data/p');shutil.copytree('data3/ov','pub3/data/ov')
groups=defaultdict(list)
for f in glob.glob('data3/t/*.json'):
    k=os.path.basename(f)[:-5];x,y=map(int,k.split('_'));groups[(x>>4,y>>4)].append((k,os.path.getsize(f)))
files=[];idx={}
for g,items in groups.items():
    items.sort();cur=[];sz=0
    for k,s in items:
        if cur and sz+s>2_000_000: files.append(cur);cur=[];sz=0
        cur.append(k);sz+=s
    if cur: files.append(cur)
def prio(keys):
    x,y=map(int,keys[0].split('_'));return min(max(abs(x-a),abs(y-b)) for a,b in cc)
files.sort(key=prio)
sizes={}
for i,keys in enumerate(files):
    parts=[]
    for k in keys:
        B=json.load(open(f'data3/t/{k}.json',encoding='utf-8'))
        for T in B.values():
            if 'a' in T:
                T['a']=[x for x in T['a'] if x[0]!='g']
                if not T['a']: del T['a']
        s=json.dumps(B,ensure_ascii=False,separators=(',',':'))
        if os.path.exists(f'elev/{k}.json'): s=s[:-1]+(',' if len(s)>2 else '')+'"_e":'+dl(f'elev/{k}.json')+'}'
        parts.append(f'"{k}":{s}');idx[k]=i
    out='{'+','.join(parts)+'}'
    open(f'pub3/data/p/{i}.json','w',encoding='utf-8').write(out);sizes[i]=len(out.encode())
ov=[os.path.basename(f)[:-5] for f in glob.glob('data3/ov/*.json')]
json.dump({'t':idx,'ov':ov,'sz':sizes,'prio':[prio(k) for k in files]},open('pub3/data/index_full.json','w'),separators=(',',':'))
print(len(files),'dosya', sum(sizes.values())/1e6,'MB; şehir yakını (<=3):',sum(1 for k in files if prio(k)<=3))
