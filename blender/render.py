import bpy,math,sys,random,json,numpy as np,mathutils,time
from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:]; PR,K,VAR,OUT=A[0],A[1],A[2],A[3]; RW,RH,SPP=int(A[4]),int(A[5]),int(A[6]); PLATE=VAR=='plate'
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
    m,n,co=mat(name,base,.34,1); v=n.add('ShaderNodeTexVoronoi',feature='F1',i_Scale=95.0); n.ln(co,v.inputs['Vector']); sp=n.add('ShaderNodeSeparateColor'); n.ln(v.outputs['Color'],sp.inputs[0]); n.ln(n.ramp(sp.outputs[0],[(0,tuple(c*.80 for c in base)),(1,tuple(min(1,c*1.10) for c in base))]),n.b.inputs['Base Color']); n.ln(n.mr(sp.outputs[1],.26,.46),n.b.inputs['Roughness'])
    if K!='all': bv=n.add('ShaderNodeBevel',samples=6,i_Radius=.0003); n.ln(bv.outputs[0],n.b.inputs['Normal'])
    return m
M['base']=steel('base',(.055,.058,.064),.42,.35); g=galv('galv',(.62,.635,.65)); M['slide']=g; M['stud']=g; M['tf']=g; M['rein']=g; M['curl']=g
M['tc']=steel('tc',(.60,.61,.62),.36,.2); z=steel('zinc',(.70,.69,.66),.24,1,130); M['lo']=M['up']=galv('gv2',(.56,.575,.59)); M['pin']=M['nutA']=M['nutB']=M['wsh']=M['nail']=M['scr']=z
def brushed(name,col,rough):
    if K=='all': return mat(name,tuple(c*.92 for c in col),.30,1)[0]
    m,n,co=mat(name,col,rough,1); mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.018,1,1); n.ln(co,mp.inputs[0]); a=n.noise(mp.outputs[0],1500,3,.6); n.ln(n.mr(a,rough*.8,rough*1.35,.3,.7),n.b.inputs['Roughness']); bv=n.add('ShaderNodeBevel',samples=6,i_Radius=.00035)
    if K!='all': n.ln(n.bump(a,.02,.0001,bv.outputs[0]),n.b.inputs['Normal'])
    return m
al=brushed('alu',(.80,.805,.81),.27)
for k in('gch','gche','bead','beade','bar'): M[k]=al
if PR in('SAAP','SASP'): M['tf']=al
m,n,co=mat('spring',(.50,.012,.010),.30,0,Coat_Weight=.6,Coat_Roughness=.12); n.ln(n.bump(n.noise(co,900,2),.05,.0002),n.b.inputs['Normal']); M['spring']=m
m,n,co=mat('rub',(.012,.012,.013),.62); n.ln(n.bump(n.noise(co,700,3),.15,.0003),n.b.inputs['Normal']); M['rub']=M['rub2']=M['pvc']=m
M['pad']=mat('pad',(.42,.20,.07),.7)[0]
m,n,co=mat('glass',(.975,.995,.985),.0,0,Transmission_Weight=1,IOR=1.52); M['glass']=m
# 분체도장 강판: 아주 잔 귤껍질 결
m,n,co=mat('skin',(.80,.805,.80),.34,0,Coat_Weight=.25,Coat_Roughness=.22); a=n.noise(co,420,2,.5); b=n.noise(co,1.3,2); n.ln(n.bump(a,.012 if K!='all' else .03,.0005,n.bump(b,.05,.004)),n.b.inputs['Normal']); n.ln(n.mr(n.noise(co,5,4),.29,.42,.3,.7),n.b.inputs['Roughness']); M['skin']=m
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
MOV={'slab','ceil','wall'}
wools=[]
for j,p in enumerate(J['parts']):
    i=p['id']
    if i in MOV or i=='arrow': continue
    if PLATE and i not in('base','nail','tf','tc','scr','bar','lo'): continue
    if K=='all' and PR=='SASP' and i=='wool' and not (VAR=='cut' and p['i']==0): continue
    if VAR=='cut' and p['ez']>0 and ((i=='skin' and p['i'] in(0,1)) or (i=='board' and p['i']==0)): continue
    v=Z[f'p{j}']
    if K=='low' and p['fr'] and VAR!='fin': continue
    o=mesh(i,v,M.get(i,al),i in('pin','nutA','nutB','wsh','nail','scr','spring','gch','bead','tf','slide','base','rein','curl','lo','up'))
    if i=='glass' : pass
    if i=='board' and K!='all': o.data.materials.append(M['gyp']); [setattr(q,'material_index',1) for q in o.data.polygons if abs(q.normal.y)<.5]
    if i=='wool': wools.append(o)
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
# 테라조
m,n,co=mat('terr',(.6,)*3,.16,0,Coat_Weight=.0); cols=[]
def chips(sc,th,pal,seed):
    mp=n.add('ShaderNodeMapping'); mp.inputs['Location'].default_value=(seed,seed*2,seed); n.ln(co,mp.inputs[0]); w=n.noise(mp.outputs[0],sc*1.7,3); ad=n.add('ShaderNodeMixRGB',blend_type='ADD'); ad.inputs[0].default_value=.55/sc; n.ln(mp.outputs[0],ad.inputs[1]); nn=n.add('ShaderNodeTexNoise',i_Scale=sc*1.7); n.ln(mp.outputs[0],nn.inputs['Vector']); n.ln(nn.outputs[1],ad.inputs[2])
    v=n.add('ShaderNodeTexVoronoi',feature='F1',i_Scale=sc,i_Randomness=1.0); n.ln(ad.outputs[0],v.inputs['Vector']); sp=n.add('ShaderNodeSeparateColor'); n.ln(v.outputs['Color'],sp.inputs[0]); t=n.add('ShaderNodeMath',operation='MULTIPLY'); n.ln(sp.outputs[1],t.inputs[0]); t.inputs[1].default_value=th; l=n.add('ShaderNodeMath',operation='LESS_THAN'); n.ln(v.outputs['Distance'],l.inputs[0]); n.ln(t.outputs[0],l.inputs[1]); return l.outputs[0],n.ramp(sp.outputs[0],pal)
bg=n.ramp(n.noise(co,34,8,.7),[(.3,(.50,.49,.47)),(.7,(.60,.59,.57))])
for sc,th,pal,sd in((210,.55,[(0,(.66,.65,.63)),(.5,(.40,.39,.38)),(1,(.74,.72,.69))],1),(85,.52,[(0,(.20,.195,.19)),(.35,(.72,.70,.67)),(.7,(.46,.43,.39)),(1,(.80,.79,.77))],2),(42,.42,[(0,(.76,.75,.73)),(.45,(.26,.25,.245)),(.75,(.58,.52,.45)),(1,(.68,.67,.65))],3)):
    f,c=chips(sc,th,pal,sd); mx=n.add('ShaderNodeMixRGB'); n.ln(f,mx.inputs[0]); n.ln(bg,mx.inputs[1]); n.ln(c,mx.inputs[2]); bg=mx.outputs[0]
br=n.add('ShaderNodeTexBrick',offset=0.0,i_Scale=1.0); br.inputs['Mortar Size'].default_value=.0016; br.inputs['Mortar Smooth'].default_value=.1; br.inputs['Brick Width'].default_value=1.2; br.inputs['Row Height'].default_value=1.2; mpj=n.add('ShaderNodeMapping'); mpj.inputs['Location'].default_value=(.55,.02,0); n.ln(co,mpj.inputs[0]); n.ln(mpj.outputs[0],br.inputs['Vector']); mj=n.add('ShaderNodeMixRGB'); n.ln(br.outputs['Fac'],mj.inputs[0]); n.ln(bg,mj.inputs[1]); mj.inputs[2].default_value=(.21,.205,.195,1); tn=n.add('ShaderNodeMixRGB',blend_type='MULTIPLY'); tn.inputs[0].default_value=1; n.ln(mj.outputs[0],tn.inputs[1]); n.ln(n.ramp(n.noise(co,.55,3),[(.3,(.86,.855,.85)),(.7,(1,1,1))]),tn.inputs[2]); n.ln(tn.outputs[0],n.b.inputs['Base Color']); n.ln(n.mr(n.noise(co,2.6,8,.68),.055,.21,.34,.68),n.b.inputs['Roughness']); n.ln(n.bump(n.noise(co,1.4,2),.05,.004),n.b.inputs['Normal']); terr=m
def plaster(name,col,b=.10):
    m,n,co=mat(name,col,.82); a=n.noise(co,190,5,.6); c=n.noise(co,2.2,3); n.ln(n.bump(a,b,.0008,n.bump(c,.12,.006)),n.b.inputs['Normal']); h=n.noise(co,1.1,4); n.ln(n.ramp(h,[(.3,tuple(x*.965 for x in col)),(.7,col)]),n.b.inputs['Base Color']); return m
wh=plaster('wh',(.80,.79,.775)); cw=plaster('cw',(.84,.84,.835),.05)
m,n,co=mat('conc',(.42,.415,.405),.72); a=n.noise(co,3,9,.68); f=n.noise(co,120,6,.7); v=n.add('ShaderNodeTexVoronoi',i_Scale=46.0); n.ln(co,v.inputs['Vector']); pit=n.mr(v.outputs[0],0,1,.02,.09); n.ln(n.ramp(a,[(.25,(.30,.295,.285)),(.5,(.42,.415,.40)),(.75,(.53,.525,.51))]),n.b.inputs['Base Color']); n.ln(n.bump(pit,.5,.003,n.bump(f,.22,.001)),n.b.inputs['Normal']); conc=m
blk=mat('blk',(.018,.018,.02),.42)[0]
m,n,co=mat('oak',(.5,.3,.15),.42); oi=n.add('ShaderNodeObjectInfo'); mp=n.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(26,26,1.1); vv=n.add('ShaderNodeCombineXYZ'); n.ln(oi.outputs['Random'],vv.inputs[2]); va=n.add('ShaderNodeVectorMath',operation='SCALE'); va.inputs['Scale'].default_value=37; n.ln(vv.outputs[0],va.inputs[0]); ad=n.add('ShaderNodeVectorMath',operation='ADD'); n.ln(co,ad.inputs[0]); n.ln(va.outputs[0],ad.inputs[1]); n.ln(ad.outputs[0],mp.inputs[0]); a=n.noise(mp.outputs[0],1.6,8,.62,.8); f=n.noise(mp.outputs[0],9,4,.7); n.ln(n.ramp(a,[(.28,(.23,.115,.05)),(.46,(.40,.225,.105)),(.6,(.50,.30,.15)),(.78,(.58,.375,.205))]),n.b.inputs['Base Color']); n.ln(n.bump(f,.12,.0006),n.b.inputs['Normal']); n.ln(n.mr(f,.34,.52,.3,.7),n.b.inputs['Roughness']); oak=m
FX0,FX1,FY0,FY1=-3.3,7.2,-7.6,5.5
box('floor',FX0-.2,FX1+.2,FY0-.2,FY1+.2,-.2,0,terr)
# 천장: 매입 선조명 두 줄을 남기고 나눠 만든다
SL=[(-1.75,.055),(-4.1,.055)]+([(2.35,.055)] if PR=='SAAP' else []); ys=[FY0-.2]
for y,w in sorted(SL): ys+= [y-w/2,y+w/2]
ys.append(FY1+.2)
for a,b in zip(ys[::2],ys[1::2]): box('ce',FX0-.2,FX1+.2,a,b,H,H+.12,cw)
def emit(col,st):
    m=bpy.data.materials.new('em'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=st; o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); return m
WARM=(1,.90,.78); NEU=(1,.955,.90)
for y,w in SL: box('sl',FX0+.5,FX1-.5,y-w/2,y+w/2,H+.028,H+.034,emit(NEU,46)); box('slb',FX0+.5,FX1-.5,y-w/2-.02,y+w/2+.02,H+.06,H+.08,blk)
if PR!='SAWC':
    box('wL',FX0-.2,-1.8,-.14,.14,0,H,wh,.002); box('wR',1.8,2.7,-.14,.14,0,H,wh,.002)
else: box('wB',FX0-.2,2.7,.0385,.24,0,H,conc,.002)
box('left',FX0-.2,FX0,FY0,FY1,0,H,conc); box('front',FX0,FX1,FY0-.2,FY0,0,H,wh); box('right',FX1,FX1+.2,FY0,FY1,0,H,wh); box('far',FX0,FX1,FY1,FY1+.2,0,H,wh)
for x0,x1,y in((FX0,-1.8,-.14),(1.8,2.7,-.14)):
    if PR!='SAWC': box('sk',x0,x1,y-.012,y,0,.07,blk,.001)
box('sk',FX1-.012,FX1,FY0,FY1,0,.07,blk); box('sk',2.7,FX1,FY1-.012,FY1,0,.07,blk)
# 뒤쪽 라운지: 나무 루버와 간접조명
for i in range(46): box('lv',2.75+i*.098,2.75+i*.098+.045,FY1-.09,FY1-.02,.0,H,oak,.002)
# 벽을 씻는 매입등
def spot(x,y,tx,ty,tz,pw,ang=62,bl=.75,r=.028,col=WARM):
    l=bpy.data.lights.new('s','SPOT'); l.energy=pw; l.spot_size=math.radians(ang); l.spot_blend=bl; l.shadow_soft_size=r; l.color=col; o=bpy.data.objects.new('s',l); S.collection.objects.link(o); o.location=(x,y,H-.012); o.rotation_euler=(Vector((tx,ty,tz))-o.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.mesh.primitive_torus_add(major_radius=.047,minor_radius=.006,major_segments=48,minor_segments=10,location=(x,y,H-.001)); bpy.context.object.data.materials.append(cw); bpy.ops.mesh.primitive_circle_add(vertices=48,radius=.044,fill_type='NGON',location=(x,y,H-.0006)); bpy.context.object.data.materials.append(emit(WARM,6))
for x in(-1.35,-.45,.45,1.35): spot(x,-.72,x,-.05,1.0,42,78,.95,.035)
for x in(3.4,4.6,5.8): spot(x,FY1-.7,x,FY1-.05,1.2,34)
for x,y in((3.6,1.8),(5.4,1.8),(4.4,-1.4)): spot(x,y,x,y+.01,0,26,80)
# 가구
def glb(f,loc,rot,sc=None,h=None):
    pre=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{HERE}/models/{f}.glb'); new=[o for o in bpy.data.objects if o not in pre]; bpy.context.view_layer.update(); pts=[o.matrix_world@Vector(c) for o in new if o.type=='MESH' for c in o.bound_box]; lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)])
    print(f,'size',[round(x,2) for x in hi-lo]); s=h/(hi.z-lo.z) if h else (sc or 1); e=bpy.data.objects.new('e',None); S.collection.objects.link(e); T=mathutils.Matrix.Translation(loc)@mathutils.Matrix.Rotation(rot,4,'Z')@mathutils.Matrix.Scale(s,4)@mathutils.Matrix.Translation((-(lo.x+hi.x)/2,-(lo.y+hi.y)/2,-lo.z)); 
    for o in new:
        if o.parent is None: o.parent=e
    e.matrix_world=T
    for o in new:
        if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
glb('SheenChair',(2.42,-1.02,0),math.radians(-24),h=.82); glb('SheenChair',(4.7,.6,.012),math.radians(-38),h=.82)
def cyl(x,y,z0,z1,r,m,bev=.002):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=z1-z0,location=(x,y,(z0+z1)/2)); o=bpy.context.object; o.data.materials.append(m); d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=3; [setattr(q,'use_smooth',len(q.vertices)==4) for q in o.data.polygons]; return o
cyl(3.22,-.92,.42,.445,.34,oak,.006); cyl(3.22,-.92,.012,.42,.022,blk); cyl(3.22,-.92,.012,.022,.20,blk); glb('GlassVaseFlowers',(3.22,-.90,.445),0,h=.40)
pre=set(bpy.data.objects); glb('DiffuseTransmissionPlant',(-2.27,-.60,0),.9,h=1.16)
print([mm.name for mm in bpy.data.materials][-14:])
# 러그
m,n,co=mat('rug',(.30,.29,.275),1,0,Sheen_Weight=.3); a=n.noise(co,240,4,.8); n.ln(n.ramp(a,[(.3,(.20,.195,.185)),(.7,(.40,.39,.37))]),n.b.inputs['Base Color']); n.ln(n.bump(a,1,.004),n.b.inputs['Normal'])
rg=box('rug',3.5,6.2,-.5,2.0,0,.012,m,.004); 
if PR=='SAAP':
    for i in range(62): box('lv',FX0+.02+i*.098,FX0+.02+i*.098+.045,FY1-.09,FY1-.02,.0,H,oak,.002)
    for x in(-2.4,-1.2,0,1.2): spot(x,FY1-.7,x,FY1-.05,1.2,34)
    box('mt',-1.35,1.25,1.75,2.85,.712,.74,oak,.004); [cyl(x,2.3,0,.712,.03,blk) for x in(-.95,.85)]; [cyl(x,2.3,0,.012,.30,blk) for x in(-.95,.85)]
    for x,y,a in((-.75,1.25,180),(.45,1.22,172),(-.35,3.4,4),(.75,3.42,-8)): glb('SheenChair',(x,y,0),math.radians(a),h=.80)
chrome=mat('chrome',(.78,.78,.77),.12,1)[0]; wpl=mat('wpl',(.86,.86,.85),.35)[0]
for x,y in((-.9,-2.6),(2.2,-2.6),(5.0,-2.0)):
    cyl(x,y,H-.004,H-.0002,.040,chrome,.001); cyl(x,y,H-.034,H-.003,.008,chrome,.001); cyl(x,y,H-.038,H-.035,.017,chrome,.0008)
for x,y in((.65,-3.1),(3.7,-.6)):
    cyl(x,y,H-.012,H,.055,wpl,.004); cyl(x,y,H-.040,H-.012,.042,wpl,.010); cyl(x,y,H-.043,H-.040,.016,blk,.001)
box('dif',-1.6,1.6,-1.22,-1.185,H-.0008,H+.002,blk); box('dif2',-1.6,1.6,-1.165,-1.13,H-.0008,H+.002,blk); box('dfr',-1.63,1.63,-1.25,-1.10,H-.0006,H+.002,wpl)
if PR!='SAWC':
    box('sw',2.18,2.26,-.150,-.14,1.14,1.26,wpl,.004); box('sw1',2.19,2.25,-.1535,-.149,1.155,1.198,wpl,.0015); box('sw2',2.19,2.25,-.1535,-.149,1.202,1.245,wpl,.0015)
    box('so',2.28,2.36,-.150,-.14,.24,.32,wpl,.004)
for mm in bpy.data.materials:
    if mm.use_nodes and ('elvet' in mm.name or 'abric' in mm.name.lower()):
        nt=mm.node_tree; b=next((q for q in nt.nodes if q.type=='BSDF_PRINCIPLED'),None)
        if b and b.inputs['Base Color'].is_linked:
            L=b.inputs['Base Color'].links[0]; hs=nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.10; hs.inputs['Value'].default_value=.55; nt.links.new(L.from_socket,hs.inputs['Color']); nt.links.new(hs.outputs[0],b.inputs['Base Color'])
        elif b: b.inputs['Base Color'].default_value=(.10,.105,.115,1)
        for k in('Sheen Tint',):
            if k in b.inputs and not b.inputs[k].is_linked: b.inputs[k].default_value=(.6,.62,.66,1)
        if 'Sheen Weight' in b.inputs and not b.inputs['Sheen Weight'].is_linked: b.inputs['Sheen Weight'].default_value=.25
    elif mm.use_nodes and any(w in mm.name.lower() for w in('pot','terra')): print('potmat',mm.name)
# ---- 카메라
CAM={('all'):((-.55,-5.25,1.18),(.40,0,1.16),25.5,0),('low'):((J['px']-.60,-.60,.285),(J['px']+.040,-.01,.088),78,2.8),('top'):((J['px']-.60,-.62,H-.40),(J['px']+.045,-.01,H-.085),78,2.8)}[K]
cd=bpy.data.cameras.new('c'); co_=bpy.data.objects.new('c',cd); S.collection.objects.link(co_); S.camera=co_; p,t,f,fs=Vector(CAM[0]),Vector(CAM[1]),CAM[2],CAM[3]; co_.location=p; cd.lens=f; cd.sensor_width=36; cd.clip_start=.02
if K=='all': d=t-p; co_.rotation_euler=(math.pi/2,0,-math.atan2(d.x,d.y)); cd.shift_y=.035
else: co_.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler()
if fs: cd.dof.use_dof=True; cd.dof.focus_distance=(Vector((J['px']+.02,-.02,p.z))-p).length*1.0; cd.dof.aperture_fstop=fs*3
if K!='all':
    l=bpy.data.lights.new('k','AREA'); l.energy=5.5; l.size=.6; l.color=NEU; o=bpy.data.objects.new('k',l); S.collection.objects.link(o); o.location=(J['px']-.9,-1.2,1.1 if K=='low' else H-1.0); o.rotation_euler=(Vector((J['px'],0,.1 if K=='low' else H-.1))-o.location).to_track_quat('-Z','Y').to_euler(); o.visible_glossy=False
    l=bpy.data.lights.new('card','AREA'); l.energy=1.6; l.shape='RECTANGLE'; l.size=1.3; l.size_y=.9; l.color=(1,.98,.95); o=bpy.data.objects.new('card',l); S.collection.objects.link(o); zc=.45 if K=='low' else H-.55; o.location=(J['px']-1.5,-.10,zc); o.rotation_euler=(math.pi/2,0,-math.pi/2)
S.view_settings.exposure=float(A[7]) if len(A)>7 else 0
S.render.filepath=OUT; S.render.image_settings.file_format='PNG'
bpy.context.view_layer.update(); json.dump({'M':[list(r) for r in co_.matrix_world],'lens':f,'w':36},open(OUT.replace('.png','.json'),'w'))
t0=time.time(); bpy.ops.render.render(write_still=True); print('TIME',round(time.time()-t0,1))
