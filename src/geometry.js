function geoTools(T){const k=.001,phone=false;
 const merge=l=>{let n=0;l=l.map(g=>g.index?g.toNonIndexed():g);for(const g of l)n+=g.attributes.position.count;const p=new Float32Array(n*3),q=new Float32Array(n*3),u=new Float32Array(n*2);let o=0;
   for(const g of l){p.set(g.attributes.position.array,o*3);q.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count}
   for(let i=0;i<n;i++){const X=Math.abs(q[i*3]),Y=Math.abs(q[i*3+1]),Z=Math.abs(q[i*3+2]),a=p[i*3],b=p[i*3+1],c=p[i*3+2];if(Y>=X&&Y>=Z){u[i*2]=a;u[i*2+1]=c}else if(X>=Z){u[i*2]=c;u[i*2+1]=b}else{u[i*2]=a;u[i*2+1]=b}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,3));g.setAttribute('uv',new T.BufferAttribute(u,2));return g};
 const box=(x0,x1,y0,y1,z0,z1)=>new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
 // 모서리를 살짝 굴린 판: 빛이 모서리에 맺힌다
 const slab=(x0,x1,y0,y1,z0,z1,b)=>{const s=new T.Shape([[x0+b,y0+b],[x1-b,y0+b],[x1-b,y1-b],[x0+b,y1-b]].map(p=>new T.Vector2(...p)));return new T.ExtrudeGeometry(s,{depth:Math.max(1e-5,z1-z0-2*b),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2}).translate(0,0,z0+b)};
 const outline=(pts,t,rr)=>{const c=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i],d=pts[i+1],la=Math.hypot(a[0]-b[0],a[1]-b[1]),lb=Math.hypot(d[0]-b[0],d[1]-b[1]),R=Math.min(rr,la/2.1,lb/2.1),p=[b[0]+(a[0]-b[0])/la*R,b[1]+(a[1]-b[1])/la*R],q=[b[0]+(d[0]-b[0])/lb*R,b[1]+(d[1]-b[1])/lb*R];
     for(let j=0;j<=5;j++){const s=j/5;c.push([(1-s)*(1-s)*p[0]+2*s*(1-s)*b[0]+s*s*q[0],(1-s)*(1-s)*p[1]+2*s*(1-s)*b[1]+s*s*q[1]])}}c.push(pts[pts.length-1]);
   const A=[],B=[];c.forEach((p,i)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(c.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*t/2,ny=(b[0]-a[0])/l*t/2;A.push([p[0]+nx,p[1]+ny]);B.push([p[0]-nx,p[1]-ny])});return A.concat(B.reverse())};
 const strip=(pts,t,x0,x1,y0=0,rr=2.2)=>{const s=new T.Shape(outline(pts,t,rr).map(p=>new T.Vector2(-p[0]*k,p[1]*k)));return new T.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false}).rotateY(Math.PI/2).translate(x0,y0,0)};
 const cutp=a=>{if(a[3])return null;const p=a[2];for(let i=0;i<p.length-1;i++)if(p[i][0]>25&&Math.abs(p[i][0]-p[i+1][0])<.1&&Math.abs(p[i][1]-p[i+1][1])>6)return i?p.slice(0,i+1):null;return p};
 const group=(list,x0,x1,y0,cut,o={})=>{for(const a of list){const p=cut?cutp(a):a[2];if(p&&p.length>1)(o[a[0]]=o[a[0]]||[]).push(strip(p,a[1],x0,x1,y0))}return o};
 const lathe=(p,seg=40)=>new T.LatheGeometry(p.map(a=>new T.Vector2(a[0]*k,a[1]*k)),seg);
 class Hx extends T.Curve{constructor(R,y0,y1,n){super();Object.assign(this,{R,y0,y1,n})}getPoint(t){const a=t*Math.PI*2*this.n;return new T.Vector3(Math.cos(a)*this.R*k,(this.y0+(this.y1-this.y0)*t)*k,Math.sin(a)*this.R*k)}}
 const nut=(y0,y1)=>{const s=new T.Shape();for(let i=0;i<=6;i++){const a=i*Math.PI/3+.2;s[i?'lineTo':'moveTo'](Math.cos(a)*12.4*k,Math.sin(a)*12.4*k)}const h=new T.Path();h.absarc(0,0,7.2*k,0,Math.PI*2,true);s.holes.push(h);return new T.ExtrudeGeometry(s,{depth:(y1-y0-2)*k,bevelEnabled:true,bevelSize:.9*k,bevelThickness:1*k,bevelSegments:3,curveSegments:24}).rotateX(-Math.PI/2).translate(0,(y0+1)*k,0)};
 return{merge,box,slab,outline,strip,cutp,group,lathe,Hx,nut}}
