(()=>{
/* ---------------- data: placeholder crew from js/data.js ---------------- */
const MEMBERS=[
  {name:"Rania Hassan",role:"Captain",bio:"Leads the crew and keeps the ship on course. Loves clear plans and strong coffee.",skills:["Leadership","Planning","Public speaking"],hat:1,patch:0,beard:0,dir:1},
  {name:"Omar Adel",role:"First Mate",bio:"Right hand of the captain. Makes sure every task has a name next to it.",skills:["Coordination","Reports","Problem solving"],hat:0,patch:1,beard:0,dir:-1},
  {name:"Salma Nabil",role:"Gunner",bio:"Builds and breaks things in the IT team. Calm when the build fails.",skills:["Web","Security","Git"],hat:1,patch:0,beard:0,dir:-1},
  {name:"Karim Samy",role:"Quartermaster",bio:"Looks after the crew: onboarding, mood and fair shifts.",skills:["Communication","Events","Mentoring"],hat:1,patch:1,beard:1,dir:1},
  {name:"Mariam Tarek",role:"Cartographer",bio:"Draws the maps: posters, screens and anything that needs to look good.",skills:["UI/UX","Illustration","Branding"],hat:0,patch:0,beard:0,dir:1},
  {name:"Youssef Ali",role:"Navigator",bio:"Plans the workshops and finds the best speakers for each route.",skills:["Teaching","Research","Scheduling"],hat:1,patch:0,beard:1,dir:-1},
  {name:"Nour Khaled",role:"Lookout",bio:"Always watching the horizon with a camera in hand.",skills:["Photography","Video","Social media"],hat:0,patch:1,beard:0,dir:1},
  {name:"Hana Ibrahim",role:"Bosun",bio:"Keeps the deck tidy and the event day running on time.",skills:["Logistics","Teamwork","Budget"],hat:1,patch:0,beard:0,dir:-1}
];
const N=MEMBERS.length;

const cv=document.getElementById('stage'),ctx=cv.getContext('2d');
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const NAVY='#00005B',RED='#C52525';

/* ---------------- the bust outline (side view, facing +x) ---------------- */
const HEAD=[
 [-0.15,0.470],[-0.03,0.500],[0.09,0.480],[0.175,0.425],[0.222,0.335],[0.234,0.245],
 [0.208,0.188],[0.250,0.150],[0.200,0.112],[0.236,0.072],[0.302,0.028],[0.312,-0.006],
 [0.232,-0.030],[0.228,-0.052],[0.258,-0.072],[0.220,-0.098],[0.238,-0.132],[0.192,-0.188],
 [0.152,-0.252],[0.132,-0.342],[0.290,-0.430],[0.760,-0.560],[0.840,-0.930],
 [-0.840,-0.930],[-0.740,-0.560],[-0.250,-0.440],[-0.210,-0.340],[-0.295,-0.255],
 [-0.350,-0.100],[-0.360,0.100],[-0.325,0.300],[-0.250,0.420]
];
const HAT_BRIM=[[-0.500,0.440],[-0.440,0.392],[0.000,0.342],[0.440,0.392],[0.500,0.440],
 [0.420,0.372],[0.000,0.316],[-0.420,0.372]];
const HAT_CROWN=[[-0.262,0.348],[-0.222,0.500],[-0.020,0.548],[0.160,0.512],[0.240,0.420],[0.262,0.348]];

function inPoly(px,py,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
    if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi)) inside=!inside;
  }
  return inside;
}
function distPoly(px,py,poly){
  let best=1e9;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const ax=poly[j][0],ay=poly[j][1],bx=poly[i][0],by=poly[i][1];
    const dx=bx-ax,dy=by-ay,h=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1),0,1);
    best=Math.min(best,Math.hypot(px-ax-dx*h,py-ay-dy*h));
  }
  return best;
}
const ell=(x,y,rx,ry)=>{const k=Math.hypot(x/rx,y/ry);return (k-1)*Math.min(rx,ry)};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const smax=(a,b,k)=>-smin(-a,-b,k);
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const dith=(c,r)=>(BAYER[(r&3)*4+(c&3)]+.5)/16;

function headwear(x,y,v){
  if(v.hat){
    const brim=inPoly(x,y,HAT_BRIM)?-1:1;
    const crown=inPoly(x,y,HAT_CROWN)?-1:1;
    return Math.min(brim,crown);
  }
  let b=ell(x,y-0.30,0.345,0.245);
  b=smax(b,-(y-0.02),.02);
  b=smin(b,ell(Math.abs(x)-0.31,y-0.185,0.07,0.055),.04);
  return b;
}
function beardOf(x,y,v){
  if(!v.beard) return 1;
  return smax(ell(x-0.12,y+0.16,0.245,0.165),-(y+0.06),.03);
}

/* ---------------- build one portrait on the dot grid ---------------- */
let W=0,H=0,cell=5,ps=200,cx=0,cy=0,M=0;
function buildPortrait(v){
  const x0=-1.06,x1=1.06,y0=-1.08,y1=0.76,step=cell/ps;
  const cols=Math.ceil((x1-x0)/step),rows=Math.ceil((y1-y0)/step);
  const mask=new Uint8Array(cols*rows),edge=new Float32Array(cols*rows),wear=new Uint8Array(cols*rows);
  const poly=HEAD.map(([x,y])=>[x*v.dir,y]);
  const polyHat=HAT_BRIM.map(([x,y])=>[x*v.dir,y]).concat(HAT_CROWN.map(([x,y])=>[x*v.dir,y]));
  for(let r=0;r<rows;r++){
    const y=y1-r*step;
    for(let c=0;c<cols;c++){
      const xd=(x0+c*step)*v.dir, id=r*cols+c;
      const inHead=inPoly(xd,y,poly);
      const w=1;
      if(!inHead && w>=0) continue;
      mask[id]=1; wear[id]=(w<0)?1:0;
      const dHead=inHead?distPoly(xd,y,poly):1e9;
      const dHat=(w<0)?distPoly(xd,y,polyHat):1e9;
      edge[id]=Math.min(dHead,dHat);
    }
  }
  const at=(r,c)=>(r<0||c<0||r>=rows||c>=cols)?0:mask[r*cols+c];
  const out=[];
  for(let r=0;r<rows;r++){
    const y=y1-r*step;
    for(let c=0;c<cols;c++){
      const id=r*cols+c, inside=mask[id]===1;
      const nb=at(r-1,c)+at(r+1,c)+at(r,c-1)+at(r,c+1);
      const xd=(x0+c*step)*v.dir;
      let dens=0,red=0;
      if(inside){
        const hat=wear[id]===1;
        const sh=0.56-0.20*xd*v.dir-0.26*y;
        dens=hat?0.84:clamp(sh,0.24,0.90);
        if(edge[id]<step*1.2) dens=0.96;
        if(y<-0.84) dens*=clamp((y+1.00)/0.16,0,1);
        if(hat) red=1;
        if(r%13===0&&c%17===0) red=1;
        if(v.patch&&ell(xd-0.148*v.dir,y-0.150,0.085,0.070)<0){dens=0.95;red=1}
        else if(!hat&&ell(xd-0.145*v.dir,y-0.150,0.058,0.030)<0) dens=0;
      }else if(nb>0) dens=0.24;
      if(dens<=dith(c,r)) continue;
      out.push({x:cx+(x0+c*step)*ps, y:cy+((y1+y0)/2-y)*ps, c:red});
    }
  }
  /* a dotted ring frames the portrait like a ship's medallion */
  const R1=1.00,R2=1.055,acx=cx,acy=cy-0.10*ps;
  for(let ring=0;ring<2;ring++){
    const R=(ring?R2:R1)*ps;
    const n=Math.round(2*Math.PI*R/(cell*1.05));
    for(let k=0;k<n;k++){
      const a=k/n*Math.PI*2+ring*0.06;
      out.push({x:acx+Math.cos(a)*R, y:acy+Math.sin(a)*R, c:(k%16===3)?1:0});
    }
  }
  return out;
}
function resample(list,n){
  const out=new Array(n);
  for(let i=0;i<n;i++) out[i]=list[Math.min(list.length-1,Math.floor(i*list.length/n))];
  return out;
}

/* ---------------- the chain: alternating dotted links hanging down ---------------- */
function buildChain(x0,y0,y1){
  const pitch=Math.max(30,Math.round(Math.min(W,H)*0.058));
  const dots=[];
  let k=0;
  for(let y=y0;y<y1;y+=pitch*0.56,k++){
    const horiz=(k%2)===0;
    const rx=horiz?pitch*0.50:pitch*0.15;
    const ry=horiz?pitch*0.29:pitch*0.45;
    const per=Math.PI*(3*(rx+ry)-Math.sqrt((3*rx+ry)*(rx+3*ry)));
    const n=Math.max(6,Math.round(per/(cell*0.85)));
    const sway=Math.sin(y*0.010)*Math.min(18,W*0.018);
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2;
      dots.push({x:x0+Math.cos(a)*rx+sway, y:y+Math.sin(a)*ry, c:(k%9===4)?1:0});
    }
  }
  return dots;
}
/* ---------------- the anchor in the footer ---------------- */
function anchorSDF(u,v,sw){
  const w=sw||0.022;
  let d=segDist(u,v,0,0.11,0,0.90)-w;
  d=Math.min(d,segDist(u,v,-0.20,0.17,0.20,0.17)-w*0.92);
  d=Math.min(d,Math.abs(Math.hypot(u,v-0.055)-0.052)-w*0.92);
  if(v>0.545) d=Math.min(d,Math.abs(Math.hypot(u,v-0.545)-0.285)-w);
  d=Math.min(d,segDist(u,v,0.275,0.555,0.405,0.470)-w*1.15);
  d=Math.min(d,segDist(u,v,-0.275,0.555,-0.405,0.470)-w*1.15);
  d=Math.min(d,segDist(u,v,0.288,0.545,0.352,0.632)-w*1.05);
  d=Math.min(d,segDist(u,v,-0.288,0.545,-0.352,0.632)-w*1.05);
  return d;
}
function segDist(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,h=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1),0,1);
  return Math.hypot(px-ax-dx*h,py-ay-dy*h);
}
function buildAnchor(){
  const ah=Math.min(H*0.27,W*0.60),cxa=cx,cya=H*0.29;
  const step=cell/ah, sw=Math.max(0.020,step*1.25);
  const out=[];let r=0;
  for(let v=-0.12;v<=1.02;v+=step,r++){
    let c=0;
    for(let u=-0.62;u<=0.62;u+=step,c++){
      const d=anchorSDF(u,v,sw);
      if(d>0) continue;
      if(0.88+d*40<=dith(c,r)) continue;
      out.push({x:cxa+u*ah,y:cya+v*ah,c:0});
    }
  }
  return out;
}

/* ---------------- state + lazy build ---------------- */
let portraits=[],anchorDots=[],chain=[],rnds=[],heroH=0,beatH=0;
const built=new Array(N).fill(false);
function ensure(i){
  if(i<0||i>=N) return;
  if(built[i]) return;
  const raw=buildPortrait(MEMBERS[i]);
  if(!M) M=raw.length;
  portraits[i]=resample(raw,M);
  built[i]=true;
}
function build(){
  const wide=innerWidth>820;
  W=cv.width=innerWidth;H=cv.height=innerHeight;
  heroH=Math.round(H*0.95); beatH=Math.round(H*1.30);
  cell=wide?Math.max(3,Math.round(Math.min(W,H)*0.0058)):Math.max(4,Math.round(Math.min(W,H)*0.0102));
  ps=wide?Math.min(W*0.28,H*0.245):Math.min(W*0.42,H*0.152);
  cx=W*0.5; cy=wide?H*0.49:H*0.335;
  M=0; built.fill(false); portraits=new Array(N);
  ensure(0); ensure(1);
  chain=buildChain(cx,cy+ps*0.86,H+120);
  anchorDots=resample(buildAnchor(),M);
  rnds=new Float32Array(M);for(let i=0;i<M;i++){const a=Math.sin(i*127.1+3.7)*43758.5453;rnds[i]=a-Math.floor(a)}
  document.body.style.height=(heroH+beatH*N+H*1.6)+'px';
  cards.forEach((el,i)=>{
    if(wide){el.style.left=i%2===0?'4vw':'auto';el.style.right=i%2===0?'auto':'4vw';el.style.top='50%';el.style.bottom='auto';el.style.transform='translateY(-50%)'}
  });
}

/* ---------------- cards ---------------- */
const cardsWrap=document.getElementById('cards');
const cards=MEMBERS.map((m,i)=>{
  const el=document.createElement('article');
  el.className='member';
  el.innerHTML=`<div class="card"><span class="idx">0${i+1}</span>
    <span class="role">${m.role}</span>
    <h2>${m.name}</h2>
    <p>${m.bio}</p>
    <div class="skills">${m.skills.map(s=>`<span>${s}</span>`).join('')}</div>
    <span class="more">View profile →</span></div>`;
  cardsWrap.appendChild(el);
  return el;
});

/* ---------------- pointer ---------------- */
const ptr={x:-1e4,y:-1e4,vx:0,vy:0,on:false};
function point(x,y){if(ptr.on){ptr.vx=clamp(x-ptr.x,-70,70);ptr.vy=clamp(y-ptr.y,-70,70)}ptr.x=x;ptr.y=y;ptr.on=true}
addEventListener('pointermove',e=>point(e.clientX,e.clientY),{passive:true});
addEventListener('pointerdown',e=>point(e.clientX,e.clientY),{passive:true});
addEventListener('touchmove',e=>{if(e.touches[0])point(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
addEventListener('touchend',()=>{ptr.on=false;ptr.x=ptr.y=-1e4},{passive:true});
addEventListener('mouseleave',()=>{ptr.on=false;ptr.x=ptr.y=-1e4});
document.getElementById('burger').addEventListener('click',()=>document.getElementById('menu').classList.toggle('open'));

/* ---------------- the scroll film ---------------- */
const hero=document.getElementById('hero'),foot=document.getElementById('foot'),legal=document.getElementById('legal');
const rail=document.getElementById('rail'),railNum=document.getElementById('railNum'),railRole=document.getElementById('railRole'),railBar=document.getElementById('railBar');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const A=0.30,B=0.50,C=0.74,D=0.84;      /* hold · dissolve · chain · hang · converge */
const off=new Float32Array(20000),off2=new Float32Array(20000),vel=new Float32Array(20000),vel2=new Float32Array(20000);

function frame(now){
  if(!M){requestAnimationFrame(frame);return}
  const sy=scrollY;
  const g=(sy-heroH)/beatH;
  let i=Math.floor(g); if(i<0)i=0; if(i>N-1)i=N-1;
  const t=clamp(g-i,0,1);
  ensure(i); ensure(Math.min(N-1,i+1));
  const cur=portraits[i]||portraits[0];
  const target=(i+1<N)?(portraits[i+1]||portraits[i]):anchorDots;

  ctx.clearRect(0,0,W,H);
  const R=Math.min(150,Math.min(W,H)*0.19),R2=R*R;
  const speed=Math.min(1,Math.hypot(ptr.vx,ptr.vy)/34);
  const wd=W>820;
  const ccx=ptr.on?ptr.x:(wd?W*0.62:cx), ccy=ptr.on?ptr.y:(wd?H*0.42:H*0.70);
  const intro=clamp(sy/(heroH*0.85),0,1);          /* dots gather while the hero copy is up */

  for(let j=0;j<M;j++){
    const pA=cur[j],pB=target[j],ch=chain[j%chain.length],r=rnds[j];
    let x=pA.x,y=pA.y,red=pA.c===1;
    if(g<0){
      /* hero: a loose cloud gathers into the first portrait */
      const k=smooth(intro);
      const q=Math.abs(Math.sin(j*12.9898+78.233)*43758.5453)%1;
      const ang=q*6.283+now*0.0003*(0.4+r);
      const rad=40+Math.sqrt(r)*Math.min(W,H)*0.40;
      x=mix(ccx+Math.cos(ang)*rad*1.2, x, k);
      y=mix(ccy+Math.sin(ang)*rad*0.8, y, k);
      const sw=Math.sin(k*Math.PI)*(24+r*70);
      x+=Math.cos(ang+1.6)*sw*(1-k*0.2); y+=Math.sin(ang+1.6)*sw*(1-k*0.2);
      red=false;
      if(r>0.42+0.58*k) continue;
    }else if(t>A){
      const k1=smooth((t-A-r*0.07)/(B-A-0.07));
      if(k1>0){
        const ang=r*6.283+now*0.00032*(0.4+r);
        const rad=45+r*Math.min(W,H)*0.33;
        const clx=ccx+Math.cos(ang)*rad*1.15, cly=ccy+Math.sin(ang)*rad*0.72;
        x=mix(x,clx,k1); y=mix(y,cly,k1);
        const sw=Math.sin(k1*Math.PI)*(26+r*86);
        x+=Math.cos(ang+1.6)*sw; y+=Math.sin(ang+1.6)*sw;
      }
      const k2=smooth((t-B-(j%chain.length)/chain.length*0.10)/(C-B-0.10));
      if(k2>0){
        x=mix(x,ch.x, k2); y=mix(y,ch.y, k2);
        red=ch.c===1;
        if(k2>0.85&&!reduce) x+=Math.sin(now*0.0011+ch.y*0.012)*1.5;
      }
      const k3=smooth((t-D-r*0.09)/(1-D-0.09));
      if(k3>0){x=mix(x,pB.x,k3);y=mix(y,pB.y,k3);red=pB.c===1}
    }else{
      if(!reduce) y+=Math.sin(now*0.0011+j*0.7)*0.7;
    }
    const dx=x+off[j]-ptr.x, dy=y+off2[j]-ptr.y, d2=dx*dx+dy*dy;
    if(d2<R2){
      const d=Math.sqrt(d2)||1,f=1-d/R,push=f*(1.1+speed*2.4);
      vel[j]+=(dx/d)*push*r+(r-0.5)*f*2.6+ptr.vx*f*0.09*r;
      vel2[j]+=(dy/d)*push*r+(r-0.5)*f*2.6+ptr.vy*f*0.09*r;
    }
    vel[j]=(vel[j]-off[j]*0.035)*0.84; vel2[j]=(vel2[j]-off2[j]*0.035)*0.84;
    off[j]+=vel[j]; off2[j]+=vel2[j];
    const px=(x+off[j])|0, py=(y+off2[j])|0;
    if(px<-cell||py<-cell||px>W||py>H) continue;
    ctx.fillStyle=red?RED:NAVY;
    ctx.fillRect(px,py,cell,cell);
  }
  ptr.vx*=0.86; ptr.vy*=0.86;

  /* copy */
  const hOp=clamp(1-sy/(heroH*0.6),0,1);
  hero.style.opacity=hOp; hero.style.visibility=hOp<0.02?'hidden':'visible';
  cards.forEach((el,k)=>{
    const d=g-k;
    const v=clamp((d-0.03)/0.07,0,1)*clamp((0.90-d)/0.12,0,1);
    el.style.opacity=v;
    el.style.visibility=v<0.02?'hidden':'visible';
    el.style.marginTop=v<0.02?'0px':'0px';
  });
  const fOp=clamp((g-(N-0.62))/0.32,0,1);
  foot.style.opacity=fOp; foot.style.visibility=fOp<0.02?'hidden':'visible';
  legal.style.opacity=fOp*0.9;
  rail.style.opacity=clamp(1-sy/(heroH*0.5),0,1)*clamp(1-fOp*1.4,0,1);
  const idx=clamp(Math.round(g),0,N-1);
  railNum.textContent=String(idx+1).padStart(2,'0');
  railRole.textContent=MEMBERS[idx].role;
  railBar.style.width=clamp((g+0.6)/(N+0.2),0,1)*100+'%';
  requestAnimationFrame(frame);
}

let rt;
addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{const k=scrollY;build();scrollTo(0,k)},180)});
build();
requestAnimationFrame(frame);
if(location.hash.startsWith('#g=')){const v=parseFloat(location.hash.slice(3));scrollTo(0,heroH+v*beatH)}
})();
