(()=>{
/* ---------------- data: placeholder crew from js/data.js ---------------- */
const MEMBERS=[
  {name:"Rania Hassan",role:"Captain",bio:"Leads the crew and keeps the ship on course. Loves clear plans and strong coffee.",skills:["Leadership","Planning","Public speaking"],photo:"photos/standin-a.svg"},
  {name:"Omar Adel",role:"First Mate",bio:"Right hand of the captain. Makes sure every task has a name next to it.",skills:["Coordination","Reports","Problem solving"],photo:"photos/standin-b.svg"},
  {name:"Salma Nabil",role:"Gunner",bio:"Builds and breaks things in the IT team. Calm when the build fails.",skills:["Web","Security","Git"],photo:"photos/standin-a.svg"},
  {name:"Karim Samy",role:"Quartermaster",bio:"Looks after the crew: onboarding, mood and fair shifts.",skills:["Communication","Events","Mentoring"],photo:"photos/standin-b.svg"},
  {name:"Mariam Tarek",role:"Cartographer",bio:"Draws the maps: posters, screens and anything that needs to look good.",skills:["UI/UX","Illustration","Branding"],photo:"photos/standin-a.svg"},
  {name:"Youssef Ali",role:"Navigator",bio:"Plans the workshops and finds the best speakers for each route.",skills:["Teaching","Research","Scheduling"],photo:"photos/standin-b.svg"},
  {name:"Nour Khaled",role:"Lookout",bio:"Always watching the horizon with a camera in hand.",skills:["Photography","Video","Social media"],photo:"photos/standin-a.svg"},
  {name:"Hana Ibrahim",role:"Bosun",bio:"Keeps the deck tidy and the event day running on time.",skills:["Logistics","Teamwork","Budget"],photo:"photos/standin-b.svg"}
];
const N=MEMBERS.length;

const cv=document.getElementById('stage'),ctx=cv.getContext('2d');
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const NAVY='#00005B',RED='#C52525';

/* one crisp round dot, drawn at device resolution so it stays a circle and
   not a soft square once the phone scales the canvas up */
function makeDot(color,dDev){
  const c=document.createElement('canvas');
  c.width=c.height=dDev;
  const g=c.getContext('2d');
  g.fillStyle=color;
  g.beginPath();g.arc(dDev/2,dDev/2,Math.max(0.5,dDev/2-0.5),0,Math.PI*2);g.fill();
  return c;
}

/* ---------------- photo -> dot portrait ----------------
   Each portrait is sampled from a real photo. To swap a photo, replace the
   file in photos/ with one of the same name (or change that member's one
   "photo:" line above). Nothing else changes. A photo with a transparent
   background uses its alpha as a cut-out; otherwise the face is masked into
   the medallion circle. */
const imgs={};
let loadAll=null;
function preloadPhotos(){
  if(loadAll) return loadAll;
  loadAll=Promise.all(MEMBERS.map(m=>new Promise(res=>{
    const im=new Image();
    im.onload=()=>{imgs[m.photo]=im;res(1)};
    im.onerror=()=>{imgs[m.photo]=null;res(0)};
    im.src=m.photo;
  }))).then(()=>true);
  return loadAll;
}
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const dith=(c,r)=>(BAYER[(r&3)*4+(c&3)]+.5)/16;
function buildPortrait(v){
  const cols=Math.max(12,Math.round(2*ps/cell)),rows=cols;
  const oc=document.createElement('canvas');oc.width=cols;oc.height=rows;
  const o=oc.getContext('2d');
  const cand=[];
  const img=imgs[v.photo];
  if(img){
    const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
    const side=Math.min(iw,ih);
    const sx=clamp(iw*0.5-side/2,0,iw-side),sy=clamp(ih*0.34-side/2,0,ih-side);
    o.drawImage(img,sx,sy,side,side,0,0,cols,rows);
    const d=o.getImageData(0,0,cols,rows).data;
    for(let r=0;r<rows;r++){
      for(let c=0;c<cols;c++){
        const u=((c+0.5)/cols*2-1)*0.985,w=((r+0.5)/rows*2-1)*0.985;
        const rr=Math.hypot(u,w);
        if(rr>1) continue;
        const k=(r*cols+c)*4;
        if(d[k+3]/255<0.45) continue;
        const lum=(0.299*d[k]+0.587*d[k+1]+0.114*d[k+2])/255;
        let dens=(1-lum)*1.08;
        dens*=clamp((1.02-rr)/0.09,0,1);
        cand.push({x:cx+u*ps,y:cy-0.10*ps+w*ps,d:dens});
      }
    }
  }else{
    /* no photo loaded yet: a plain disc keeps the page moving */
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const u=((c+0.5)/cols*2-1),w=((r+0.5)/rows*2-1);
      const rr=Math.hypot(u,w); if(rr>1) continue;
      cand.push({x:cx+u*ps,y:cy-0.10*ps+w*ps,d:0.5+0.4*(1-rr)});
    }
  }
  cand.sort((p,q)=>q.d-p.d);
  const target=Math.round(cols*cols*0.34);
  const out=cand.slice(0,target).map(p=>({x:p.x,y:p.y,c:0}));
  /* a dotted ring frames the portrait like a ship's medallion */
  const R1=1.00,R2=1.055,acx=cx,acy=cy-0.10*ps;
  for(let ring=0;ring<2;ring++){
    const R=(ring?R2:R1)*ps;
    const n=Math.round(2*Math.PI*R/(cell*1.05));
    for(let k=0;k<n;k++){
      const a=k/n*Math.PI*2+ring*0.06;
      out.push({x:acx+Math.cos(a)*R, y:acy+Math.sin(a)*R, c:(k%16===3)?1:0, r:1});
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
let portraits=[],anchorDots=[],chain=[],rnds=[],heroH=0,beatH=0,heroBox=null,heroLift=0;
let dpr=1,dotS=0,dotNavy=null,dotRed=null;
const built=new Array(N).fill(false);
function ensure(i){
  if(i<0||i>=N) return;
  if(built[i]) return;
  const raw=buildPortrait(MEMBERS[i]);
  if(!raw) return;
  if(!M) M=raw.length;
  portraits[i]=resample(raw,M);
  built[i]=true;
}
function build(){
  const wide=innerWidth>820;
  W=innerWidth;H=innerHeight;
  dpr=Math.min(devicePixelRatio||1,3);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  heroH=Math.round(H*0.95); beatH=Math.round(H*1.30);
  cell=wide?Math.max(3,Math.round(Math.min(W,H)*0.0058)):Math.max(4,Math.round(Math.min(W,H)*0.0102));
  /* each dot is a circle about 60% of the grid step, so there are gaps and the
     photo reads through them; never grow the dot to fill the gap */
  const dd=Math.max(2,Math.round(cell*0.60*dpr));
  dotNavy=makeDot(NAVY,dd);dotRed=makeDot(RED,dd);dotS=dd/dpr;
  ps=wide?Math.min(W*0.28,H*0.245):Math.min(W*0.42,H*0.152);
  cx=wide?W*0.545:W*0.5; cy=wide?H*0.49:H*0.335;
  heroLift=wide?0:(H*0.66-cy);
  M=0; built.fill(false); portraits=new Array(N);
  const kids=[...hero.children].map(el=>el.getBoundingClientRect());
  const bx0=Math.min(...kids.map(r=>r.left)),by0=Math.min(...kids.map(r=>r.top));
  const bx1=Math.max(...kids.map(r=>r.right)),by1=Math.max(...kids.map(r=>r.bottom));
  heroBox={x0:bx0-18,y0:by0-14,x1:bx1+18,y1:by1+14};
  preloadPhotos().then(()=>{M=0;built.fill(false);portraits=new Array(N);ensure(0);ensure(1)});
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

/* ---------------- pointer: only reveals the dot layer over the photo ---------------- */
const ptr={x:-1e4,y:-1e4,on:false};
const setPtr=(x,y)=>{ptr.x=x;ptr.y=y;ptr.on=true};
addEventListener('pointermove',e=>setPtr(e.clientX,e.clientY),{passive:true});
addEventListener('pointerdown',e=>setPtr(e.clientX,e.clientY),{passive:true});
addEventListener('touchstart',e=>{if(e.touches[0])setPtr(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
addEventListener('touchmove',e=>{if(e.touches[0])setPtr(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
document.getElementById('burger').addEventListener('click',()=>document.getElementById('menu').classList.toggle('open'));

/* ---------------- the scroll film ---------------- */
const hero=document.getElementById('hero'),foot=document.getElementById('foot'),legal=document.getElementById('legal');
const rail=document.getElementById('rail'),railNum=document.getElementById('railNum'),railRole=document.getElementById('railRole'),railBar=document.getElementById('railBar');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const A=0.30,B=0.50,C=0.74,D=0.84;      /* hold · dissolve · chain · hang · converge */

/* ---------------- the photo under the dots ---------------- */
function drawPhoto(idx,alpha,dy){
  if(alpha<=0.012) return;
  const img=imgs[MEMBERS[idx].photo];
  if(!img) return;
  const R=ps*0.985, acx=cx, acy=cy-0.10*ps+dy;
  const iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height;
  const side=Math.min(iw,ih);
  const sx=clamp(iw*0.5-side/2,0,iw-side), sy=clamp(ih*0.34-side/2,0,ih-side);
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.beginPath(); ctx.arc(acx,acy,R,0,Math.PI*2); ctx.clip();
  ctx.drawImage(img,sx,sy,side,side,acx-R,acy-R,R*2,R*2);
  ctx.restore();
  ctx.globalAlpha=1;
}
function frame(now){
  if(!M){requestAnimationFrame(frame);return}
  const sy=scrollY;
  const g=(sy-heroH)/beatH;
  let i=Math.floor(g); if(i<0)i=0; if(i>N-1)i=N-1;
  const t=clamp(g-i,0,1);
  ensure(i); ensure(Math.min(N-1,i+1));
  const cur=portraits[i]||portraits[0];
  const lastBeat=(i+1>=N);
  const target=lastBeat?anchorDots:(portraits[i+1]||portraits[i]);
  const wd=W>820;
  const hOp=clamp(1-sy/(heroH*0.6),0,1);
  const intro=clamp(sy/(heroH*0.85),0,1);
  const dy=heroLift*(1-smooth(intro));
  const full=smooth((t-(A-0.06))/0.06)*(lastBeat?1:(1-smooth((t-0.94)/0.06)));
  const aCur=1-smooth((t-(A-0.07))/0.07);
  const aNext=lastBeat?0:smooth((t-0.94)/0.06);
  const reveal=wd?168:136;

  ctx.clearRect(0,0,W,H);
  drawPhoto(i,aCur,dy);
  if(!lastBeat) drawPhoto(i+1,aNext,0);

  for(let j=0;j<M;j++){
    const pA=cur[j],pB=target[j],ch=chain[j%chain.length],r=rnds[j];
    let x=pA.x,y=pA.y,red=pA.c===1;
    if(t>A){
      const k1=smooth((t-A-r*0.07)/(B-A-0.07));
      if(k1>0){
        const ang=r*6.283+now*0.00032*(0.4+r);
        const rad=45+r*Math.min(W,H)*(wd?0.33:0.26);
        const clx=cx+Math.cos(ang)*rad*1.15, cly=cy+Math.sin(ang)*rad*0.72;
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
    y+=dy;
    /* the dots keep clear of the hero copy while it is on screen */
    if(hOp>0.02&&heroBox&&x>heroBox.x0&&x<heroBox.x1&&y>heroBox.y0&&y<heroBox.y1) continue;
    let a=1;
    if(full<0.999&&!(pA.r&&pB.r)){
      let spot=0;
      if(ptr.on){
        const d=Math.hypot(x-ptr.x,y-ptr.y);
        spot=clamp(1-d/reveal,0,1); spot=spot*spot*(3-2*spot);
      }
      a=mix(spot,1,full);
      if(a<0.03) continue;
    }
    const px=Math.round(x*dpr)/dpr, py=Math.round(y*dpr)/dpr;
    if(px<-cell||py<-cell||px>W||py>H) continue;
    ctx.globalAlpha=a;
    ctx.drawImage(red?dotRed:dotNavy,px-dotS*0.5,py-dotS*0.5,dotS,dotS);
  }
  ctx.globalAlpha=1;

  /* copy */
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
