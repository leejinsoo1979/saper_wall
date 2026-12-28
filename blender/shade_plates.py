# 빈 배경 사진에 완성 사진의 그늘을 옮긴다: 벽이 비켜난 자리도 주변과 같은 밝기로 보이게
import json,numpy as np,cv2,sys,glob,os
HERE=os.path.dirname(os.path.abspath(__file__));PH=os.path.join(HERE,'..','public','ph')
O=sys.argv[1];MOVE=set('pin spring up nutA wsh nutB slide rein curl gch gche bead beade rub rub2 pad glass stud wool board skin pvc'.split())
for f in sorted(glob.glob(O+'S*_plate.png')):
    P,K,_=os.path.basename(f)[:-4].split('_');bn=O+f'{P}_{K}_'+('fin' if K=='all' else 'sec')
    if not os.path.exists(bn+'.png'):continue
    z=np.load(f'{HERE}/geometry/{P}_{K}.npz');J=json.load(open(f'{HERE}/geometry/{P}_{K}.json'));c=json.load(open(bn+'.json'))
    b=cv2.imread(bn+'.png')[:,:,:3];H,W=600,900;b=cv2.resize(b,(W,H),interpolation=cv2.INTER_AREA)
    old=f'{PH}/{P}_{K}_plate.webp';p0=cv2.imread(f)[:,:,:3]
    p0=cv2.resize(p0,(W,H),interpolation=cv2.INTER_AREA if p0.shape[1]>W else cv2.INTER_CUBIC)
    vm=np.linalg.inv(np.array(c['M']));fl=c['lens']/(c['w']/2);sh=.035 if K=='all' else 0
    m=np.zeros((H,W),np.uint8)
    for i,q in enumerate(J['parts']):
        if q['id'] in('ceil','slab','wall'):continue
        if q['id']=='glass' and K=='all':continue
        v=z[f'p{i}'].reshape(-1,3).astype(float);t=np.stack([v[:,0],-v[:,2],v[:,1]],1)
        e=(vm@np.c_[t,np.ones(len(t))].T).T;d=np.maximum(-e[:,2],.02)
        xy=np.stack([(e[:,0]/d*fl*.5+.5)*W,(.5-(e[:,1]/d*fl*.5-sh)*W/H)*H],1).reshape(-1,3,2)
        if q['id']=='glass':
            n=np.cross(t.reshape(-1,3,3)[:,1]-t.reshape(-1,3,3)[:,0],t.reshape(-1,3,3)[:,2]-t.reshape(-1,3,3)[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;xy=xy[abs(n[:,0])>.5]
        for a in np.clip(xy,-4000,5000):cv2.fillPoly(m,[np.round(a).astype(np.int32)],255)
    d=cv2.dilate(m,np.ones((7,7),np.uint8))
    r=np.clip(cv2.GaussianBlur(b,(0,0),1.5).astype(np.float32)/(cv2.GaussianBlur(p0,(0,0),1.5).astype(np.float32)+3),.35,1.5)
    ok=(d==0).astype(np.float32);acc=np.zeros_like(r);wt=np.zeros((H,W,1),np.float32)
    for s,w in((3,1),(8,.05),(24,.002),(80,1e-5),(250,1e-8)):
        acc+=w*cv2.GaussianBlur(r*ok[...,None],(0,0),s);wt+=w*cv2.GaussianBlur(ok,(0,0),s)[...,None]
    g=np.clip(acc/(wt+1e-20),.4,1.3)
    out=np.clip(p0*g,0,255).astype(np.uint8);cv2.imwrite(old,out,[cv2.IMWRITE_WEBP_QUALITY,84])
