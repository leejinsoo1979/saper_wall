# 렌더(blender/out/*.png)를 웹용 webp로 바꾸고 카메라 정보를 src/photos.json 에 적는다
import glob,json,os,subprocess,sys
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));O=os.path.join(H,'out','');D=os.path.join(H,'..','public','ph');J=os.path.join(H,'..','src','photos.json');os.makedirs(D,exist_ok=True)
cfg=json.load(open(J))
for f in sorted(glob.glob(O+'S*.png')):
    n=os.path.basename(f)[:-4];p,k,v=n.split('_');Image.open(f).convert('RGB').save(f'{D}/{n}.webp',quality=80 if v=='plate' else 90,method=6)
    if v=='plate':continue
    d=json.load(open(f[:-4]+'.json'));cfg['cameras'][f'{p}_{k}']={'M':[[round(x,6) for x in r] for r in d['M']],'lens':d['lens'],'w':d['w'],'sh':.035 if k=='all' else 0}
    if n not in cfg['photos'] and os.path.exists(f'{O}{p}_{k}_plate.png'):cfg['photos'].append(n)
cfg['photos'].sort();json.dump(cfg,open(J,'w'),indent=1)
subprocess.run([sys.executable,os.path.join(H,'shade_plates.py'),O],check=True)
