# Ajustes de velocidad del motor para presentaciones largas (28 láminas).
# El dibujo es el mismo; cambia cómo se calculan los puntos y qué se pinta.
def acelerar(m):
    def c(a, b):
        nonlocal m
        assert m.count(a) == 1, a[:70]
        m = m.replace(a, b)
    # 1. Los puntos del camino se calculan con fórmulas, sin preguntarle miles de veces al navegador
    i = m.index('const sample=p=>{'); j = m.index('const near=')
    m = m[:i] + '''const sample=p=>{
  const k=p.getAttribute('d').match(/[MLHVQCS]|-?[\\d.]+/g),a=[];
  let i=0,cmd='',x=0,y=0,cx=0,cy=0,l=0;
  const n=()=>+k[i++];
  const tramo=(f,pasos)=>{let px=x,py=y;for(let s=1;s<=pasos;s++){const [u,v]=f(s/pasos);l+=Math.hypot(u-px,v-py);a.push([l,u,v]);px=u;py=v}x=px;y=py};
  const cubica=(ax,ay,bx,by,ex,ey)=>{const ox=x,oy=y;tramo(t=>{const q=1-t,A=q*q*q,B=3*q*q*t,C=3*q*t*t,D=t*t*t;return [A*ox+B*ax+C*bx+D*ex,A*oy+B*ay+C*by+D*ey]},90);cx=bx;cy=by};
  const recta=(ex,ey)=>{const ox=x,oy=y;tramo(t=>[ox+(ex-ox)*t,oy+(ey-oy)*t],Math.max(1,Math.ceil(Math.hypot(ex-ox,ey-oy)/4)))};
  while(i<k.length){
    if(/[A-Z]/.test(k[i]))cmd=k[i++];
    if(cmd==='M'){x=n();y=n();a.push([0,x,y])}
    else if(cmd==='L')recta(n(),n());
    else if(cmd==='Q'){const ox=x,oy=y,ax=n(),ay=n(),ex=n(),ey=n();tramo(t=>{const q=1-t;return [q*q*ox+2*q*t*ax+t*t*ex,q*q*oy+2*q*t*ay+t*t*ey]},24)}
    else if(cmd==='C')cubica(n(),n(),n(),n(),n(),n());
    else if(cmd==='S'){const ax=2*x-cx,ay=2*y-cy;cubica(ax,ay,n(),n(),n(),n())}
    else throw Error('camino no previsto: '+cmd);
  }
  return a};
const punto=(S,l)=>{let a=0,b=S.length-1;l=Math.max(0,Math.min(S[b][0],l));while(b-a>1){const h=(a+b)>>1;S[h][0]<=l?a=h:b=h}const p=S[a],q=S[b],f=q[0]>p[0]?(l-p[0])/(q[0]-p[0]):0;return{x:p[1]+(q[1]-p[1])*f,y:p[2]+(q[2]-p[2])*f}};
const lugar=(S,x)=>{let a=0,b=S.length-1;while(a<b){const h=(a+b)>>1;S[h][1]<x?a=h+1:b=h}return a};
''' + m[j:]
    # 2. El punto más cercano se busca solo alrededor de su lámina
    i = m.index('const near='); j = m.index('const RS=')
    m = m[:i] + '''const near=(S,xy)=>{const [x,y]=xy.split(',').map(Number);let b=0,m=1/0;for(let i=lugar(S,x-420),f=Math.min(S.length-1,lugar(S,x+420));i<=f;i++){const [l,u,v]=S[i],d=(u-x)**2+(v-y)**2;if(d<m){m=d;b=l}}return b};
''' + m[j:]
    c("const FLY=[];let PL=0;", "const FLY=[];let PL=0,TS=null;")
    c("const S=sample(trail);PL=", "const S=TS=sample(trail);PL=")
    # 3. Los guiones se dibujan solo en la parte visible
    i = m.index("const dash=(l,on,off)=>"); j = m.index('\n', i)
    m = m[:i] + "const dash=(S,l,on,off,c)=>{const p=on+off,a=Math.floor(S[lugar(S,c-260)][0]/p)*p,z=Math.min(l,S[Math.min(S.length-1,lugar(S,c+1540))][0]);if(z<=a)return '0 99999';let s=a?`0 ${a} `:'';for(let x=a;x<z;x+=p)s+=Math.min(on,z-x)+' '+off+' ';return s+'0 99999'};" + m[j:]
    c("mid.setAttribute('stroke-dasharray',dash(L,10,12));", "mid.setAttribute('stroke-dasharray',dash(RS,L,10,12,c));")
    c("dash(Math.max(0,q-16),2,8)", "dash(TS,Math.max(0,q-16),2,8,c)")
    c("const p=rib.getPointAtLength(L);", "const p=punto(RS,L);")
    c("const a=trail.getPointAtLength(Math.max(0,q-6)),b=trail.getPointAtLength(Math.min(PL,q+6)),m=trail.getPointAtLength(q);", "const a=punto(TS,q-6),b=punto(TS,q+6),m=punto(TS,q);")
    # 4. Las láminas que están fuera de la pantalla no se pintan
    c("let lastL=-1,lastQ=-1;", "let lastL=-1,lastQ=-1,lastC=-1;\nconst cajas=[...world.children].filter(e=>!e.contains(rib)).map(e=>({e,i:Math.floor((parseFloat(e.style.left)+1)/1280),v:null,d:e.style.display}));")
    c("  const L=Math.min(keys(TIP,T),RL);", "  const movio=c!==lastC;lastC=c;\n  if(movio)for(const k of cajas){const v=k.i*1280<c+1540&&k.i*1280+1280>c-260;if(v!==k.v){k.v=v;k.e.style.display=v?k.d:'none'}}\n  const L=Math.min(keys(TIP,T),RL);")
    c("  if(L!==lastL){", "  if(L!==lastL||movio){")
    c("for(const g of segs)g.e.style.strokeDasharray=`0 ${g.s} ${Math.max(0,Math.min(L,g.z)-g.s)} 99999`;", "for(const g of segs){const v=L>g.s&&g.xa<c+1540&&g.xz>c-260;g.e.style.display=v?'':'none';if(v)g.e.style.strokeDasharray=`0 ${g.s} ${Math.max(0,Math.min(L,g.z)-g.s)} 99999`}")
    c("segs.forEach((g,i)=>g.z=i+1<segs.length?segs[i+1].s:RL);", "segs.forEach((g,i)=>{g.z=i+1<segs.length?segs[i+1].s:RL;g.xa=punto(RS,g.s).x;g.xz=punto(RS,g.z).x});")
    c("if(q!==lastQ){", "if(q!==lastQ||movio){")
    return m
