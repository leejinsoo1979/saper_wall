# 화면이 쓰는 도면 형상을 그대로 꺼내 blender/geometry/ 에 저장한다. 도면 치수를 바꿨을 때만 다시 돌리면 된다
# 준비: pip install playwright numpy && playwright install chromium / 실행: python3 blender/export_geometry.py
import base64,json,os,subprocess,time,numpy as np
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.abspath(__file__));G=os.path.join(H,'geometry')
JS=r"""(a)=>{const A=__g,m=A.make(a.K,{i:0,s:1,...a.F});m.root.visible=true;m.root.updateMatrixWorld(true);const v=new A.T.Vector3(),out=[];
for(const p of m.parts){let g=p.g.children[0].geometry;if(g.index)g=g.toNonIndexed();const P=g.attributes.position,b=new Float32Array(P.count*3),M=p.g.children[0].matrixWorld;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);b[3*i]=v.x;b[3*i+1]=v.y;b[3*i+2]=v.z}
let s='';const u=new Uint8Array(b.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));out.push({id:p.id,i:p.i,u:p.u,fr:!!p.front,ez:p.ez,key:p.key,n:P.count,d:btoa(s)})}
m.root.parent.remove(m.root);return{parts:out,px:m.px,xc:m.xc,xR:m.xR,X:m.X}}"""
sv=subprocess.Popen(['node',os.path.join(H,'..','scripts','serve.mjs'),'8129'],stdout=subprocess.DEVNULL);time.sleep(1)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page(viewport={'width':1200,'height':800});g.goto('http://localhost:8129/');g.wait_for_function('window.__g&&window.__t&&__t.R',timeout=60000)
        for pr in('SAGP','SASP','SAAP','SAWC'):
            g.click(f'[data-p={pr}]');time.sleep(1)
            for K,F in(('all',{}),('low',{'xr':.8,'yt':.5}),('top',{'xr':.8,'yt':.5})):
                r=g.evaluate(JS,{'K':K,'F':F});Z={};meta=[]
                for j,q in enumerate(r['parts']):Z[f'p{j}']=np.frombuffer(base64.b64decode(q.pop('d')),np.float32).reshape(-1,3);meta.append(q)
                np.savez_compressed(f'{G}/{pr}_{K}.npz',**Z);json.dump({'parts':meta,**{k:r[k] for k in('px','xc','xR','X')}},open(f'{G}/{pr}_{K}.json','w'));print(pr,K,len(meta),'개 부품')
        b.close()
finally:sv.kill()
