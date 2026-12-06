import json,hashlib,os,cv2,sys
D=json.load(open('/home/user/t-rkiye-sokaklar-/data/foto_bursa.json'))
cd=cv2.data.haarcascades
C=[cv2.CascadeClassifier(cd+n) for n in ['haarcascade_frontalface_default.xml','haarcascade_frontalface_alt2.xml','haarcascade_profileface.xml','haarcascade_upperbody.xml','haarcascade_fullbody.xml']]
hog=cv2.HOGDescriptor(); hog.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())
ok=[];no=0;miss=0;m5=0
for f in D:
    t=f[2].replace(' ','_'); h=hashlib.md5(t.encode()).hexdigest()
    if h[:2]==f[5]: m5+=1
    p='thumb/'+hashlib.md5(f[2].encode()).hexdigest()+'.jpg'
    if not os.path.exists(p): miss+=1; continue
    im=cv2.imread(p)
    if im is None: miss+=1; continue
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); g=cv2.equalizeHist(g)
    hit=0
    for i,c in enumerate(C):
        r=c.detectMultiScale(g,1.08,3 if i<3 else 4,minSize=(14,14) if i<3 else (24,40))
        if len(r): hit=1;break
    if not hit:
        r,_=hog.detectMultiScale(im,winStride=(8,8),scale=1.05)
        if len(r): hit=1
    if hit: no+=1
    else: ok.append(f)
print(len(D),'md5ok',m5,'eksik',miss,'insan',no,'temiz',len(ok))
json.dump(ok,open(sys.argv[1],'w'),ensure_ascii=False,separators=(',',':'))
print([f[2][:40] for f in ok[:8]], any('Bosna' in f[2] for f in ok))
