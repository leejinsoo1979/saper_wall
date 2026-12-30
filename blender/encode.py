# 렌더 결과를 웹용 webp로 바꾸고 카메라와 사진 목록을 src/photos.json 에 적는다
#   blender/out/*.png    → public/ph/  (SAPER WALL 4종)
#   blender/out/lu/*.png → public/lu/  (전 제품)
import glob,json,os,subprocess,sys
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));O=os.path.join(H,'out','');D=os.path.join(H,'..','public');J=os.path.join(H,'..','src','photos.json')
for d in('ph','lu'):os.makedirs(os.path.join(D,d),exist_ok=True)
cfg=json.load(open(J))
for f in sorted(glob.glob(O+'S*.png')):
    n=os.path.basename(f)[:-4];p,k,v=n.split('_');Image.open(f).convert('RGB').save(f'{D}/ph/{n}.webp',quality=80 if v=='plate' else 90,method=6)
    if v=='plate':continue
    d=json.load(open(f[:-4]+'.json'));cfg['cameras'][f'{p}_{k}']={'M':[[round(x,6) for x in r] for r in d['M']],'lens':d['lens'],'w':d['w'],'sh':.035 if k=='all' else 0}
    if n not in cfg['photos'] and os.path.exists(f'{O}{p}_{k}_plate.png'):cfg['photos'].append(n)
cfg['photos'].sort();lu={}
for f in sorted(glob.glob(O+'lu/*.png')):
    n=os.path.basename(f)[:-4]
    if n=='tmp':continue
    p,v=n.split('_');Image.open(f).convert('RGB').save(f'{D}/lu/{n}.webp',quality=86 if not v.isdigit() else 80,method=6);q=lu.setdefault(p,{'n':0});q['n']+=v.isdigit()
    if v in('door','join','guide','par','art'):q[v]=1
os.makedirs(os.path.join(D,'ph360'),exist_ok=True);pn=set()
for f in sorted(glob.glob(O+'pano/*.png')): # 360° 사진과 강판 가림판
    n=os.path.basename(f)[:-4];q=n.split('_')[0];w=f'{D}/ph360/{n.replace("_mask","_m")}.webp'
    if not all(os.path.exists(O+f'pano/{q}_{k}{m}.png')for k in'AB'for m in(('',)if q in('SAAP','gw','fd','a80','a35')else('','_mask'))):continue # 두 자리가 다 있는 제품만 싣는다
    if '_mask' not in n:pn.add(q)
    if os.path.exists(w)and os.path.getmtime(w)>os.path.getmtime(f):continue
    if n.endswith('_mask'):Image.open(f).convert('L').save(f'{D}/ph360/{n[:-5]}_m.webp',quality=55,method=6)
    else:Image.open(f).convert('RGB').save(f'{D}/ph360/{n}.webp',quality=90,method=6)
if pn:cfg['pano']=[p for p in('SAGP','SASP','SAAP','SAWC','sgp','lsp','prem','clip','plus','a80','a35','mw','gw','fd','air')if p in pn]
cfg['lineup']=lu;json.dump(cfg,open(J,'w'),indent=1)
if glob.glob(O+'S*_plate.png'):subprocess.run([sys.executable,os.path.join(H,'shade_plates.py'),O],check=True)
