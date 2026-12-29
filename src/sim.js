// 물리 엔진: 패널마다 강체 5자유도(x, y, z, 면내 회전 th, 면외 기울기 ph). 단위 SI, 바닥에 붙은 좌표계.
function makeMotion(p){
  const dt=0.005, T=p.dur, n=Math.round(T/dt)+1, z0=()=>new Float64Array(n);
  let ax=z0(),ay=z0(),az=z0(),cx=z0(),cy=z0(),cz=z0();
  const G=9.80665, env=t=>t<2?(t/2)**2:t<T*0.6?1:Math.exp(-3*(t-T*0.6)/(T*0.4));
  const norm=(a,m)=>{let k=0;for(const v of a)k=Math.max(k,Math.abs(v));if(k>0)for(let i=0;i<a.length;i++)a[i]*=m/k;return a};
  const sdof=(a,Tn,z)=>{const w=2*Math.PI/Tn,o=z0(),m=10,h=dt/m;let u=0,v=0;
    for(let i=1;i<n;i++){for(let j=0;j<m;j++){const g=a[i-1]+(a[i]-a[i-1])*(j+0.5)/m;v+=h*(-g-2*z*w*v-w*w*u);u+=h*v}o[i]=u}return o};
  const quake=seed=>{let s=seed>>>0;const R=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
    const N=()=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(2*Math.PI*R());
    const wg=2*Math.PI*p.fg,zg=0.6,wf=1.6,zf=0.6;let u=0,v=0,q=0,r=0;const o=z0();
    for(let i=0;i<n;i++){const w=N()*env(i*dt);for(let j=0;j<5;j++){const h=dt/5;v+=h*(-w-2*zg*wg*v-wg*wg*u);u+=h*v;const kt=-(2*zg*wg*v+wg*wg*u);r+=h*(-kt-2*zf*wf*r-wf*wf*q);q+=h*r;if(j==4)o[i]=-kt-2*zf*wf*r-wf*wf*q}}
    return o};
  if(p.wave==='cyc'){ // 층간변위 반복: 가속도 없이 변위만 단계적으로 키움
    const steps=[.25,.5,.75,1],c=T/steps.length;
    for(let i=0;i<n;i++){const t=i*dt,k=Math.min(steps.length-1,Math.floor(t/c)),s=steps[k]*Math.sin(2*Math.PI*(t-k*c)/c);cx[i]=s;cy[i]=s}
  }else{
    if(p.wave==='csv'&&p.csv){const r=p.csv;for(let i=0;i<n;i++){const f=i*dt/r.dt,k=Math.floor(f);ax[i]=k+1<r.a.length?r.a[k]+(r.a[k+1]-r.a[k])*(f-k):0}ay=ax.slice();az=ax.slice()}
    else if(p.wave==='sin'){for(let i=0;i<n;i++){const t=i*dt,e=Math.min(1,t/2)*Math.min(1,Math.max(0,(T-t)/2));ax[i]=e*Math.sin(2*Math.PI*p.fs*t)}ay=ax.slice();az=ax.slice()}
    else{ax=quake(p.seed*7+1);ay=quake(p.seed*7+2);az=quake(p.seed*7+3)}
    cx=sdof(ax,p.Tb,0.05);cy=sdof(ay,p.Tb,0.05);cz=sdof(az,0.12,0.05);
    norm(ax,p.pga*G*p.rx);norm(ay,p.pga*G*p.ry);norm(az,p.pga*G*p.rz);
  }
  norm(cx,p.drift*p.H*p.rx);norm(cy,p.drift*p.H*p.ry);norm(cz,p.wave==='cyc'?0:p.dz);
  // 화면 표시용 지반 변위(저주파 제거 이중적분)
  const disp=a=>{const o=z0();let v=0,u=0;for(let i=1;i<n;i++){v=(v+dt*a[i])*(1-dt*1.5);u=(u+dt*v)*(1-dt*1.5);o[i]=u}return o};
  return{dt,n,ax,ay,az,cx,cy,cz,gx:disp(ax),gy:disp(ay)};
}
/* 일반 칸막이용 선택값(없으면 SAPER WALL과 같은 계산)
   kpin  하부 인발 구속 강성(0이면 들림을 막는 것이 없음)   cb  하부 고정부 전단 내력(N, 지지점당)
   ct    상부 고정부 전단 내력(N, 모서리당)                kh, h0  상부 매달림 강성과 초기 장력(이때 F0은 상·하부 씰이 누르는 힘)
   kt, tc 옆 패널과 묶는 강성과 내력 */
function simulate(p,onProg){
  const Kn=p.kpin??p.Kp,cbA=p.cb||0,ctA=p.ct||0,kh=p.kh||0,h0h=p.h0||0,kt=p.kt||0,tc=p.tc||0;
  const M=makeMotion(p),G=9.80665,N=p.n,B=p.B,H=p.H,h=H/2,m=p.m,W=m*G;
  const It=m*(B*B+H*H)/12,Ip=m*H*H/12,s0=B/2-p.inset;
  const h0=Math.min(p.dt||1e-4,0.15/Math.sqrt(8*Math.max(p.Kp,p.Kc,kh,2*kt)/m)),sub=Math.ceil(M.dt/h0-1e-9),dt=M.dt/sub,REC=2,nr=Math.floor((M.n-1)/REC)+1;
  const cd=(K,z)=>2*z*Math.sqrt(K*m/4),Kc=p.Kc,Cc=cd(Kc,p.zc),Kp=p.Kp,Cp=cd(Kp,p.zc),Cs=2*p.zs*Math.sqrt(p.ks*m/2),Kt=1e6,Ct=cd(Kt,0.3),Cn=cd(Kn,p.zc),Ch=cd(kh,.1),Ck=cd(kt,.1);
  const x=new Float64Array(N),y=x.slice(),z=x.slice(),th=x.slice(),ph=x.slice(),vx=x.slice(),vy=x.slice(),vz=x.slice(),vt=x.slice(),vp=x.slice();
  const tx=new Float64Array(2*N),bx=new Float64Array(2*N),by=bx.slice(),Fx=x.slice(),Fy=x.slice(),Fz=x.slice(),Qt=x.slice(),Qp=x.slice(),NT=x.slice();
  const sag=kh?0:p.F0>=W/2?-0:-Math.min(p.gd,p.ks>0?(W/2-p.F0)/p.ks:p.gd);z.fill(sag);
  const V=['x','y','z','th','ph'],rec={};for(const k of V)rec[k]=new Float32Array(nr*N);
  const R={pin:new Float32Array(nr),down:new Float32Array(nr),top:new Float32Array(nr),joint:new Float32Array(nr),slip:new Float32Array(nr),open:new Float32Array(nr)};
  const pf=new Float32Array(nr*2*N),bf=new Float32Array(nr*2*N),jf=new Float32Array(nr*2*(N+1)),wp=new Float64Array(2*N),wb=wp.slice(),wj=new Float64Array(2*N+2),pm=new Float32Array(2*N),dm=pm.slice(),jm=new Float32Array(2*N+2);
  const mx={};for(const k of['pin','down','top','open','joint','slip','edge','side','stop','lift','sway','tfix','tslip','bslip','tie'])mx[k]={v:k==='open'?-1:0,t:0,i:0};
  const hit=(k,v,t,i,c=0)=>{if(v>mx[k].v){mx[k].v=v;mx[k].t=t;mx[k].i=i;mx[k].c=c}};
  const con=(d,v,K,C)=>d>0?Math.max(0,K*d+C*v):0;
  let slipWork=0,bad=false;const tw=new Float64Array(2*N),sw=new Float64Array(2*N);
  const save=(r,t)=>{for(let i=0;i<N;i++){rec.x[r*N+i]=x[i];rec.y[r*N+i]=y[i];rec.z[r*N+i]=z[i];rec.th[r*N+i]=th[i];rec.ph[r*N+i]=ph[i]}};
  save(0);let w={pin:0,down:0,top:-1,joint:-1,slip:0,open:-1};
  for(let k=1;k<M.n&&!bad;k++){
    for(let j=1;j<=sub;j++){
      const f=j/sub,t=(k-1+f)*M.dt,L=a=>a[k-1]+(a[k]-a[k-1])*f,D=a=>(a[k]-a[k-1])/M.dt;
      const ax=L(M.ax),ay=L(M.ay),az=L(M.az),cx=L(M.cx),cy=L(M.cy),cz=L(M.cz),ux=D(M.cx),uy=D(M.cy),uz=D(M.cz);
      for(let i=0;i<N;i++){
        let fx=-m*ax,fy=-m*ay,fz=-m*(G+az),qt=0,qp=0;
        const T=th[i],P=ph[i],xb=x[i]-h*T,vxb=vx[i]-h*vt[i],yb=y[i]-h*P,vyb=vy[i]-h*vp[i],rise=h*(T*T+P*P)/2;
        for(let c=0;c<2;c++){ // 하부 스프링·핀 2조
          const s=c?s0:-s0,a=-s+h*T,d=z[i]-s*T+rise,vd=vz[i]+a*vt[i]+h*P*vp[i];
          const fs=Math.max(0,p.F0-p.ks*d-Cs*vd),fp=con(d,vd,Kn,Cn),fb=con(-d-p.gd,-vd,Kp,Cp),F=fs-fp+fb,nn=fs+(kh||cbA?0:fp)+fb,q=2*i+c;hit('lift',d,t,i,c);
          fz+=F;qt+=F*a;qp+=F*h*P;
          bx[q]+=vxb*dt;by[q]+=vyb*dt;
          const lim=p.mu*nn+cbA,b=Math.hypot(bx[q],by[q]),cap=lim/Kt;
          if(b>cap){const e=cap/b;slipWork+=lim*(b-cap);if(cbA){sw[q]+=b-cap;hit('bslip',sw[q],t,i,c)}bx[q]*=e;by[q]*=e}
          const stick=b<=cap?Ct:0,gx=-Kt*bx[q]-stick*vxb,gy=-Kt*by[q]-stick*vyb;
          fx+=gx;qt+=-h*gx;fy+=gy;qp+=-h*gy;
          if(fp>wp[q])wp[q]=fp;if(fb>wb[q])wb[q]=fb;if(fp>pm[q])pm[q]=fp;if(-d>dm[q])dm[q]=-d;hit('pin',fp,t,i,c);hit('stop',fb,t,i);if(fp>w.pin)w.pin=fp;if(-d>w.down)w.down=-d;hit('down',-d,t,i,c);
        }
        { // 하부 면외 이격, 핀 구멍 유격
          let g=con(yb-p.gb,vyb,Kc,Cc)-con(-yb-p.gb,-vyb,Kc,Cc);fy-=g;qp+=h*g;hit('side',Math.abs(g),t,i);
          g=con(xb-p.slot,vxb,Kc,Cc)-con(-xb-p.slot,-vxb,Kc,Cc);fx-=g;qt+=h*g;
          const sl=Math.hypot(xb,yb);if(sl>w.slip)w.slip=sl;hit('slip',Math.abs(xb),t,i);hit('sway',Math.abs(yb),t,i);
        }
        { // 상부: 면외 이격, 수직 이격, 마찰
          const yt=y[i]+h*P-cy,vyt=vy[i]+h*vp[i]-uy,vxt=vx[i]+h*vt[i]-ux;
          const g=con(yt-p.gt,vyt,Kc,Cc)-con(-yt-p.gt,-vyt,Kc,Cc);fy-=g;qp-=h*g;hit('side',Math.abs(g),t,i);
          const vzt=vz[i]-uz,sp=Math.hypot(vxt,vzt),mf=p.mu*Math.abs(g)*Math.tanh(sp/0.004)/(sp+1e-9);
          fx-=mf*vxt;qt-=h*mf*vxt;fz-=mf*vzt;
          for(let c=0;c<2;c++){const s=c?B/2:-B/2,a=-s-h*T,d=z[i]-s*T-rise-cz,vd=vz[i]+a*vt[i]-h*P*vp[i]-uz,F=con(d-p.gv,vd,Kc,Cc);
            if(F){fz-=F;qt-=F*a;const r=p.mu*F*Math.tanh(vxt/0.004);fx-=r;qt-=h*r}
            if(kh){const q=2*i+c,Fh=Math.max(0,h0h-kh*d-Ch*vd);fz+=Fh;qt+=Fh*a;qp-=Fh*h*P;
              if(p.F0){const g=Math.max(0,p.F0+p.ks*d),r=p.mu*g*Math.tanh(vxt/0.004);fz-=g;qt-=g*a;fx-=r;qt-=h*r}} // 상부 씰은 천장을 같은 힘으로 민다
            if(ctA){const q=2*i+c,cp=ctA/Kt;tx[q]+=vxt*dt;if(Math.abs(tx[q])>cp){const ex=Math.abs(tx[q])-cp;tw[q]+=ex;tx[q]=Math.sign(tx[q])*cp}
              const stick=Math.abs(tx[q])<cp?Ct:0,gx=-Kt*tx[q]-stick*vxt;fx+=gx;qt+=h*gx;hit('tfix',Math.abs(Kt*tx[q])/ctA,t,i,c);hit('tslip',tw[q],t,i,c)}
            if(d>w.top)w.top=d;if(-d>w.open)w.open=-d;hit('top',d,t,i,c);hit('open',-d,t,i,c)}
        }
        Fx[i]=fx;Fy[i]=fy;Fz[i]=fz;Qt[i]=qt;Qp[i]=qp;
      }
      // 패널 조인트와 양 끝 벽 접촉 (모서리 위·아래)
      for(let i=0;i<=N;i++){
        if(!p.ends&&(i===0||i===N))continue;
        for(let c=0;c<2;c++){const e=c?h:-h;
          const l=i>0?x[i-1]+e*th[i-1]:(c?cx:0),r=i<N?x[i]+e*th[i]:(c?cx:0),vl=i>0?vx[i-1]+e*vt[i-1]:(c?ux:0),vr=i<N?vx[i]+e*vt[i]:(c?ux:0);
          const g=(i===0||i===N)?p.ge:p.gj,cl=l-r,F=con(cl-g,vl-vr,Kc,Cc),u=cl/g;
          if(F){if(i>0){Fx[i-1]-=F;Qt[i-1]-=F*e}if(i<N){Fx[i]+=F;Qt[i]+=F*e}if(F>wj[2*i+c])wj[2*i+c]=F;if(F>jm[2*i+c])jm[2*i+c]=F;hit('edge',F,t,i,c)}
          if(u>w.joint)w.joint=u;hit('joint',u,t,i,c)}
      }
      if(kt)for(let i=1;i<N;i++){const lim=v=>Math.max(-tc,Math.min(tc,v)),b2=B/2;
        for(let c=0;c<2;c++){const e=c?h:-h,F=lim(kt*(x[i-1]+e*th[i-1]-x[i]-e*th[i])+Ck*(vx[i-1]+e*vt[i-1]-vx[i]-e*vt[i]));Fx[i-1]-=F;Qt[i-1]-=F*e;Fx[i]+=F;Qt[i]+=F*e;hit('tie',Math.abs(F)/tc,t,i)}
        const V=lim(kt*(z[i-1]-b2*th[i-1]-z[i]-b2*th[i])+Ck*(vz[i-1]-b2*vt[i-1]-vz[i]-b2*vt[i]));Fz[i-1]-=V;Qt[i-1]+=V*b2;Fz[i]+=V;Qt[i]+=V*b2;hit('tie',Math.abs(V)/tc,t,i);
        for(let c=0;c<2;c++){const e=c?h:-h,Y=lim(kt*(y[i-1]+e*ph[i-1]-y[i]-e*ph[i])+Ck*(vy[i-1]+e*vp[i-1]-vy[i]-e*vp[i]));Fy[i-1]-=Y;Qp[i-1]-=Y*e;Fy[i]+=Y;Qp[i]+=Y*e}}
      for(let i=0;i<N;i++){vx[i]+=dt*Fx[i]/m;vy[i]+=dt*Fy[i]/m;vz[i]+=dt*Fz[i]/m;vt[i]+=dt*Qt[i]/It;vp[i]+=dt*Qp[i]/Ip;
        x[i]+=dt*vx[i];y[i]+=dt*vy[i];z[i]+=dt*vz[i];th[i]+=dt*vt[i];ph[i]+=dt*vp[i]}
    }
    if(!(Math.abs(x[0])<5))bad=true;
    if(k%REC===0){const r=k/REC;save(r);for(const q in R)R[q][r]=w[q];pf.set(wp,r*2*N);bf.set(wb,r*2*N);jf.set(wj,r*(2*N+2));wp.fill(0);wb.fill(0);wj.fill(0);w={pin:0,down:-1,top:-1,joint:-9,slip:0,open:-1}}
    if(onProg&&k%200===0)onProg(k/M.n);
  }
  const dec=a=>{const o=new Float32Array(nr);for(let i=0;i<nr;i++)o[i]=a[i*REC];return o};
  const mo={};for(const k of['ax','ay','az','cx','cy','cz','gx','gy'])mo[k]=dec(M[k]);
  const pk={};for(const k in mo){pk[k]=0;for(const v of M[k])pk[k]=Math.max(pk[k],Math.abs(v))}
  return{pf,bf,jf,pm,dm,jm,pk,n:N,nr,fdt:M.dt*REC,rec,R,mx,mo,slipWork,bad,sag};
}
if(typeof module!=='undefined')module.exports={makeMotion,simulate};
