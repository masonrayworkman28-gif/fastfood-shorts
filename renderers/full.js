// Full-frame renderer v2: kinetic words, mascot, shake/flash, stickers, scene wipes, confetti.
// Usage: node full.js <slides.json> <out.mp4-frames-dir> [--cover]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const slides = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = process.argv[3];
const COVER = process.argv.includes('--cover');
const FPS = 30;

const __D = process.env.DURS ? JSON.parse(fs.readFileSync(process.env.DURS, 'utf8')) : null; let __di = 0;
function holdFor(text) {
  if (__D) return __D[__di++];
  const words = text.replace(/<br>|\*/g, ' ').trim().split(/\s+/).length;
  return Math.max(1.8, words / 2.8 + 1.05);
}
// timeline
let t0 = 0;
for (const s of slides) { s.start = t0; s.dur = holdFor(s.t); t0 += s.dur; }
const TOTAL = t0;
// scene blocks with sub-slide index
const blocks = [];
slides.forEach((s, i) => {
  const last = blocks[blocks.length - 1];
  if (last && last.scene === s.scene) { last.end = s.start + s.dur; last.slides.push(i); }
  else blocks.push({ scene: s.scene, start: s.start, end: s.start + s.dur, slides: [i] });
});

// Pull the scene library out of scenes.js and wrap it so it can be reused here.
const lib = fs.readFileSync(path.join(__dirname, 'scenes.js'), 'utf8');
let code = lib.slice(lib.indexOf('<script>') + 8, lib.indexOf('window.draw=function'));
code = code.replace('${W}', '1080').replace('${H}', '560');

const NEW = String.raw`
// ---------- part 5 scenes ----------
function tower(x,y,sc,wob){ const stack=[['bun',44],['patty',42],['cheese',16],['patty',42],['cheese',16],['lettuce',18],['patty',42],['cheese',16],['tomato',20],['lettuce',18],['top',92]];
  let g='',yy=0; for(const [n,h] of stack){ g+=layer(n,0,yy); yy-=h; }
  return '<g transform="translate('+x+','+y+') scale('+sc+') rotate('+wob+')">'+g+'</g>'; }
function secret(u,t,k,lu){
  let s=counter();
  s+='<g transform="translate(290,0)"><rect x="-150" y="20" width="300" height="400" rx="34" fill="#1d1b1a" stroke="#8a847d" stroke-width="6"/><rect x="-130" y="44" width="260" height="352" rx="18" fill="#3b1f5e"/>'
   +txt(0,90,'SECRET MENU',30,Y)+txt(0,385,'🔥🔥🔥',30,'#fff')+'</g>';
  s+=tower(290,345,0.62,Math.sin(u*4)*4);
  for(let q=0;q<5;q++){ const ph=(u*0.5+q/5)%1; s+=txt(560+((q*97)%300),400-ph*360,'?',60+((q*13)%30),Y,'middle',900).replace('<text','<text opacity="'+(Math.sin(ph*Math.PI)).toFixed(2)+'"'); }
  // ticket
  const items=k>=1?['2 PATTIES','EXTRA CHEESE','SAUCE ON TOP']:['???','???'];
  s+='<g transform="translate(860,60) rotate(3)"><rect x="-140" y="0" width="280" height="'+(70+items.length*48)+'" rx="8" fill="#F4EFE6"/>'+txt(0,44,'ORDER',30,INK);
  items.forEach((it,i)=>{ const p=k>=1?cl((lu-0.4-i*0.35)/0.2):1; s+='<g opacity="'+p+'">'+txt(-118,96+i*48,it,28,k>=1?'#2E7D32':'#c0392b','start',800)+'</g>'; });
  s+='</g>';
  if(k===0&&lu>1.4) s+=badge(840,330,eob(cl((lu-1.4)/0.25),1.9),'WHAT IS THAT?!',-6,'#E0412F','#fff',36);
  if(k>=1&&lu>1.6) s+=badge(840,380,eob(cl((lu-1.6)/0.25),1.9),'GOT IT!',6,'#5BBF4A','#fff',40);
  return s;
}
function honk(u,t,k,lu){
  let s=counter()+'<rect x="0" y="'+(BASE+40)+'" width="1080" height="8" fill="'+Y+'" opacity=".35"/>';
  s+='<rect x="96" y="250" width="16" height="180" fill="#5d5853"/><rect x="50" y="190" width="108" height="92" rx="12" fill="#2f2b28" stroke="#5d5853" stroke-width="4"/>';
  const cols=['#3C7DD9','#5BBF4A','#E8E2D6','#E0412F'];
  [290,520,750].forEach((x,i)=>{ s+=car(x,cols[i]); });
  const hp=(u*2.2)%1, shake=hp<0.3?Math.sin(u*90)*6:0;
  s+='<g transform="translate('+shake+','+(hp<0.3?-4:0)+')">'+car(980,cols[3])+'</g>';
  if(hp<0.55){ const sc=eob(cl(hp/0.15),2.2); s+=badge(930,190+(Math.floor(u*2.2)%2)*50,sc,'HONK!',(Math.floor(u*2.2)%2?8:-8),'#E0412F','#fff',52);
    for(let w=0;w<3;w++){ const r=40+((hp*3+w/3)%1)*120; s+='<circle cx="1000" cy="330" r="'+r+'" fill="none" stroke="#E0412F" stroke-width="6" opacity="'+(1-r/160).toFixed(2)+'"/>'; } }
  if(k>=1&&lu>1.5) s+=badge(480,120,eob(cl((lu-1.5)/0.25),1.9),'SAME SPEED',-5,Y,INK,44);
  return s;
}
function topCar(x,y,rot,c,n){ return '<g transform="translate('+x+','+y+') rotate('+rot+')"><rect x="-58" y="-32" width="116" height="64" rx="18" fill="'+c+'"/><rect x="12" y="-26" width="22" height="52" rx="6" fill="#9fd3e6"/><rect x="-40" y="-26" width="44" height="52" rx="8" fill="rgba(0,0,0,.18)"/>'+(n?txt(-18,12,n,30,'#fff'):'')+'</g>'; }
function merge(u,t,k,lu){
  let s='<rect x="0" y="0" width="1080" height="560" fill="#121010"/>';
  s+='<path d="M-10 150 H430 C560 150 600 230 700 230 H1090 V370 H700 C600 370 560 450 430 450 H-10 Z" fill="#2c2926"/>';
  s+='<path d="M-10 300 H460" stroke="#F4EFE6" stroke-width="6" stroke-dasharray="40 30"/>';
  s+='<path d="M-10 150 H430 C560 150 600 230 700 230 H1090 M-10 450 H430 C560 450 600 370 700 370 H1090" stroke="'+Y+'" stroke-width="6" fill="none"/>';
  const cols=['#E0412F','#3C7DD9','#5BBF4A','#9b59b6','#E8E2D6','#e67e22'];
  const sm=x=>x<0?0:x>1?1:x*x*(3-2*x);
  for(let j=0;j<14;j++){ const x=-120+(u-j*0.62)*240+600; if(x<-130||x>1210) continue;
    const lane=j%2, y0=lane?375:225, m=sm((x-430)/270), y=y0+(300-y0)*m, rot=(300-y0)*0.0035*(x>430&&x<700?Math.sin(Math.PI*(x-430)/270)*40:0);
    s+=topCar(x,y,rot,cols[j%cols.length],k>=1?String(j+1):''); }
  if(k>=1&&lu>0.8) s+=badge(870,100,eob(cl((lu-0.8)/0.25),1.9),'ZIPPER!',-6,Y,INK,44);
  if(k===0&&lu>0.9) s+=badge(560,90,eob(cl((lu-0.9)/0.25),1.9),'WHO GOES?',5,'#E0412F','#fff',40);
  return s;
}
function cousin(u,t,k,lu){
  let s=counter();
  const p=eob(cl(lu/0.3),1.9);
  if(k===0) s+='<g transform="translate(320,170) scale('+p+') rotate(-4)"><rect x="-280" y="-70" width="560" height="140" rx="70" fill="#F4EFE6"/><path d="M-80 66 L-120 130 L-10 66 Z" fill="#F4EFE6"/>'+txt(0,-6,'MY COUSIN',46,INK)+txt(0,46,'WORKS HERE 😎',40,INK)+'</g>';
  else s+='<g transform="translate(320,190)">'+txt(0,0,'🤝',120,'#fff')+'</g>';
  s+='<rect x="700" y="200" width="300" height="200" rx="18" fill="#3a3531"/><rect x="730" y="226" width="240" height="76" rx="10" fill="#1d1b1a"/>'+txt(850,280,k>=1?'FULL PRICE':'$ . . .',k>=1?34:40,'#5BBF4A');
  s+='<rect x="690" y="400" width="320" height="30" rx="6" fill="#4a4540"/>';
  if(k>=1&&lu>0.9){ const q=cl((lu-0.9)/0.18), sc=1+(1-q)*1.6; s+='<g transform="translate(850,150) rotate(-12) scale('+sc+')" opacity="'+q+'"><rect x="-170" y="-46" width="340" height="92" rx="10" fill="#F4EFE6" fill-opacity=".95" stroke="#E0412F" stroke-width="9"/>'+txt(0,22,'NICE TRY',58,'#E0412F')+'</g>'; }
  return s;
}
function lastbite(u,t,k,lu){
  let s='<rect x="0" y="0" width="1080" height="560" fill="#121010"/>'+counter();
  let g='', yy=BASE; for(const [n,h] of L){ g+=layer(n,CX,yy); yy-=h; }
  const bites=k>=1?Math.min(6,Math.floor(lu/0.32)+1):0;
  let mask='';
  const spots=[[CX+170,300],[CX+120,250],[CX+150,380],[CX+60,300],[CX+20,230],[CX+30,390]];
  for(let b=0;b<bites;b++){ const [bx,by]=spots[b]; for(let c=0;c<3;c++) mask+='<circle cx="'+(bx-c*10)+'" cy="'+(by+(c-1)*34)+'" r="'+(68-c*4)+'" fill="#121010"/>'; }
  const gone=k>=1&&lu>2.0;
  s+= gone ? '' : '<g>'+g+mask+'</g>';
  if(gone){ for(let c=0;c<9;c++) s+='<ellipse cx="'+(CX-120+c*30)+'" cy="'+(BASE-6)+'" rx="10" ry="6" fill="#D98A2B"/>'; s+=badge(CX,200,eob(cl((lu-2.0)/0.25),1.9),'REFUND?',-6,'#E0412F','#fff',56); }
  if(k>=1&&!gone&&(lu%0.32)<0.12) s+=txt(CX+260,180,'CHOMP',48,Y,'middle',900);
  if(k===0){ s+=badge(CX+300,170,eob(cl((lu-0.6)/0.25),1.9),'WRONG SAUCE?',6,Y,INK,34); s+=badge(CX-300,250,eob(cl((lu-1.2)/0.25),1.9),'TELL US NOW',-6,'#5BBF4A','#fff',34); }
  return s;
}
`;
const libJs = '(function(){' + code + NEW +
  '\nreturn {SCENES:Object.assign({},SCENES,{secret,honk,merge,cousin,lastbite}),eob,eo,cl};})()';

const html = `<!DOCTYPE html><html><head><style>
html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
body{font-family:'Inter Display','Inter','Noto Color Emoji',sans-serif;color:#fff;background:#121010}
#bg{position:absolute;inset:-200px;background:repeating-linear-gradient(135deg,#151110 0 70px,#1b1614 70px 140px)}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 35%,rgba(255,200,61,.10) 0%,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%)}
#stage{position:absolute;inset:0}
.stripe{position:absolute;left:0;right:0;top:0;height:22px;background:repeating-linear-gradient(90deg,#FFC83D 0 60px,#121010 60px 90px)}
.bar{position:absolute;left:60px;right:60px;top:46px;height:10px;background:rgba(255,255,255,.12);border-radius:5px}
.bar i{display:block;height:100%;background:#FFC83D;border-radius:5px}
.tag{position:absolute;top:220px;left:0;right:0;text-align:center}
.tag span{display:inline-block;font-weight:800;font-size:40px;letter-spacing:6px;color:#121010;background:#FFC83D;padding:14px 30px;border-radius:10px}
#wrap{position:absolute;left:70px;right:70px;top:320px;height:600px;display:flex;align-items:center;justify-content:center}
#t{white-space:nowrap;font-weight:900;font-size:108px;line-height:1.12;text-align:center;letter-spacing:-1px}
#t .w{display:inline-block;text-shadow:0 7px 0 rgba(0,0,0,.5)}
#t .h{color:#FFC83D}
#stk{position:absolute;font-size:120px;left:830px;top:300px;filter:drop-shadow(0 8px 0 rgba(0,0,0,.4))}
#scene{position:absolute;left:0;top:1180px}
#below{position:absolute;left:0;top:1740px;width:1080px;height:180px;background:#2c2926}
#m{position:absolute;left:690px;top:870px}
#flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#fx{position:absolute;left:0;top:0}
</style></head><body>
<div id="bg"></div><div id="vig"></div>
<div id="stage">
  <div class="stripe"></div><div class="bar"><i id="bar"></i></div>
  <div class="tag"><span id="tag"></span></div>
  <div id="wrap"><div id="t"></div></div>
  <div id="stk"></div>
  <svg id="scene" width="1080" height="560" viewBox="0 0 1080 560"></svg>
  <div id="below"></div>
  <svg id="m" width="400" height="320" viewBox="-200 -300 400 320"></svg>
</div>
<svg id="fx" width="1080" height="1920"></svg>
<div id="flash"></div>
<script>
const LIB=${libJs};
const {eob,eo,cl}=LIB;
const DEFS='<defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121010" stop-opacity="1"/><stop offset="1" stop-color="#121010" stop-opacity="0"/></linearGradient><linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d5853"/><stop offset="1" stop-color="#2c2926"/></linearGradient></defs>';

let cur=-1, words=[];
window.setup=function(text,tag,sticker){
  const t=document.getElementById('t'); let html='', hl=false;
  text.split('<br>').forEach((line,li)=>{ if(li) html+='<br>';
    line.split(' ').forEach((w,wi)=>{ let s=w; let start=hl;
      if(s.startsWith('*')){ s=s.slice(1); start=true; hl=true; }
      let endHl=false; if(s.endsWith('*')){ s=s.slice(0,-1); endHl=true; }
      html+=(wi?' ':'')+'<span class="w'+(start?' h':'')+'">'+s+'</span>';
      if(endHl) hl=false; }); });
  t.innerHTML=html; t.style.fontSize='108px';
  let size=108; while((t.scrollWidth>940||t.scrollHeight>590)&&size>50){ size-=4; t.style.fontSize=size+'px'; }
  words=[...t.querySelectorAll('.w')];
  document.getElementById('tag').textContent=tag;
  document.getElementById('stk').textContent=sticker||'';
};

function mascot(mood,t){
  const bob=Math.abs(Math.sin(t*5))*14, sq=1+0.05*Math.sin(t*10);
  const shakeX=mood==='laugh'?Math.sin(t*40)*4:0;
  let g='<g transform="translate('+shakeX+','+(-bob)+') scale('+(1/sq)+','+sq+')">';
  // legs
  const st=Math.sin(t*10)*6;
  g+='<path d="M-24 -22 L'+(-28+st)+' 0 M24 -22 L'+(28-st)+' 0" stroke="#121010" stroke-width="10" stroke-linecap="round"/><ellipse cx="'+(-32+st)+'" cy="2" rx="18" ry="9" fill="#E0412F"/><ellipse cx="'+(32-st)+'" cy="2" rx="18" ry="9" fill="#E0412F"/>';
  // arms
  const arm=(side,ang)=>{ const sx=side*62, sy=-130, hx=sx+side*Math.cos(ang)*70, hy=sy-Math.sin(ang)*70; return '<path d="M'+sx+' '+sy+' Q'+(sx+side*30)+' '+(sy-10)+' '+hx+' '+hy+'" stroke="#F4EFE6" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="'+hx+'" cy="'+hy+'" r="13" fill="#F4EFE6"/>'; };
  let la=-0.6, ra=-0.6;
  if(mood==='happy'||mood==='love'||mood==='cool'){ ra=0.9+Math.sin(t*9)*0.5; }
  if(mood==='shock'||mood==='laugh'){ la=1.2+Math.sin(t*12)*0.2; ra=1.2+Math.sin(t*12+1)*0.2; }
  if(mood==='side'||mood==='angry'){ la=-1.4; ra=-1.4; }
  g+=arm(-1,la)+arm(1,ra);
  // body
  g+='<path d="M-72 -222 L72 -222 L56 -20 L-56 -20 Z" fill="#F4EFE6"/>';
  g+='<path d="M-66 -150 L66 -150 L63 -112 L-63 -112 Z" fill="#FFC83D"/>';
  // straw + lid
  g+='<g transform="rotate(14 8 -236)"><rect x="0" y="-330" width="16" height="100" rx="6" fill="#E0412F"/><rect x="0" y="-300" width="16" height="10" fill="#fff" opacity=".6"/></g>';
  g+='<rect x="-84" y="-246" width="168" height="28" rx="12" fill="#E0412F"/><rect x="-60" y="-258" width="120" height="16" rx="8" fill="#c0392b"/>';
  // face
  const blink=(t%3.1)<0.12;
  const ey=-186;
  const eye=(x,rx,ry,px,py)=> blink?'<path d="M'+(x-rx)+' '+ey+' H'+(x+rx)+'" stroke="#121010" stroke-width="6" stroke-linecap="round"/>':'<ellipse cx="'+x+'" cy="'+ey+'" rx="'+rx+'" ry="'+ry+'" fill="#fff" stroke="#121010" stroke-width="4"/><circle cx="'+(x+px)+'" cy="'+(ey+py)+'" r="'+Math.min(rx,ry)*0.5+'" fill="#121010"/>';
  if(mood==='happy'){ g+=eye(-26,14,17,0,2)+eye(26,14,17,0,2)+'<path d="M-24 -158 Q0 -132 24 -158" stroke="#121010" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="-46" cy="-160" r="9" fill="#ff8fa3" opacity=".7"/><circle cx="46" cy="-160" r="9" fill="#ff8fa3" opacity=".7"/>'; }
  if(mood==='shock'){ g+=eye(-28,19,24,0,0)+eye(28,19,24,0,0)+'<ellipse cx="0" cy="-148" rx="13" ry="17" fill="#121010"/><path d="M64 -214 Q74 -196 64 -186 Q54 -196 64 -214Z" fill="#7ec8ff"/>'; }
  if(mood==='side'){ g+='<ellipse cx="-26" cy="'+ey+'" rx="15" ry="13" fill="#fff" stroke="#121010" stroke-width="4"/><circle cx="-16" cy="'+(ey+2)+'" r="6" fill="#121010"/><rect x="-44" y="'+(ey-16)+'" width="36" height="12" fill="#F4EFE6"/><path d="M-44 '+(ey-4)+' H-8" stroke="#121010" stroke-width="5"/>'
      +'<ellipse cx="26" cy="'+ey+'" rx="15" ry="13" fill="#fff" stroke="#121010" stroke-width="4"/><circle cx="36" cy="'+(ey+2)+'" r="6" fill="#121010"/><rect x="8" y="'+(ey-16)+'" width="36" height="12" fill="#F4EFE6"/><path d="M8 '+(ey-4)+' H44" stroke="#121010" stroke-width="5"/>'
      +'<path d="M-18 -150 H18" stroke="#121010" stroke-width="6" stroke-linecap="round"/>'; }
  if(mood==='laugh'){ g+='<path d="M-40 -184 Q-26 -200 -12 -184 M12 -184 Q26 -200 40 -184" stroke="#121010" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-30 -164 H30 Q28 -124 0 -122 Q-28 -124 -30 -164 Z" fill="#121010"/><path d="M-14 -132 Q0 -144 14 -132 Q0 -122 -14 -132Z" fill="#ff6b81"/><path d="M-62 -178 q-6 10 0 16 q6 -6 0 -16Z M62 -178 q-6 10 0 16 q6 -6 0 -16Z" fill="#7ec8ff"/>'; }
  if(mood==='love'){ const h=(x)=>'<path transform="translate('+x+','+(ey-10)+') scale(1.1)" d="M0,8 C0,-4 -18,-4 -18,6 C-18,16 0,24 0,30 C0,24 18,16 18,6 C18,-4 0,-4 0,8Z" fill="#E0412F"/>'; g+=h(-26)+h(26)+'<path d="M-22 -150 Q0 -128 22 -150" stroke="#121010" stroke-width="6" fill="none" stroke-linecap="round"/>'; }
  if(mood==='cool'){ g+='<path d="M-58 -198 H58 V-190 L46 -170 Q28 -164 12 -176 L4 -190 H-4 L-12 -176 Q-28 -164 -46 -170 L-58 -190 Z" fill="#121010"/><path d="M-44 -192 L-30 -192" stroke="#fff" stroke-width="4" opacity=".7"/><path d="M-16 -148 Q6 -138 24 -154" stroke="#121010" stroke-width="6" fill="none" stroke-linecap="round"/>'; }
  if(mood==='angry'){ g+=eye(-26,14,14,0,2)+eye(26,14,14,0,2)+'<path d="M-46 -214 L-10 -202 M46 -214 L10 -202" stroke="#121010" stroke-width="7" stroke-linecap="round"/><path d="M-20 -144 Q0 -160 20 -144" stroke="#121010" stroke-width="6" fill="none" stroke-linecap="round"/>'; }
  g+='</g>';
  return '<ellipse cx="0" cy="4" rx="'+(70-bob)+'" ry="10" fill="#000" opacity=".35"/>'+g;
}

window.frame=function(st){
  // background drift
  document.getElementById('bg').style.transform='translate('+((st.t*40)%198)+'px,0)';
  document.getElementById('bar').style.width=(st.prog*100)+'%';
  // words
  const n=words.length, step=Math.min(0.12,0.9/Math.max(1,n));
  words.forEach((w,i)=>{ const d=0.06+i*step, p=cl((st.lu-d)/0.2);
    const hl=w.classList.contains('h');
    let sc=eob(p,2.4), rot=0;
    if(hl){ const q=cl((st.lu-d-0.15)/0.35); sc*=1+0.18*Math.sin(q*Math.PI); rot=Math.sin(st.t*3+i)*2.5; }
    w.style.opacity=Math.min(1,p*2); w.style.transform='translateY('+((1-p)*40)+'px) scale('+sc+') rotate('+rot+'deg)'; });
  // sticker
  const sk=document.getElementById('stk'); const sp=cl((st.lu-0.55)/0.18);
  sk.style.opacity=sp>0?1:0; sk.style.transform='scale('+(sp>0?(1+(1-sp)*2.2):0)+') rotate('+(12+Math.sin(st.t*4)*6)+'deg)';
  // shake + flash
  let sx=0, sy=0, fl=0;
  if(st.punch&&st.lu<0.45){ const a=(1-st.lu/0.45)*16; sx=Math.sin(st.lu*90)*a; sy=Math.cos(st.lu*70)*a; fl=0.45*cl(1-st.lu/0.22); }
  document.getElementById('stage').style.transform='translate('+sx+'px,'+sy+'px)';
  document.getElementById('flash').style.opacity=fl;
  // scene
  let sv=DEFS+'<g>'+LIB.SCENES[st.scene](st.u,st.t,st.k,st.lu)+'</g>';
  if(st.wipe!==null){ const x=-1300+st.wipe*2700; sv+='<path d="M'+x+' 0 H'+(x+1100)+' L'+(x+1000)+' 560 H'+(x-100)+' Z" fill="#FFC83D"/><path d="M'+(x+1100)+' 0 H'+(x+1160)+' L'+(x+1060)+' 560 H'+(x+1000)+' Z" fill="#E0412F"/>'; }
  sv+='<rect x="0" y="0" width="1080" height="60" fill="url(#fade)"/>';
  document.getElementById('scene').innerHTML=sv;
  document.getElementById('m').innerHTML=mascot(st.mood,st.t);
  // confetti
  let fx='';
  if(st.confetti){ const cols=['#FFC83D','#E0412F','#5BBF4A','#3C7DD9','#F4EFE6'];
    for(let i=0;i<70;i++){ const x=(i*157)%1080, sp=260+((i*37)%200), y=-60+((st.lu*sp+(i*89)%1900)%1980), r=(st.lu*200+i*40)%360;
      fx+='<rect x="'+(x+Math.sin(st.lu*3+i)*30)+'" y="'+y+'" width="18" height="30" rx="4" fill="'+cols[i%5]+'" transform="rotate('+r+' '+x+' '+y+')"/>'; } }
  document.getElementById('fx').innerHTML=fx;
};
</script></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const n = COVER ? 1 : Math.round(TOTAL * FPS);
  let cur = -1;
  for (let f = 0; f < n; f++) {
    const t = COVER ? 0 : f / FPS;
    let si = slides.findIndex(s => t < s.start + s.dur); if (si < 0) si = slides.length - 1;
    const s = slides[si];
    if (si !== cur) { await page.evaluate(([a, b, c]) => window.setup(a, b, c), [s.t, s.tag, s.sticker || '']); cur = si; }
    let bi = blocks.findIndex(b => t < b.end); if (bi < 0) bi = blocks.length - 1;
    let b = blocks[bi], wipe = null;
    // yellow wipe around a scene change: old scene until the wipe covers it, then the new one
    const next = blocks[bi + 1];
    if (next && t > b.end - 0.2) wipe = (t - (b.end - 0.2)) / 0.45;
    if (bi > 0 && t < b.start + 0.25) wipe = (t - (b.start - 0.2)) / 0.45;
    const k = b.slides.indexOf(si);
    const st = { t, u: t - b.start, k, lu: COVER ? 5 : t - s.start, scene: b.scene, mood: s.mood || 'happy', punch: !!s.punch,
      confetti: !!s.confetti, wipe, prog: COVER ? 1 : (t + 1 / FPS) / TOTAL };
    await page.evaluate(x => window.frame(x), st);
    await page.screenshot({ path: path.join(OUT, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
  }
  console.log(`slides ${slides.length}, ${TOTAL.toFixed(1)}s, frames ${n}`, blocks.map(b => b.scene + '@' + b.start.toFixed(1)).join(' '));
  await browser.close();
})();
