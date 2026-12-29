import bpy,math,sys,random,json,numpy as np,mathutils,time
from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:]; PR,K,VAR,OUT=A[0],A[1],A[2],A[3]; RW,RH,SPP=int(A[4]),int(A[5]),int(A[6]); PLATE=VAR=='plate'; PANO=K[4:] if K.startswith('pano') else ''; K='all' if PANO else K # 360° 사진: panoA 정면, panoB 벽 가까이
random.seed(3); H=2.7
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; C=S.cycles; C.device='CPU'; C.samples=SPP; C.use_denoising=True; C.denoiser='OPENIMAGEDENOISE'; C.denoising_input_passes='RGB_ALBEDO_NORMAL'
C.max_bounces=12; C.diffuse_bounces=4; C.glossy_bounces=4; C.transmission_bounces=10; C.transparent_max_bounces=16; C.caustics_reflective=False; C.caustics_refractive=False; C.sample_clamp_indirect=4; C.use_adaptive_sampling=True; C.adaptive_threshold=.015; C.blur_glossy=.6; C.use_light_tree=True
S.render.resolution_x,S.render.resolution_y=RW,RH; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - High Contrast'; S.render.use_persistent_data=True
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[1].default_value=0
class N:
    def __init__(s,m): s.t=m.node_tree; s.n=s.t.nodes; s.b=s.n.get('Principled BSDF')
    def add(s,ty,**k):
        x=s.n.new(ty)
        for a,v in k.items():
            if a.startswith('i_'): x.inputs[a[2:].replace('_',' ')].default_value=v
            else: setattr(x,a,v)
        return x
    def ln(s,a,b): s.t.links.new(a,b)
    def ramp(s,f,st):
        r=s.add('ShaderNodeValToRGB'); e=r.color_ramp.elements
        while len(e)>1:e.remove(e[-1])
        e[0].position,e[0].color=st[0][0],(*st[0][1],1)
        for p,c in st[1:]: q=e.new(p); q.color=(*c,1)
        s.ln(f,r.inputs[0]); return r.outputs[0]
    def noise(s,co,sc,det=4,rough=.55,dist=0): x=s.add('ShaderNodeTexNoise',i_Scale=sc,i_Detail=det,i_Roughness=rough,i_Distortion=dist); s.ln(co,x.inputs['Vector']); return x.outputs[0]
    def bump(s,h,st,d,nor=None):
        b=s.add('ShaderNodeBump',i_Strength=st,i_Distance=d); s.ln(h,b.inputs['Height'])
        if nor: s.ln(nor,b.inputs['Normal'])
        return b.outputs[0]
    def mr(s,f,a,b,c=0,d=1): x=s.add('ShaderNodeMapRange'); s.ln(f,x.inputs[0]); x.inputs[1].default_value=c;x.inputs[2].default_value=d;x.inputs[3].default_value=a;x.inputs[4].default_value=b; return x.outputs[0]
def mat(name,col=(.8,)*3,rough=.5,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=N(m); n.b.inputs['Base Color'].default_value=(*col,1); n.b.inputs['Roughness'].default_value=rough; n.b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): n.b.inputs[a.replace('_',' ')].default_value=v
    co=n.add('ShaderNodeNewGeometry').outputs['Position']; return m,n,co
def steel(name,col,rough,metal=1,sc=60,bev=.0003):
    m,n,co=mat(name,col,rough,metal); a=n.noise(co,sc,6,.6); b=n.noise(co,7,3); mx=n.add('ShaderNodeMath',operation='MULTIPLY'); n.ln(a,mx.inputs[0]); n.ln(b,mx.inputs[1]); n.ln(n.mr(mx.outputs[0],rough*.72,rough*1.45,.12,.42),n.b.inputs['Roughness'])
    if K!='all': bv=n.add('ShaderNodeBevel',samples=6,i_Radius=bev); n.ln(n.bump(a,.05,.0002,bv.outputs[0]),n.b.inputs['Normal'])
    else: n.ln(n.bump(a,.04,.0003),n.b.inputs['Normal'])
    return m
M={}
# ---- 벽체 재료
def galv(name,base):
    if K=='all': return mat(name,tuple(c*.92 for c in base),.36,1)[0]
    m,n,co=mat(name,base,.34,1); v=n.add('ShaderNodeTexVoronoi',feature='F1',i_Scale=150.0); n.ln(co,v.inputs['Vector']); sp=n.add('ShaderNodeSeparateColor'); n.ln(v.outputs['Color'],sp.inputs[0]); n.ln(n.ramp(sp.outputs[0],[(0,tuple(c*.93 for c in base)),(1,tuple(min(1,c*1.05) for c in base))]),n.b.inputs['Base Color']); n.ln(n.mr(sp.outputs[1],.30,.40),n.b.inputs['Roughness'])
    if K!='all': bv=n.add('ShaderNodeBevel',samples=6,i_Radius=.0003); n.ln(bv.outputs[0],n.b.inputs['Normal'])
    return m
M['base']=steel('base',(.055,.058,.064),.42,.35); g=galv('galv',(.62,.635,.65)); M['slide']=g; M['stud']=g; M['tf']=g; M['rein']=g; M['curl']=g
M['tc']=steel('tc',(.60,.61,.62),.36,.2); z=steel('zinc',(.70,.69,.66),.24,1,130); M['lo']=M['up']=galv('gv2',(.56,.575,.59)); M['pin']=M['nutA']=M['nutB']=M['wsh']=M['nail']=M['scr']=z
def brushed(name,col,rough):
    if K=='all': return mat(name,tuple(c*.92 for c in col),.30,1)[0]
    m,n,co=mat(name,col,rough,1); mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.018,1,1); n.ln(co,mp.inputs[0]); a=n.noise(mp.outputs[0],1500,3,.6); n.ln(n.mr(a,rough*.8,rough*1.35,.3,.7),n.b.inputs['Roughness']); bv=n.add('ShaderNodeBevel',samples=6,i_Radius=.00035)
    if K!='all': n.ln(n.bump(a,.02,.0001,bv.outputs[0]),n.b.inputs['Normal'])
    return m
def anod(name,col,rough):
    m,n,co=mat(name,col,rough,1); a=n.noise(co,900,3,.6); n.ln(n.mr(a,rough*.92,rough*1.08,.3,.7),n.b.inputs['Roughness'])
    if K!='all': bv=n.add('ShaderNodeBevel',samples=6,i_Radius=.0004); n.ln(n.bump(a,.035,.00008,bv.outputs[0]),n.b.inputs['Normal'])
    return m
def powder(name,col,rough):
    m,n,co=mat(name,col,rough,0,Coat_Weight=.15,Coat_Roughness=.35); a=n.noise(co,650,2,.5)
    if K!='all': bv=n.add('ShaderNodeBevel',samples=6,i_Radius=.0005); n.ln(n.bump(a,.03,.0004,bv.outputs[0]),n.b.inputs['Normal'])
    return m
al=anod('alu',(.74,.745,.75),.42); al.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.62; char=powder('char',(.040,.042,.046),.42)
for k in('gch','gche','bead','beade','bar'): M[k]=al
if PR in('SAAP','SASP'): M['tf']=al
if PR in('SAGP','SAWC'): M['tf']=M['tc']=powder('tcp',(.56,.57,.575),.40)
if PR=='SAAP': M['slide']=M['base']=al
if PR=='SASP': M['slide']=M['base']=char
m,n,co=mat('spring',(.50,.012,.010),.30,0,Coat_Weight=.6,Coat_Roughness=.12); n.ln(n.bump(n.noise(co,900,2),.05,.0002),n.b.inputs['Normal']); M['spring']=m
m,n,co=mat('rub',(.012,.012,.013),.62); n.ln(n.bump(n.noise(co,700,3),.15,.0003),n.b.inputs['Normal']); M['rub']=M['rub2']=M['pvc']=m
M['pad']=mat('pad',(.42,.20,.07),.7)[0]
m,n,co=mat('glass',(.955,.99,.972),.0,0,Transmission_Weight=1,IOR=1.52); M['glass']=m; ged=mat('ged',(.035,.20,.135),.06,0,Coat_Weight=1,Coat_Roughness=.03,Transmission_Weight=.35)[0]
# 분체도장 강판: 아주 잔 귤껍질 결
m,n,co=mat('skin',(.755,.77,.765),.33,0,Coat_Weight=.5,Coat_Roughness=.16); a=n.noise(co,420,2,.5); b=n.noise(co,1.3,2); n.ln(n.bump(a,.012 if K!='all' else .03,.0005,n.bump(b,.035,.004)),n.b.inputs['Normal']); n.ln(n.mr(n.noise(co,5,4),.29,.37,.3,.7),n.b.inputs['Roughness']); M['skin']=m
m,n,co=mat('board',(.70,.66,.58),.9); a=n.noise(co,260,6,.7); n.ln(n.ramp(a,[(.3,(.58,.54,.46)),(.55,(.72,.685,.61)),(.75,(.80,.77,.70))]),n.b.inputs['Base Color']); n.ln(n.bump(a,.35,.0006),n.b.inputs['Normal']); M['board']=m
m,n,co=mat('gyp',(.80,.79,.76),.95); a=n.noise(co,520,8,.75); v=n.add('ShaderNodeTexVoronoi',i_Scale=520.0); n.ln(co,v.inputs['Vector']); n.ln(n.ramp(v.outputs[0],[(.0,(.42,.41,.38)),(.22,(.80,.79,.755)),(1,(.86,.85,.82))]),n.b.inputs['Base Color']); n.ln(n.bump(a,.6,.0008),n.b.inputs['Normal']); M['gyp']=m
# 글라스울: 결이 눌린 노란 섬유
m,n,co=mat('wool',(.80,.52,.10),1,0,Sheen_Weight=.5,Sheen_Roughness=.6,Sheen_Tint=(1,.86,.45,1)); mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,3.2); n.ln(co,mp.inputs[0]); a=n.noise(mp.outputs[0],42,10,.72,2.2); f=n.noise(mp.outputs[0],330,8,.8,3.0); s=n.add('ShaderNodeMath',operation='ADD'); n.ln(a,s.inputs[0]); n.ln(f,s.inputs[1])
n.ln(n.ramp(s.outputs[0],[(.36,(.36,.19,.018)),(.47,(.70,.42,.055)),(.56,(.86,.60,.13)),(.70,(.95,.78,.34))]),n.b.inputs['Base Color']) if 0 else None
q=n.add('ShaderNodeMath',operation='MULTIPLY'); n.ln(s.outputs[0],q.inputs[0]); q.inputs[1].default_value=.5; n.ln(n.ramp(q.outputs[0],[(.36,(.40,.21,.02)),(.46,(.72,.43,.055)),(.54,(.86,.59,.12)),(.66,(.95,.77,.32))]),n.b.inputs['Base Color']); n.ln(n.bump(f,.8,.0025,n.bump(a,1,.012)),n.b.inputs['Normal']); M['wool']=m
fib=mat('fib',(.90,.62,.14),.55,0,Transmission_Weight=0)[0]
# ---- 형상
import os; HERE=os.path.dirname(os.path.abspath(__file__))
J=json.load(open(f'{HERE}/geometry/{PR}_{K}.json')); Z=np.load(f'{HERE}/geometry/{PR}_{K}.npz')
def mesh(name,v,m,smooth=False):
    v=np.stack([v[:,0],-v[:,2],v[:,1]],1); me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],np.arange(len(v)).reshape(-1,3).tolist()); me.materials.append(m); o=bpy.data.objects.new(name,me); S.collection.objects.link(o)
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-6); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free()
    if smooth:
        for p in me.polygons:p.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(34))
    return o
MOV={'slab','ceil','wall'}; FURN=M['skin'].copy()
wools=[]; gl=[]; SKINS=[]
for j,p in enumerate(J['parts']):
    i=p['id']
    if i in MOV or i=='arrow': continue
    if PLATE and i not in('base','nail','tf','tc','scr','bar','lo'): continue
    if K=='all' and PR=='SASP' and i=='wool' and not (VAR=='cut' and p['i']==0): continue
    if VAR=='cut' and p['ez']>0 and ((i=='skin' and p['i'] in(0,1)) or (i=='board' and p['i']==0)): continue
    v=Z[f'p{j}']
    if K=='low' and p['fr'] and VAR!='fin': continue
    o=mesh(i,v,M.get(i,al),i in('pin','nutA','nutB','wsh','nail','scr','spring','gch','bead','tf','slide','base','rein','curl','lo','up'))
    if i=='glass': o.data.materials.append(ged); [setattr(q,'material_index',1) for q in o.data.polygons if abs(q.normal.x)>.5]; gl.append(o)
    if i=='board' and K!='all': o.data.materials.append(M['gyp']); [setattr(q,'material_index',1) for q in o.data.polygons if abs(q.normal.y)<.5]
    if i=='wool': wools.append(o)
    if i=='skin': SKINS.append(o)
def hair(o,n,L,r):
    me=o.data; me.calc_loop_triangles(); T=me.loop_triangles; V=[x.co for x in me.vertices]; F=[t for t in T if (t.normal.x<-.5 and K!='all') or (t.normal.y<-.5 and K=='all') or (abs(t.normal.z)>.5 and K!='all')]
    x0=min(v.x for v in V); ymx=max(v.y for v in V); ymn=min(v.y for v in V); zmx=max(v.z for v in V); zmn=min(v.z for v in V)
    if K!='all':
        F=[t for t in F if (t.normal.x<-.5 and x0<J['xc']+.001) or abs(t.normal.z)>.5]
        if PR=='SASP': F=[t for t in F if t.normal.x<-.5]
    if not F:return
    ar=[t.area for t in F]; tot=sum(ar); cv=bpy.data.hair_curves.new('h'); n=int(n*tot); NP=6; cv.add_curves([NP]*n); pos=np.zeros((n*NP,3),np.float32); rnd=np.random.default_rng(5); pick=rnd.choice(len(F),n,p=np.array(ar)/tot); u=rnd.random((n,2)); u=np.where((u.sum(1)>1)[:,None],1-u,u)
    P=np.array([[V[k] for k in t.vertices] for t in F],np.float32)[pick]; NN=np.array([t.normal for t in F],np.float32)[pick]; b=P[:,0]+(P[:,1]-P[:,0])*u[:,:1]+(P[:,2]-P[:,0])*u[:,1:]-NN*.0015
    d=rnd.normal(size=(n,3)); d[:,2]*=.45; d-=NN*(d*NN).sum(1)[:,None]*.72; d/=np.linalg.norm(d,axis=1)[:,None]; c=rnd.normal(size=(n,3)); c/=np.linalg.norm(c,axis=1)[:,None]; l=L*(.4+rnd.random(n)*1.0); lift=rnd.random(n)**2.2*.0075+.0012
    for k in range(NP):
        t=k/(NP-1)-.5; x=b+d*(l*t)[:,None]+c*(l*.35*(t*t-.1))[:,None]+NN*(lift*(1-(2*t)**2))[:,None]; pos[k::NP]=x
    if PR=='SASP':
        pos[:,1]=np.clip(pos[:,1],ymn+.0006,ymx-.0006)
        if K!='all': pos[:,2]=np.clip(pos[:,2],zmn-.004,zmx+.004)
    cv.points.foreach_set('position',pos.ravel()); at=cv.attributes.new('radius','FLOAT','POINT'); at.data.foreach_set('value',np.full(n*NP,r,np.float32)); cv.materials.append(fib); ho=bpy.data.objects.new('hair',cv); S.collection.objects.link(ho)
for o in ([] if K=='all' and VAR!='cut' else wools[:1] if K=='all' else wools): hair(o,520000 if K!='all' else 60000,.022 if K!='all' else .05,.000055 if K!='all' else .00022)
# ---- 방
def box(n,x0,x1,y0,y1,z0,z1,m,bev=0):
    me=bpy.data.meshes.new(n); v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; me.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); o=bpy.data.objects.new(n,me); S.collection.objects.link(o); me.materials.append(m)
    if bev: d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=3; [setattr(p,'use_smooth',True) for p in me.polygons]
    return o
GL=PR=='SAAP'
if GL: # 나무결 비닐 바닥재
    m,n,co=mat('fl',(.4,.28,.18),.30); br=n.add('ShaderNodeTexBrick',offset=.37,i_Scale=1.0); br.inputs['Mortar Size'].default_value=.0009; br.inputs['Mortar Smooth'].default_value=.1; br.inputs['Brick Width'].default_value=1.2; br.inputs['Row Height'].default_value=.18; br.inputs['Color1'].default_value=(0,0,0,1); br.inputs['Color2'].default_value=(1,1,1,1); br.inputs['Mortar'].default_value=(.5,.5,.5,1); n.ln(co,br.inputs['Vector'])
    cb=n.add('ShaderNodeCombineXYZ'); n.ln(br.outputs['Color'],cb.inputs[2]); va=n.add('ShaderNodeVectorMath',operation='SCALE'); va.inputs['Scale'].default_value=23; n.ln(cb.outputs[0],va.inputs[0]); ad=n.add('ShaderNodeVectorMath',operation='ADD'); n.ln(co,ad.inputs[0]); n.ln(va.outputs[0],ad.inputs[1]); mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.0,17,1); n.ln(ad.outputs[0],mp.inputs[0]); a=n.noise(mp.outputs[0],2.2,9,.66,.9); f=n.noise(mp.outputs[0],16,4,.7)
    b1=n.ramp(a,[(.27,(.135,.082,.050)),(.45,(.245,.160,.102)),(.60,(.315,.215,.142)),(.78,(.385,.275,.190))]); tn=n.add('ShaderNodeMixRGB',blend_type='MULTIPLY'); tn.inputs[0].default_value=1; n.ln(b1,tn.inputs[1]); n.ln(n.ramp(br.outputs['Color'],[(0,(.80,.80,.82)),(1,(1.0,1.0,1.0))]),tn.inputs[2]); mj=n.add('ShaderNodeMixRGB'); n.ln(br.outputs['Fac'],mj.inputs[0]); n.ln(tn.outputs[0],mj.inputs[1]); mj.inputs[2].default_value=(.05,.032,.022,1); n.ln(mj.outputs[0],n.b.inputs['Base Color']); n.ln(n.mr(f,.24,.38,.3,.7),n.b.inputs['Roughness']); n.ln(n.bump(f,.10,.0004,n.bump(n.noise(co,1.2,2),.03,.004)),n.b.inputs['Normal'])
else: # 왁스 먹인 밝은 비닐 바닥재
    m,n,co=mat('fl',(.5,.48,.44),.16,0,Coat_Weight=.4,Coat_Roughness=.10); v=n.add('ShaderNodeTexVoronoi',feature='F1',i_Scale=430.0); n.ln(co,v.inputs['Vector']); sp=n.add('ShaderNodeSeparateColor'); n.ln(v.outputs['Color'],sp.inputs[0]); q0=n.ramp(sp.outputs[0],[(0,(.33,.315,.285)),(.10,(.46,.445,.41)),(.5,(.50,.485,.45)),(.90,(.525,.51,.475)),(1,(.60,.59,.56))])
    br=n.add('ShaderNodeTexBrick',offset=0.0,i_Scale=1.0); br.inputs['Mortar Size'].default_value=.0007; br.inputs['Mortar Smooth'].default_value=.1; br.inputs['Brick Width'].default_value=.6; br.inputs['Row Height'].default_value=.6; mpj=n.add('ShaderNodeMapping'); mpj.inputs['Location'].default_value=(.25,.12,0); n.ln(co,mpj.inputs[0]); n.ln(mpj.outputs[0],br.inputs['Vector']); mj=n.add('ShaderNodeMixRGB'); n.ln(br.outputs['Fac'],mj.inputs[0]); n.ln(q0,mj.inputs[1]); mj.inputs[2].default_value=(.27,.255,.23,1); tn=n.add('ShaderNodeMixRGB',blend_type='MULTIPLY'); tn.inputs[0].default_value=1; n.ln(mj.outputs[0],tn.inputs[1]); n.ln(n.ramp(n.noise(co,.8,4),[(.3,(.93,.925,.92)),(.7,(1,1,1))]),tn.inputs[2]); n.ln(tn.outputs[0],n.b.inputs['Base Color']); n.ln(n.mr(n.noise(co,1.8,7,.66),.10,.24,.34,.68),n.b.inputs['Roughness']); n.ln(n.bump(n.noise(co,1.1,3),.10,.006),n.b.inputs['Normal'])
terr=m
def plaster(name,col,b=.10):
    m,n,co=mat(name,col,.82); a=n.noise(co,190,5,.6); c=n.noise(co,2.2,3); n.ln(n.bump(a,b,.0008,n.bump(c,.12,.006)),n.b.inputs['Normal']); h=n.noise(co,1.1,4); n.ln(n.ramp(h,[(.3,tuple(x*.965 for x in col)),(.7,col)]),n.b.inputs['Base Color']); return m
wh=plaster('wh',(.78,.78,.77)); cw=plaster('cw',(.84,.84,.835),.05)
# 흰 천장 타일(300x600): 가는 줄눈과 벌레 무늬 구멍
m,n,co=mat('tile',(.82,.82,.81),.9); br=n.add('ShaderNodeTexBrick',offset=0.0,i_Scale=1.0); br.inputs['Mortar Size'].default_value=.0016; br.inputs['Mortar Smooth'].default_value=.6; br.inputs['Brick Width'].default_value=.6; br.inputs['Row Height'].default_value=.3; mpj=n.add('ShaderNodeMapping'); mpj.inputs['Location'].default_value=(.1,.06,0); n.ln(co,mpj.inputs[0]); n.ln(mpj.outputs[0],br.inputs['Vector']); a=n.noise(co,130,5,.75,1.4); pt=n.mr(a,1,0,.36,.44); inv=n.add('ShaderNodeMath',operation='SUBTRACT'); inv.inputs[0].default_value=1; n.ln(br.outputs['Fac'],inv.inputs[1]); q1=n.ramp(pt,[(0,(.82,.82,.81)),(1,(.62,.62,.61))]); mj=n.add('ShaderNodeMixRGB'); n.ln(br.outputs['Fac'],mj.inputs[0]); n.ln(q1,mj.inputs[1]); mj.inputs[2].default_value=(.46,.46,.455,1); n.ln(mj.outputs[0],n.b.inputs['Base Color']); iv=n.add('ShaderNodeMath',operation='SUBTRACT'); iv.inputs[0].default_value=1; n.ln(pt,iv.inputs[1]); n.ln(n.bump(inv.outputs[0],.6,.002,n.bump(iv.outputs[0],.5,.0012)),n.b.inputs['Normal']); tile=m
m,n,co=mat('conc',(.42,.415,.405),.72); a=n.noise(co,3,9,.68); f=n.noise(co,120,6,.7); v=n.add('ShaderNodeTexVoronoi',i_Scale=46.0); n.ln(co,v.inputs['Vector']); pit=n.mr(v.outputs[0],0,1,.02,.09); n.ln(n.ramp(a,[(.25,(.30,.295,.285)),(.5,(.42,.415,.40)),(.75,(.53,.525,.51))]),n.b.inputs['Base Color']); n.ln(n.bump(pit,.5,.003,n.bump(f,.22,.001)),n.b.inputs['Normal']); conc=m
blk=mat('blk',(.022,.023,.025),.40)[0]
m,n,co=mat('oak',(.5,.3,.15),.42); oi=n.add('ShaderNodeObjectInfo'); mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(26,26,1.1); vv=n.add('ShaderNodeCombineXYZ'); n.ln(oi.outputs['Random'],vv.inputs[2]); va=n.add('ShaderNodeVectorMath',operation='SCALE'); va.inputs['Scale'].default_value=37; n.ln(vv.outputs[0],va.inputs[0]); ad=n.add('ShaderNodeVectorMath',operation='ADD'); n.ln(co,ad.inputs[0]); n.ln(va.outputs[0],ad.inputs[1]); n.ln(ad.outputs[0],mp.inputs[0]); a=n.noise(mp.outputs[0],1.6,8,.62,.8); f=n.noise(mp.outputs[0],9,4,.7); n.ln(n.ramp(a,[(.28,(.23,.115,.05)),(.46,(.40,.225,.105)),(.6,(.50,.30,.15)),(.78,(.58,.375,.205))]),n.b.inputs['Base Color']); n.ln(n.bump(f,.12,.0006),n.b.inputs['Normal']); n.ln(n.mr(f,.34,.52,.3,.7),n.b.inputs['Roughness']); oak=m
FX0,FX1,FY0,FY1=-3.3,7.2,-7.6,5.5
box('floor',FX0-.2,FX1+.2,FY0-.2,FY1+.2,-.2,0,terr)
# ==== 실제 시공 현장: 사무실 복도(강판·석고·벽체 마감) / 검은 루버 천장 회의실(유리) ====
def emit(col,st):
    m=bpy.data.materials.new('em'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=st; o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); return m
WARM=(1,.945,.87); NEU=(1,.985,.955)
white=mat('white',(.80,.80,.79),.35)[0]; alw=mat('alw',(.72,.725,.73),.35,1)[0]; dark=mat('dark',(.012,.012,.013),.6)[0]; chrome=mat('chrome',(.78,.78,.77),.14,1)[0]; wpl=mat('wpl',(.84,.84,.83),.35)[0]
def cyl(x,y,z0,z1,r,m,bev=.002):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=z1-z0,location=(x,y,(z0+z1)/2)); o=bpy.context.object; o.data.materials.append(m)
    if bev: d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=3; [setattr(q,'use_smooth',len(q.vertices)==4) for q in o.data.polygons]
    return o
def area(x,y,z,sx,sy,pw,col=NEU,gl=False):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=pw; l.color=col; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=(x,y,z); o.visible_glossy=gl; o.visible_camera=False; o.visible_transmission=False; return o
def panel(x,y,sx,sy,pw,st=9): # 매입 LED 평판등
    box('lf',x-sx/2-.012,x+sx/2+.012,y-sy/2-.012,y+sy/2+.012,H-.003,H+.01,wpl,.001); box('le',x-sx/2,x+sx/2,y-sy/2,y+sy/2,H-.0045,H+.002,emit(NEU,st)); area(x,y,H-.012,sx,sy,pw)
def down(x,y,pw,tx=None,ty=None,r=.045,ang=86,z=None,ring=None):
    z=H if z is None else z; l=bpy.data.lights.new('s','SPOT'); l.energy=pw; l.spot_size=math.radians(ang); l.spot_blend=.9; l.shadow_soft_size=.04; l.color=WARM; o=bpy.data.objects.new('s',l); S.collection.objects.link(o); o.location=(x,y,z-.014)
    if tx is not None: o.rotation_euler=(Vector((tx,ty,.9))-o.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.mesh.primitive_torus_add(major_radius=r+.006,minor_radius=.007,major_segments=48,minor_segments=10,location=(x,y,z-.001)); bpy.context.object.data.materials.append(ring or wpl); bpy.ops.mesh.primitive_circle_add(vertices=48,radius=r,fill_type='NGON',location=(x,y,z-.0012)); bpy.context.object.data.materials.append(emit(WARM,7))
def tube(P,r,m,cyc=False,res=5):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.resolution_u=14; s=cu.splines.new('BEZIER'); s.bezier_points.add(len(P)-1); s.use_cyclic_u=cyc
    for b,p in zip(s.bezier_points,P): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
    cu.materials.append(m); o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); return o
# 메시 등받이 회의 의자
_mesh=None
def chair(x,y,a):
    global _mesh
    if _mesh is None:
        m,n,co=mat('meshb',(.02,.02,.022),.7); tr=n.add('ShaderNodeBsdfTransparent'); mx=n.add('ShaderNodeMixShader'); mx.inputs[0].default_value=.80; o=next(q for q in n.n if q.type=='OUTPUT_MATERIAL'); n.ln(tr.outputs[0],mx.inputs[1]); n.ln(n.b.outputs[0],mx.inputs[2]); n.ln(mx.outputs[0],o.inputs[0]); fb,nf,cf=mat('seat',(.022,.022,.025),.95,0,Sheen_Weight=.4); nf.ln(nf.bump(nf.noise(cf,600,3),.3,.0006),nf.b.inputs['Normal']); _mesh=(m,fb)
    pre=set(bpy.data.objects)
    for k in range(5):
        t=2*math.pi*k/5+.3; c,s=math.cos(t),math.sin(t); tube([(c*.03,s*.03,.125),(c*.17,s*.17,.105),(c*.30,s*.30,.075)],.014,white); w=cyl(c*.30,s*.30,.0,.052,.026,dark,.003); w.rotation_euler=(math.pi/2,0,t); w.scale=(1,1,.7)
    cyl(0,0,.10,.40,.024,alw); cyl(0,0,.375,.415,.075,dark,.01)
    q=box('se',-.235,.235,-.23,.235,.425,.485,_mesh[1],.028)
    # 등받이: 휘어진 메시판과 흰 테
    v=[];f=[];nx,nz=12,12
    for j in range(nz+1):
        for i in range(nx+1):
            u=i/nx*2-1; w=j/nz; hw=.215-.02*w; yy=.235+.075*w+.02*math.sin(w*math.pi)-.045*u*u; v.append((u*hw,yy,.54+.42*w))
    for j in range(nz):
        for i in range(nx): p=j*(nx+1)+i; f.append((p,p+1,p+nx+2,p+nx+1))
    me=bpy.data.meshes.new('bk'); me.from_pydata(v,[],f); me.materials.append(_mesh[0]); [setattr(p,'use_smooth',True) for p in me.polygons]; o=bpy.data.objects.new('bk',me); S.collection.objects.link(o)
    ed=[v[i] for i in(0,6,12)]+[v[6*13+12]]+[v[12*13+i] for i in(12,6,0)]+[v[6*13]]; tube(ed,.013,white,True)
    for s in(-1,1): tube([(s*.10,.20,.42),(s*.245,.12,.47),(s*.285,-.08,.655),(s*.275,.10,.70),(s*.235,.255,.67)],.012,white)
    tube([(0,.10,.41),(0,.25,.43),(0,.275,.56)],.018,white)
    e=bpy.data.objects.new('ch',None); S.collection.objects.link(e)
    for o in bpy.data.objects:
        if o not in pre and o is not e and o.parent is None: o.parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,a)
def glb(f,loc,rot,h):
    pre=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{HERE}/models/{f}.glb'); new=[o for o in bpy.data.objects if o not in pre]; bpy.context.view_layer.update(); pts=[o.matrix_world@Vector(c) for o in new if o.type=='MESH' for c in o.bound_box]; lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)]); s=h/(hi.z-lo.z); e=bpy.data.objects.new('e',None); S.collection.objects.link(e); T=mathutils.Matrix.Translation(loc)@mathutils.Matrix.Rotation(rot,4,'Z')@mathutils.Matrix.Scale(s,4)@mathutils.Matrix.Translation((-(lo.x+hi.x)/2,-(lo.y+hi.y)/2,-lo.z))
    for o in new:
        if o.parent is None: o.parent=e
    e.matrix_world=T; pm=powder('pot',(.060,.062,.066),.55)
    for o in new:
        if o.type=='MESH' and o.name.startswith('pot'): o.data.materials.clear(); o.data.materials.append(pm)
        if o.type=='MESH' and o.name.startswith('firefly'): o.hide_render=True
    for o in new:
        if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
# 벽
if PR!='SAWC':
    box('wL',FX0-.2,-1.8,-.14,.14,0,H,wh,.002); box('wR',1.8,2.7,-.14,.14,0,H,wh,.002)
else: box('wB',FX0-.2,2.7,.0385,.24,0,H,conc,.002)
box('left',FX0-.2,FX0,FY0,FY1,0,H,wh); box('front',FX0,FX1,FY0-.2,FY0,0,H,wh); box('right',FX1,FX1+.2,FY0,FY1,0,H,wh); box('far',FX0,FX1,FY1,FY1+.2,0,H,wh)
for x0,x1,y in((FX0,-1.8,-.14),(1.8,2.7,-.14)):
    if PR!='SAWC': box('sk',x0,x1,y-.010,y,0,.10,blk,.001)
box('sk',FX1-.012,FX1,FY0,FY1,0,.10,blk); box('sk',2.7,FX1,FY1-.012,FY1,0,.10,blk)
def steelwall(x0,x1,y,w=.9): # 뒤쪽에 보이는 강판 칸막이: 검은 줄눈과 걸레받이
    x=x0
    while x<x1-.05: e=min(x+w,x1); box('sp',x+.005,e-.005,y-.05,y,.10,H-.012,M['skin'],.0008); x=e
    box('sb',x0,x1,y-.038,y,0,H,blk)
if not GL:
    box('ce',FX0-.2,FX1+.2,FY0-.2,FY1+.2,H,H+.12,tile)
    for x in(-1.7,.7,3.1,5.5):
        for y in(-2.25,-4.8): panel(x,y,1.2,.3,11,4.5)
    for x,y in((3.6,1.5),(5.8,1.5),(3.6,3.8),(5.8,3.8)): panel(x,y,1.2,.3,9,4.5)
    for x in(-1.35,-.45,.45,1.35): down(x,-.72,8.5,x,-.12)
    steelwall(2.75,FX1,FY1-.02)
    # 복도 끝 강판문
    gd=powder('door',(.20,.215,.225),.40); box('dr',4.05,5.00,FY1-.085,FY1-.07,.012,2.10,gd,.002); box('df1',3.99,4.045,FY1-.10,FY1-.05,0,2.16,alw,.002); box('df2',5.005,5.06,FY1-.10,FY1-.05,0,2.16,alw,.002); box('df3',3.99,5.06,FY1-.10,FY1-.05,2.105,2.16,alw,.002); box('dg',4.68,4.80,FY1-.088,FY1-.084,.95,1.85,dark,.001); tube([(4.14,FY1-.09,1.0),(4.14,FY1-.135,1.0),(4.25,FY1-.135,1.0)],.010,chrome)
    glb('DiffuseTransmissionPlant',(-2.27,-.62,0),.9,1.20)
else:
    # 천장 채널이 붙는 띠와, 그 앞뒤로 이어지는 검은 루버
    box('ce',FX0-.2,FX1+.2,-.42,.42,H,H+.12,mat('cb',(.075,.075,.078),.7)[0]); box('cu',FX0-.2,FX1+.2,FY0-.2,FY1+.2,H+.75,H+.8,mat('cu',(.018,.018,.02),.9)[0])
    lb=powder('lb',(.028,.028,.030),.45)
    for a,b in((FY0,-.42),(.42,FY1)):
        x=FX0
        while x<FX1: box('lo',x,x+.022,a,b,H,H+.10,lb); x+=.13
    blr=mat('blr',(.02,.02,.022),.4)[0]
    for x,y in((-2.0,-1.3),(-.2,-1.3),(1.6,-1.3),(3.4,-1.3),(-1.1,-3.0),(.9,-3.0),(2.9,-3.0),(-.2,-5.0),(2.2,-5.0)): down(x,y,30,r=.055,ang=95,ring=blr)
    for x in(-2.2,-.9,.4,1.7,3.0,4.4,5.8):
        for y in(1.3,3.1): down(x,y,34,r=.055,ang=95,ring=blr)
    for x in(-1.35,.0,1.35): down(x,-.80,14,x,-.12,ring=blr)
    for x in(-2.4,-1.2,0,1.2,2.4,4.0,5.6): down(x,FY1-.75,24,x,FY1-.1,ring=blr)
    area(0,-3.2,H-.02,5.0,3.0,75); area(1.0,2.4,H-.02,6.0,3.2,60)
    steelwall(FX0,FX1,FY1-.02)
    wal,n,co=mat('wal',(.2,.12,.08),.35); mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.1,20,1); n.ln(co,mp.inputs[0]); a=n.noise(mp.outputs[0],2.4,8,.62,.8); n.ln(n.ramp(a,[(.28,(.095,.055,.037)),(.5,(.175,.105,.072)),(.75,(.26,.165,.115))]),n.b.inputs['Base Color'])
    box('mt',-1.75,1.55,1.95,3.05,.712,.742,wal,.006)
    for x in(-1.3,1.1):
        for s in(-1,1): tube([(x,2.5+s*.10,.70),(x,2.5+s*.22,.35),(x,2.5+s*.44,.015)],.020,alw)
        box('mb',x-.03,x+.03,2.35,2.65,.67,.712,alw,.004)
    random.seed(8)
    for x in(-1.25,-.45,.35,1.10): chair(x,1.62+random.uniform(-.05,.05),math.pi+random.uniform(-.25,.25)); chair(x+.05,3.42+random.uniform(-.05,.05),random.uniform(-.2,.2))
    # 안개 시트: 위아래는 투명, 가운데는 불투명
    if VAR=='film':
        m,n,co=mat('film',(.80,.83,.82),.8); sp=n.add('ShaderNodeSeparateXYZ'); n.ln(co,sp.inputs[0]); d=n.add('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(.80,.855,.835,1); t=n.add('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value=(.90,.96,.94,1); mx=n.add('ShaderNodeMixShader'); mx.inputs[0].default_value=.55; n.ln(d.outputs[0],mx.inputs[1]); n.ln(t.outputs[0],mx.inputs[2]); tr=n.add('ShaderNodeBsdfTransparent'); r=n.ramp(n.mr(sp.outputs[2],0,1,.0,2.7),[(.15,(0,0,0)),(.24,(.25,)*3),(.34,(.90,)*3),(.62,(.93,)*3),(.74,(.45,)*3),(.86,(0,0,0))]); m2=n.add('ShaderNodeMixShader'); n.ln(r,m2.inputs[0]); n.ln(tr.outputs[0],m2.inputs[1]); n.ln(mx.outputs[0],m2.inputs[2]); o=next(q for q in n.n if q.type=='OUTPUT_MATERIAL'); n.ln(m2.outputs[0],o.inputs[0])
        for g in gl:
            X=[v.co.x for v in g.data.vertices]; Zz=[v.co.z for v in g.data.vertices]; Yb=max(v.co.y for v in g.data.vertices)+.0006; me=bpy.data.meshes.new('fm'); me.from_pydata([(min(X)+.001,Yb,min(Zz)),(max(X)-.001,Yb,min(Zz)),(max(X)-.001,Yb,max(Zz)),(min(X)+.001,Yb,max(Zz))],[],[(0,1,2,3)]); me.materials.append(m); o=bpy.data.objects.new('fm',me); S.collection.objects.link(o)
# 공용: 스프링클러, 감지기, 콘센트
for x,y in((-.6,-3.4),(2.4,-3.4)):
    cyl(x,y,H-.004,H-.0002,.040,chrome,.001); cyl(x,y,H-.034,H-.003,.008,chrome,.001); cyl(x,y,H-.038,H-.035,.017,chrome,.0008)
if not GL:
    for x,y in((2.05,-1.35),(4.4,-.6)): cyl(x,y,H-.012,H,.055,wpl,.004); cyl(x,y,H-.040,H-.012,.042,wpl,.010); cyl(x,y,H-.043,H-.040,.016,blk,.001)
    cyl(-.45,-1.55,H-.006,H,.115,wpl,.003)
if PR!='SAWC':
    box('sw',2.18,2.26,-.150,-.14,1.14,1.26,wpl,.004); box('sw1',2.19,2.25,-.1535,-.149,1.155,1.198,wpl,.0015); box('sw2',2.19,2.25,-.1535,-.149,1.202,1.245,wpl,.0015); box('so',2.28,2.36,-.150,-.14,.24,.32,wpl,.004)
if PANO: # 둘러볼 때 보이는 방의 나머지: 맞은편 칸막이와 문, 책상, 라운지
    x=FX0
    while x<FX1-.05: e=min(x+.9,FX1); box('fp',x+.005,e-.005,FY0,FY0+.05,.10,H-.012,FURN,.0008); x=e
    box('fb',FX0,FX1,FY0,FY0+.038,0,H,blk); box('sk',FX0,FX0+.012,FY0,FY1,0,.10,blk)
    dk=powder('door2',(.20,.215,.225),.40); D0=1.25; box('dr',D0,D0+.95,FY0+.05,FY0+.075,.012,2.10,dk,.002)
    for a,b,u,v in((D0-.06,D0-.005,0,2.16),(D0+.955,D0+1.01,0,2.16),(D0-.06,D0+1.01,2.105,2.16)): box('df',a,b,FY0+.04,FY0+.095,u,v,alw,.002)
    tube([(D0+.86,FY0+.07,1.0),(D0+.86,FY0+.125,1.0),(D0+.75,FY0+.125,1.0)],.010,chrome)
    top=mat('dtop',(.74,.735,.72),.38)[0]; scr=mat('scr',(.010,.011,.013),.16,0,Coat_Weight=.6,Coat_Roughness=.06)[0]; div=mat('div',(.115,.13,.15),.95,0,Sheen_Weight=.4)[0]
    random.seed(11)
    for ox,oy in((4.35,-3.55),(4.35,-6.05)):
        for i in(0,1):
            for s in(-1,1):
                x=ox+(i-.5)*1.62; y=oy+s*.41; box('dt',x-.80,x+.80,y-.39,y+.39,.712,.738,top,.004)
                for a in(-.74,.74): box('dl',x+a-.022,x+a+.022,y+s*.33-.022,y+s*.33+.022,0,.712,alw,.003)
                box('mo',x-.31,x+.31,y-s*.20-.010,y-s*.20+.010,.89,1.25,scr,.005); box('ms',x-.03,x+.03,y-s*.23-.012,y-s*.23+.012,.745,1.05,alw,.003); box('mf',x-.12,x+.12,y-s*.22-.09,y-s*.22+.09,.738,.748,alw,.004)
                box('kb',x-.21,x+.21,y+s*.10-.06,y+s*.10+.06,.738,.752,white if (i+s)%2 else dark,.004); box('ms2',x+.27,x+.33,y+s*.10-.05,y+s*.10+.05,.738,.765,dark,.012); box('pd',x+.44,x+.68,y+s*.02-.16,y+s*.02+.16,0.08,.60,white,.006)
                chair(x+random.uniform(-.08,.08),y+s*.80,(0 if s>0 else math.pi)+random.uniform(-.35,.35))
        box('dv',ox-1.62,ox+1.62,oy-.012,oy+.012,.60,1.12,div,.004)
    glb('SheenChair',(-2.45,-5.15,0),math.radians(62),.80); glb('SheenChair',(-2.40,-6.65,0),math.radians(118),.80); cyl(-2.05,-5.92,.43,.455,.30,white,.004); cyl(-2.05,-5.92,.012,.43,.022,alw); cyl(-2.05,-5.92,0,.014,.17,alw,.003)
    fab=mat('fabric',(.17,.185,.20),.95,0,Sheen_Weight=.35)[0]
    for o in bpy.data.objects:
        if o.type=='MESH' and 'fabric' in o.name.lower(): o.data.materials.clear(); o.data.materials.append(fab)
    glb('DiffuseTransmissionPlant',(-2.80,-7.05,0),2.1,1.35); glb('DiffuseTransmissionPlant',(6.60,-7.0,0),4.0,1.5)
if VAR=='mask': # 제품 강판만 흰색인 가림판: 앱에서 마감 색을 입힐 때 쓴다
    ew=emit((1,1,1),1); ek=emit((0,0,0),0); et=bpy.data.materials.new('tr'); et.use_nodes=True; t_=et.node_tree; t_.nodes.clear(); b_=t_.nodes.new('ShaderNodeBsdfTransparent'); o_=t_.nodes.new('ShaderNodeOutputMaterial'); t_.links.new(b_.outputs[0],o_.inputs[0])
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE'): m_=ew if o in SKINS else et if o in gl else ek; o.data=o.data.copy(); o.data.materials.clear(); o.data.materials.append(m_)
        if o.type=='LIGHT': o.hide_render=True
    for o in bpy.data.objects:
        for ps in list(getattr(o,'particle_systems',[])): o.modifiers.remove(next(q for q in o.modifiers if q.type=='PARTICLE_SYSTEM'))
    S.view_settings.view_transform='Raw'; S.view_settings.look='None'; C.use_denoising=False
# ---- 카메라
CAM={('all'):((-.55,-5.25,1.18),(.40,0,1.16),25.5,0),('low'):((J['px']-.60,-.60,.285),(J['px']+.040,-.01,.088),78,2.8),('top'):((J['px']-.60,-.62,H-.40),(J['px']+.045,-.01,H-.085),78,2.8)}[K]
cd=bpy.data.cameras.new('c'); co_=bpy.data.objects.new('c',cd); S.collection.objects.link(co_); S.camera=co_; p,t,f,fs=Vector(CAM[0]),Vector(CAM[1]),CAM[2],CAM[3]; co_.location=p; cd.lens=f; cd.sensor_width=36; cd.clip_start=.02
if K=='all': d=t-p; co_.rotation_euler=(math.pi/2,0,-math.atan2(d.x,d.y)); cd.shift_y=.035
else: co_.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler()
if fs: cd.dof.use_dof=True; cd.dof.focus_distance=(Vector((J['px']+.02,-.02,p.z))-p).length*1.0; cd.dof.aperture_fstop=fs*3
if K!='all':
    l=bpy.data.lights.new('k','AREA'); l.energy=5.5; l.size=.6; l.color=NEU; o=bpy.data.objects.new('k',l); S.collection.objects.link(o); o.location=(J['px']-.9,-1.2,1.1 if K=='low' else H-1.0); o.rotation_euler=(Vector((J['px'],0,.1 if K=='low' else H-.1))-o.location).to_track_quat('-Z','Y').to_euler(); o.visible_glossy=False
    l=bpy.data.lights.new('card','AREA'); l.energy=1.6; l.shape='RECTANGLE'; l.size=1.3; l.size_y=.9; l.color=(1,.98,.95); o=bpy.data.objects.new('card',l); S.collection.objects.link(o); zc=.45 if K=='low' else H-.55; o.location=(J['px']-1.5,-.10,zc); o.rotation_euler=(math.pi/2,0,-math.pi/2)
if PANO: # 눈높이에서 사방을 담는 등장방형 카메라. 사진 가운데가 벽 쪽(+y)
    co_.location={'A':(-.10,-3.30,1.50),'B':(.25,-1.30,1.50)}[PANO]; co_.rotation_euler=(math.pi/2,0,0); cd.shift_y=0; cd.type='PANO'; (cd if hasattr(cd,'panorama_type') else cd.cycles).panorama_type='EQUIRECTANGULAR'
S.view_settings.exposure=0 if VAR=='mask' else float(A[7]) if len(A)>7 else {'all':1.65 if GL else .85,'low':1.2 if GL else 1.1,'top':2.15 if GL else 1.1}[K]
S.render.filepath=OUT; S.render.image_settings.file_format='PNG'
bpy.context.view_layer.update(); json.dump({'M':[list(r) for r in co_.matrix_world],'lens':f,'w':36},open(OUT.replace('.png','.json'),'w'))
t0=time.time(); bpy.ops.render.render(write_still=True); print('TIME',round(time.time()-t0,1))
