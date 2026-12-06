import json
R=[json.loads(l) for l in open('wm/color_bursa.jsonl')]; ok=[[r[1],r[2]]+r[3] for r in R if r[3] and r[4]>=0.45]
json.dump(ok, open('/home/user/t-rkiye-sokaklar-/data/renk_bursa.json','w'), separators=(',',':')); print(len(R), len(ok), sum(1 for r in R if r[4]==-1))
