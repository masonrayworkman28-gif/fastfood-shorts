// Video-game style renderer: side-scrolling neon level behind kinetic text.
// Usage: node game.js <slides.json> <framesdir> [--cover]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const RAW = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const slides = Array.isArray(RAW) ? RAW : RAW.slides;
const THEME = Object.assign({accent:'#ff3d81',sky:['#0d0221','#261447','#7a1f6b'],sun:['#FFC83D','#ff3d81'],stripe:'#5a1a5e',far:'#2a1450',near:'#1a0d33',ground:'#120826',moon:false}, Array.isArray(RAW) ? {} : RAW.theme);
const OUT = process.argv[3];
const COVER = process.argv.includes('--cover');
const FPS = 30, PX = 300; // player screen x

const __D = process.env.DURS ? JSON.parse(fs.readFileSync(process.env.DURS, 'utf8')) : null; let __di = 0;
function holdFor(text) {
  if (__D) return __D[__di++];
  const words = text.replace(/<br>|\*/g, ' ').trim().split(/\s+/).length;
  return Math.max(1.9, words / 2.8 + 1.05);
}
let t0 = 0;
for (const s of slides) { s.start = t0; s.dur = holdFor(s.t); t0 += s.dur; }
const TOTAL = COVER ? 2 : t0;
const N = COVER ? 1 : Math.round(TOTAL * FPS);

// ---- world simulation (distance-based, deterministic) ----
const powers = slides.filter(s => s.power).map(s => ({ ...s.power, at: s.start + 0.8 }));
const inSlide = (t, key) => slides.some(s => s[key] && t >= s.start - 0.3 && t < s.start + s.dur + 0.3);
const dist = [0];
for (let f = 1; f <= N + 1; f++) {
  const t = f / FPS, got = powers.filter(p => p.at <= t).length;
  dist.push(dist[f - 1] + 300 * (1 + 0.2 * got) / FPS);
}
const dAt = t => dist[Math.min(dist.length - 1, Math.max(0, Math.round(t * FPS)))];
const timeAtD = D => { const i = dist.findIndex(x => x >= D); return i < 0 ? 1e9 : i / FPS; };
powers.forEach(p => { p.pos = dAt(p.at); });
const obstacles = [];
for (let P = 900; P < dAt(TOTAL) + 1500; P += 980) {
  const tt = timeAtD(P);
  if (powers.some(p => Math.abs(p.pos - P) < 520)) continue;
  if (inSlide(tt, 'boss') || inSlide(tt, 'bonus') || inSlide(tt, 'end') || tt < 1.0) continue;
  obstacles.push({ pos: P, kind: obstacles.length % 3 === 1 ? 'car' : 'cone' });
}
const coins = [];
for (let P = 500; P < dAt(TOTAL) + 1500; P += 150) {
  if (powers.some(p => Math.abs(p.pos - P) < 140)) continue;
  const near = obstacles.find(o => Math.abs(o.pos - P) < 200);
  coins.push({ pos: P, h: near ? 230 - Math.abs(near.pos - P) * 0.6 : 70 });
}

const html = `<!DOCTYPE html><html><head><style>
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#0d0221}
body{font-family:'Inter Display','Inter','Noto Color Emoji',sans-serif;color:#fff}
#world{position:absolute;left:0;top:0}
#stage{position:absolute;inset:0}
.tag{position:absolute;top:250px;left:0;right:0;text-align:center}
.tag span{display:inline-block;font-family:'JetBrains Mono',monospace;font-weight:800;font-size:40px;letter-spacing:4px;color:#0d0221;background:#FFC83D;padding:12px 28px;border-radius:8px;box-shadow:0 0 0 5px #0d0221,0 0 0 9px #ff3d81}
#wrap{position:absolute;left:60px;right:60px;top:350px;height:520px;display:flex;align-items:center;justify-content:center;background:rgba(13,2,33,.62);border:4px solid rgba(255,61,129,.55);border-radius:40px;box-shadow:0 0 40px rgba(255,61,129,.25)}
#t{white-space:nowrap;font-weight:900;font-size:104px;line-height:1.12;text-align:center;letter-spacing:-1px}
#t .w{display:inline-block;text-shadow:0 6px 0 #000,0 0 22px rgba(0,0,0,.6)}
#t .h{color:#FFC83D;margin:0 .09em}
#stk{position:absolute;font-size:120px;left:850px;top:270px;filter:drop-shadow(0 8px 0 rgba(0,0,0,.5))}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
#fx{position:absolute;left:0;top:0}
</style></head><body>
<div id="stage">
  <svg id="world" width="1080" height="1920" viewBox="0 0 1080 1920"></svg>
  <div class="tag"><span id="tag"></span></div>
  <div id="wrap"><div id="t"></div></div>
  <div id="stk"></div>
</div>
<svg id="fx" width="1080" height="1920"></svg>
<div id="flash"></div>
<script>
const TH=${JSON.stringify(THEME)}; const Y='#FFC83D', PINK=TH.accent, INK='#0d0221', GROUND=1500, PX=${PX};
const cl=x=>Math.max(0,Math.min(1,x));
const eob=(x,c1=1.7)=>{const c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
const mono=(x,y,s,size,fill,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-family="JetBrains Mono" font-weight="800" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'">'+s+'</text>';
const big=(x,y,s,size,fill,anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-family="Inter Display" font-weight="900" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'" stroke="#0d0221" stroke-width="10" paint-order="stroke">'+s+'</text>';
let W={};
window.init=function(data){ W=data; };

// ---------- text ----------
let words=[];
window.setup=function(text,tag,sticker){
  const t=document.getElementById('t'); let html='', hl=false;
  text.split('<br>').forEach((line,li)=>{ if(li) html+='<br>';
    line.split(' ').forEach((w,wi)=>{ let s=w, start=hl;
      if(s.startsWith('*')){ s=s.slice(1); start=true; hl=true; }
      let endHl=false; if(s.endsWith('*')){ s=s.slice(0,-1); endHl=true; }
      html+=(wi?' ':'')+'<span class="w'+(start?' h':'')+'">'+s+'</span>'; if(endHl) hl=false; }); });
  t.innerHTML=html; t.style.fontSize='104px';
  let size=104; while((t.scrollWidth>900||t.scrollHeight>490)&&size>48){ size-=4; t.style.fontSize=size+'px'; }
  words=[...t.querySelectorAll('.w')];
  document.getElementById('tag').textContent=tag;
  document.getElementById('stk').textContent=sticker||'';
};

// ---------- sprites ----------
function player(t,airborne,mood){
  const run=airborne?0:Math.sin(t*22), bob=airborne?0:Math.abs(Math.sin(t*22))*8;
  let g='<g transform="translate(0,'+(-bob)+') rotate('+(airborne?-8:4)+')">';
  // legs
  const l1=airborne?-14:run*22, l2=airborne?14:-run*22;
  g+='<path d="M-20 -22 L'+(-20+l1)+' 0 M20 -22 L'+(20+l2)+' 0" stroke="#0d0221" stroke-width="10" stroke-linecap="round"/><ellipse cx="'+(-20+l1)+'" cy="2" rx="17" ry="9" fill="'+PINK+'"/><ellipse cx="'+(20+l2)+'" cy="2" rx="17" ry="9" fill="'+PINK+'"/>';
  // arms
  const a=airborne?1.3:run*0.9;
  const arm=(side,ang)=>{ const sx=side*58, sy=-130, hx=sx+side*Math.cos(ang)*62, hy=sy-Math.sin(ang)*62; return '<path d="M'+sx+' '+sy+' L'+hx+' '+hy+'" stroke="#F4EFE6" stroke-width="12" stroke-linecap="round"/><circle cx="'+hx+'" cy="'+hy+'" r="12" fill="#F4EFE6"/>'; };
  g+=arm(-1,airborne?1.3:-a*0.8-0.2)+arm(1,airborne?1.3:a*0.8-0.2);
  g+='<path d="M-70 -222 L70 -222 L54 -20 L-54 -20 Z" fill="#F4EFE6"/><path d="M-64 -150 L64 -150 L61 -112 L-61 -112 Z" fill="'+Y+'"/>';
  g+='<g transform="rotate(14 8 -236)"><rect x="0" y="-330" width="16" height="100" rx="6" fill="#E0412F"/></g><rect x="-82" y="-246" width="164" height="28" rx="12" fill="#E0412F"/>';
  // headband (speedrunner)
  g+='<path d="M-72 -214 H72 V-198 H-72 Z" fill="'+PINK+'"/><path d="M-72 -206 L-118 -218 L-112 -196 Z" fill="'+PINK+'"/>';
  const ey=-178;
  if(mood==='shock') g+='<ellipse cx="-24" cy="'+ey+'" rx="17" ry="21" fill="#fff" stroke="#0d0221" stroke-width="4"/><circle cx="-20" cy="'+ey+'" r="7" fill="#0d0221"/><ellipse cx="26" cy="'+ey+'" rx="17" ry="21" fill="#fff" stroke="#0d0221" stroke-width="4"/><circle cx="30" cy="'+ey+'" r="7" fill="#0d0221"/><ellipse cx="4" cy="-142" rx="12" ry="15" fill="#0d0221"/>';
  else if(mood==='cool') g+='<path d="M-56 -190 H58 V-182 L46 -164 Q28 -158 12 -170 L4 -182 H-4 L-12 -170 Q-28 -158 -46 -164 L-56 -182 Z" fill="#0d0221"/><path d="M-12 -144 Q8 -134 26 -150" stroke="#0d0221" stroke-width="6" fill="none" stroke-linecap="round"/>';
  else g+='<ellipse cx="-22" cy="'+ey+'" rx="13" ry="16" fill="#fff" stroke="#0d0221" stroke-width="4"/><circle cx="-16" cy="'+(ey+1)+'" r="7" fill="#0d0221"/><ellipse cx="28" cy="'+ey+'" rx="13" ry="16" fill="#fff" stroke="#0d0221" stroke-width="4"/><circle cx="34" cy="'+(ey+1)+'" r="7" fill="#0d0221"/><path d="M-14 -152 Q8 -128 30 -152" stroke="#0d0221" stroke-width="6" fill="#0d0221" stroke-linecap="round"/>';
  g+='</g>';
  return g;
}
function cone(x){ return '<g transform="translate('+x+','+GROUND+')"><path d="M-40 0 L-14 -110 H14 L40 0 Z" fill="#ff7a1a"/><path d="M-30 -40 H30 L26 -60 H-26 Z" fill="#fff"/><rect x="-54" y="-10" width="108" height="14" rx="5" fill="#ff7a1a"/></g>'; }
function slowCar(x){ return '<g transform="translate('+x+','+GROUND+')"><path d="M-90 -24 Q-90 -54 -58 -56 L-38 -90 Q-32 -98 -20 -98 L40 -98 Q52 -98 60 -88 L78 -56 Q94 -52 94 -30 L94 -18 L-90 -18 Z" fill="#7a5cff"/><path d="M-28 -58 L-16 -86 L6 -86 L6 -58 Z M16 -58 L16 -86 L40 -86 L56 -58 Z" fill="#9fd3e6"/><circle cx="-52" cy="-16" r="20" fill="#111"/><circle cx="56" cy="-16" r="20" fill="#111"/>'
  +'<text x="0" y="-108" font-size="44" text-anchor="middle">🐌</text></g>'; }
function fry(x,y,got){ if(got) return ''; return '<g transform="translate('+x+','+y+')"><rect x="-6" y="-26" width="12" height="44" rx="4" fill="'+Y+'" stroke="#c98b00" stroke-width="3" transform="rotate(12)"/></g>'; }
function capsule(x,y,icon,t){ const p=1+0.06*Math.sin(t*8);
  return '<g transform="translate('+x+','+(y+Math.sin(t*5)*10)+') scale('+p+')"><circle r="74" fill="'+PINK+'" opacity=".25"/><circle r="58" fill="#0d0221" stroke="'+Y+'" stroke-width="8"/><text y="22" font-size="62" text-anchor="middle">'+icon+'</text></g>'; }
function building(x,base,w,h,col,seed,neon){
  let g='<rect x="'+x+'" y="'+(base-h)+'" width="'+w+'" height="'+h+'" fill="'+col+'"/>';
  for(let r=0;r<Math.floor(h/60)-1;r++) for(let c=0;c<Math.floor(w/50);c++){ if(((seed*7+r*13+c*5)%5)===0) continue;
    g+='<rect x="'+(x+16+c*50)+'" y="'+(base-h+24+r*60)+'" width="22" height="28" fill="'+(((seed+r+c)%3)?Y:PINK)+'" opacity=".55"/>'; }
  if(neon) g+='<rect x="'+(x+w/2-110)+'" y="'+(base-h-74)+'" width="220" height="60" rx="12" fill="#0d0221" stroke="'+PINK+'" stroke-width="5"/>'+mono(x+w/2,base-h-32,'BURGERS',34,Y,'middle');
  return g;
}


function PHONEBOSS(b,bx,by,t){
  let g='<g transform="translate('+bx+','+by+') scale(.78) rotate('+(Math.sin(t*2)*4)+')"><rect x="-150" y="-260" width="300" height="520" rx="44" fill="#1d1b1a" stroke="'+PINK+'" stroke-width="10"/><rect x="-126" y="-230" width="252" height="460" rx="24" fill="#0f2140"/>';
  g+='<path d="M-90 -120 L-30 -90 M90 -120 L30 -90" stroke="#E0412F" stroke-width="16" stroke-linecap="round"/><circle cx="-55" cy="-60" r="22" fill="#E0412F"/><circle cx="55" cy="-60" r="22" fill="#E0412F"/><rect x="-70" y="10" width="140" height="44" rx="10" fill="#E0412F"/>';
  for(let k=0;k<5;k++) g+='<rect x="'+(-60+k*28)+'" y="10" width="16" height="22" fill="#fff"/>';
  const n=Math.min(9,Math.floor(b*3)); g+='<circle cx="130" cy="-240" r="44" fill="#E0412F"/>'+mono(130,-226,String(n+3),40,'#fff','middle');
  g+='</g>';
  g+=mono(1040,912,'BOSS: GROUP CHAT',30,'#fff','end')+'<rect x="640" y="926" width="400" height="22" rx="6" fill="#0d0221" stroke="#fff" stroke-width="3"/><rect x="644" y="930" width="'+(392*(1-cl(b/6)*0.9))+'" height="14" rx="4" fill="#E0412F"/>';
  const msgs=['NO PICKLES','WAIT ADD FRIES','actually nvm','who wanted sprite??','2 more coming','ok so'];
  for(let k=0;k<3;k++){ if(b<0.6) break; const ph=((b*0.55+k/3)%1), m=msgs[(Math.floor(b*0.55+k/3)*3+k)%msgs.length], w=m.length*17+50, px=bx-160-ph*900, py=1060+k*70-Math.sin(ph*Math.PI)*40;
    g+='<g opacity="'+(ph<0.9?1:(1-ph)*10)+'"><rect x="'+(px-w/2)+'" y="'+(py-30)+'" width="'+w+'" height="54" rx="27" fill="#F4EFE6"/>'+mono(px,py+8,m,26,'#0d0221','middle')+'</g>'; }
  if(Math.floor(b*2)%2===0&&b>0.8) g+=big(PX+40,1060,'DODGE!',56,Y);
  return g;
}

window.frame=function(st){
  const t=st.t, d=st.d;
  let s='';
  const bonus=st.bonus;
  // sky
  s+='<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+(bonus==='walkin'?'#3a2200':TH.sky[0])+'"/><stop offset=".55" stop-color="'+(bonus==='walkin'?'#7a4b00':TH.sky[1])+'"/><stop offset="1" stop-color="'+(bonus==='walkin'?'#ffb300':TH.sky[2])+'"/></linearGradient>'
   +'<linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+TH.sun[0]+'"/><stop offset="1" stop-color="'+TH.sun[1]+'"/></linearGradient>'
   +'<clipPath id="sunc"><rect x="0" y="0" width="1080" height="1500"/></clipPath></defs>';
  s+='<rect width="1080" height="1500" fill="url(#sky)"/>';
  for(let i=0;i<40;i++){ const x=((i*263)-d*0.03)%1080, xx=x<0?x+1080:x; s+='<circle cx="'+xx+'" cy="'+((i*97)%900+40)+'" r="'+(2+(i%3))+'" fill="#fff" opacity="'+(0.3+0.5*Math.abs(Math.sin(t*2+i)))+'"/>'; }
  // retro sun with stripes
  s+='<g clip-path="url(#sunc)"><circle cx="540" cy="1180" r="300" fill="url(#sun)"/>';
  for(let i=0;i<7;i++){ const y=1080+i*48+((t*30)%48); s+='<rect x="200" y="'+y+'" width="680" height="'+(6+i*3)+'" fill="'+(bonus==='walkin'?'#7a4b00':TH.stripe)+'"/>'; }
  if(TH.moon){ for(const [mx,my,mr] of [[440,1000,40],[620,1060,28],[520,1130,22],[650,950,18]]) s+='<circle cx="'+mx+'" cy="'+my+'" r="'+mr+'" fill="#9cc7e0" opacity=".6"/>'; }
  s+='</g>';
  // far city
  for(let i=-1;i<8;i++){ const w=170, x=i*w-((d*0.15)%w); const h=180+((Math.floor((d*0.15)/w)+i)*53)%200; s+='<rect x="'+x+'" y="'+(1320-h)+'" width="'+(w-14)+'" height="'+(h+180)+'" fill="'+TH.far+'" opacity=".9"/>'; }
  // near buildings
  const NB=360; const base=Math.floor((d*0.45)/NB);
  for(let i=-1;i<5;i++){ const idx=base+i, x=i*NB-((d*0.45)%NB); const h=260+((idx*97)%260); s+=building(x+20,1500,NB-60,h,TH.near,idx,idx%4===0); }
  // ground / road
  s+='<rect x="0" y="'+GROUND+'" width="1080" height="420" fill="'+TH.ground+'"/><rect x="0" y="'+GROUND+'" width="1080" height="8" fill="'+PINK+'"/>';
  for(let i=-1;i<10;i++){ const x=i*140-(d%140); s+='<rect x="'+x+'" y="'+(GROUND+70)+'" width="80" height="10" rx="5" fill="'+Y+'" opacity=".6"/>'; }
  for(let i=0;i<8;i++){ const y=GROUND+120+i*40; s+='<rect x="0" y="'+y+'" width="1080" height="2" fill="'+PINK+'" opacity="'+(0.25-i*0.03)+'"/>'; }
  // speed lines
  if(st.speed>1.25){ const n=Math.floor((st.speed-1)*14); for(let i=0;i<n;i++){ const y=1000+((i*137)%460), x=1080-((t*2400+i*311)%1500); s+='<rect x="'+x+'" y="'+y+'" width="'+(120+(i%3)*80)+'" height="4" rx="2" fill="#fff" opacity=".35"/>'; } }
  // bonus: long drive-thru line + door
  if(bonus==='walkin'){ s+='<rect x="700" y="1180" width="360" height="320" fill="#24123f" stroke="'+Y+'" stroke-width="6"/><rect x="720" y="1120" width="320" height="76" rx="14" fill="#0d0221" stroke="'+PINK+'" stroke-width="6"/>'+mono(880,1172,'WALK IN',44,Y,'middle');
    const glow=0.6+0.4*Math.sin(t*6); s+='<rect x="810" y="1300" width="140" height="200" rx="8" fill="'+Y+'" opacity="'+glow+'"/><rect x="822" y="1312" width="116" height="188" rx="6" fill="#ffe8a3"/>'+big(740,1420,'➜',80,'#fff');
    const cc=['#7a5cff','#3C7DD9','#5BBF4A','#E0412F'];
    for(let i=0;i<8;i++){ const x=40+i*130; s+='<g transform="translate('+x+',1560)"><rect x="0" y="0" width="104" height="40" rx="14" fill="'+cc[i%4]+'"/><rect x="22" y="-22" width="58" height="26" rx="8" fill="'+cc[i%4]+'"/><circle cx="24" cy="42" r="12" fill="#111"/><circle cx="82" cy="42" r="12" fill="#111"/></g>'; }
    s+=mono(540,1660,'DRIVE-THRU LINE: NOT MOVING',30,'#fff','middle'); }

  if(bonus==='night'){ s+='<rect x="600" y="1150" width="460" height="350" fill="#0f2140" stroke="'+PINK+'" stroke-width="6"/>';
    s+='<rect x="630" y="1270" width="160" height="230" rx="8" fill="#06101f" stroke="#5d7a99" stroke-width="6"/>';
    const flip=st.k>=2?1:0, open=flip&&Math.floor(st.lu*2)%2===0;
    s+='<g transform="translate(710,1350) rotate(-4)"><rect x="-70" y="-34" width="140" height="62" rx="10" fill="'+(st.k>=2?'#5BBF4A':'#E0412F')+'"/>'+mono(0,10,st.k>=2?'OPEN?':'CLOSED',30,'#fff','middle')+'</g>'+mono(710,1250,'LOBBY',34,Y,'middle');
    s+='<rect x="860" y="1250" width="160" height="110" rx="10" fill="#9fd3e6" opacity=".7" stroke="#5d7a99" stroke-width="6"/>'+mono(940,1225,'DRIVE-THRU',26,Y,'middle');
    if(st.k>=1){ const sc=eob(cl(st.lu/0.3),2); s+='<g transform="translate(940,1420) scale('+sc+') rotate(5)"><rect x="-120" y="-36" width="240" height="64" rx="12" fill="#E0412F"/>'+mono(0,8,'NO WALK-UPS',28,'#fff','middle')+'</g>'; } }
  // coins
  for(const c of W.coins){ const x=c.pos-d+PX; if(x<-40||x>1120||(bonus&&x>560)) continue; s+=fry(x,GROUND-c.h,c.pos<d); }
  // obstacles
  for(const o of W.obstacles){ const x=o.pos-d+PX; if(x<-150||x>1200) continue; s+=o.kind==='car'?slowCar(x):cone(x); }
  // power-up capsules
  W.powers.forEach((p,i)=>{ const x=p.pos-d+PX; if(p.pos>d&&x<1200) s+=capsule(x,GROUND-300,p.icon,t); });
  // player jump
  let jy=0, air=false;
  for(const o of W.obstacles){ const J=210; if(Math.abs(d-o.pos)<J){ const p=(d-(o.pos-J))/(2*J); jy=-Math.sin(Math.PI*p)*(o.kind==='car'?260:220); air=true; } }
  for(const p of W.powers){ const J=230; if(Math.abs(d-p.pos)<J){ const q=(d-(p.pos-J))/(2*J); jy=-Math.sin(Math.PI*q)*250; air=true; } }
  // boss
  if(st.boss!==null&&st.bossKind==='phone'){ const b=st.boss, inP=eob(cl(b/0.6),1.2), bx=1180-inP*370, by=1250+Math.sin(t*3)*24;
    s+=PHONEBOSS(b,bx,by,t); }
  if(st.boss!==null&&st.bossKind!=='phone'){ const b=st.boss, inP=eob(cl(b/0.6),1.2), bx=1180-inP*360, by=1180+Math.sin(t*3)*30;
    if(st.bossKind==='bill'){ s+='<g transform="translate('+bx+','+by+') rotate('+(Math.sin(t*2)*5)+')"><rect x="-230" y="-130" width="460" height="260" rx="22" fill="#5BBF4A" stroke="#0d0221" stroke-width="12"/><rect x="-200" y="-100" width="400" height="200" rx="14" fill="none" stroke="#2f7a26" stroke-width="8"/>'
      +'<text x="-150" y="-45" font-family="Inter Display" font-weight="900" font-size="54" fill="#1f5a1a" text-anchor="middle">100</text><text x="150" y="95" font-family="Inter Display" font-weight="900" font-size="54" fill="#1f5a1a" text-anchor="middle">100</text>'
      +'<path d="M-80 -40 L-25 -15 M80 -40 L25 -15" stroke="#0d0221" stroke-width="14" stroke-linecap="round"/><circle cx="-50" cy="5" r="17" fill="#0d0221"/><circle cx="50" cy="5" r="17" fill="#0d0221"/><path d="M-60 80 Q0 35 60 80" stroke="#0d0221" stroke-width="12" fill="none" stroke-linecap="round"/></g>'; }
    else {
    s+='<g transform="translate('+bx+','+by+')"><circle r="200" fill="#E0412F" stroke="#0d0221" stroke-width="12"/><circle r="160" fill="#F4EFE6"/>';
    for(let k=0;k<12;k++){ const a=k*Math.PI/6; s+='<rect x="-5" y="-150" width="10" height="24" fill="#0d0221" transform="rotate('+(k*30)+')"/>'; }
    s+='<path d="M-90 -70 L-30 -40 M90 -70 L30 -40" stroke="#0d0221" stroke-width="16" stroke-linecap="round"/><circle cx="-55" cy="-20" r="20" fill="#0d0221"/><circle cx="55" cy="-20" r="20" fill="#0d0221"/><path d="M-70 70 Q0 20 70 70" stroke="#0d0221" stroke-width="14" fill="none" stroke-linecap="round"/>'
      +'<line x1="0" y1="0" x2="'+(80*Math.sin(t*6))+'" y2="'+(-80*Math.cos(t*6))+'" stroke="#E0412F" stroke-width="10" stroke-linecap="round"/></g>'; }
    s+=mono(1040,1110-210,(TH.bossName||'BOSS: RUSH HOUR'),30,'#fff','end')+'<rect x="640" y="920" width="400" height="22" rx="6" fill="#0d0221" stroke="#fff" stroke-width="3"/><rect x="644" y="924" width="'+(392*(1-cl(b/3.5)*0.8))+'" height="14" rx="4" fill="#E0412F"/>';
    // projectiles (burgers) flying over the player
    for(let k=0;k<3;k++){ const ph=((b*0.8+k/3)%1); if(b<0.6) break; const px=bx-120-ph*1000; s+='<text x="'+px+'" y="'+(1260-Math.sin(ph*Math.PI)*60)+'" font-size="64" text-anchor="middle">'+(st.bossKind==='bill'?'🪙':'🍔')+'</text>'; }
    if(Math.floor(b*2)%2===0&&b>0.8) s+=big(PX+40,1120,'DODGE!',56,Y); }
  // player
  s+='<ellipse cx="'+PX+'" cy="'+(GROUND+4)+'" rx="'+(60+jy*0.12)+'" ry="9" fill="#000" opacity=".4"/>';
  s+='<g transform="translate('+PX+','+(GROUND+jy)+') scale(.82)">'+player(t,air,st.mood)+'</g>';
  // coin popups
  for(const c of W.coins){ const age=d-c.pos; if(age>0&&age<140){ const y=GROUND-c.h-age*0.5; s+=mono(PX+20,y,'+10',34,Y).replace('<text','<text opacity="'+(1-age/140).toFixed(2)+'"'); } }
  // power-up burst
  if(st.pu){ const a=st.pu.age, q=cl(a/0.5);
    s+='<circle cx="'+PX+'" cy="'+(GROUND-300)+'" r="'+(60+q*260)+'" fill="none" stroke="'+Y+'" stroke-width="'+(16*(1-q)+2)+'" opacity="'+(1-q)+'"/>';
    for(let k=0;k<10;k++){ const ang=k*Math.PI/5; s+='<circle cx="'+(PX+Math.cos(ang)*q*240)+'" cy="'+(GROUND-300+Math.sin(ang)*q*240)+'" r="'+(10*(1-q)+2)+'" fill="'+(k%2?PINK:Y)+'"/>'; }
    if(a<1.6){ const sc=eob(cl(a/0.25),2); s+='<g transform="translate(560,975) scale('+sc+') rotate(-5)">'+big(0,0,'POWER-UP!',96,Y)+big(0,74,st.pu.label,48,'#fff')+'</g>'+mono(PX+70,GROUND-360-a*60,'+500',44,PINK); } }
  if(st.ready&&st.lu<1.6){ const a=st.lu, word=a<0.8?TH.levelName||'LEVEL 2':'GO!', p=eob(cl((a%0.8)/0.25),2); s+='<g transform="translate(560,1020) scale('+p+') rotate(-4)">'+big(0,0,word,130,a<0.8?'#fff':Y)+'</g>'; }
  // HUD
  s+='<rect x="0" y="0" width="1080" height="150" fill="#0d0221" opacity=".75"/><rect x="0" y="150" width="1080" height="5" fill="'+PINK+'"/>';
  s+=mono(40,62,'SCORE',26,PINK)+mono(40,118,String(st.score).padStart(6,'0'),50,'#fff');
  s+=mono(540,62,'SPEED',26,PINK,'middle');
  for(let i=0;i<5;i++) s+='<rect x="'+(430+i*46)+'" y="84" width="36" height="40" rx="4" fill="'+(i<st.got?Y:'#2a1450')+'" stroke="'+Y+'" stroke-width="3"/>';
  s+=mono(1040,62,'TIME',26,PINK,'end')+mono(1040,118,st.timer,50,st.end?(Math.floor(t*6)%2?Y:'#fff'):'#fff','end');
  // end banner
  if(st.end){ const sc=eob(cl(st.lu/0.35),2); s+='<g transform="translate(540,1080) scale('+sc+') rotate(-4)"><rect x="-380" y="-90" width="760" height="150" rx="24" fill="'+Y+'" stroke="#0d0221" stroke-width="10"/>'+big(0,30,'NEW RECORD!',100,'#0d0221').replace('stroke="#0d0221" stroke-width="10"','')+'</g>'; }
  document.getElementById('world').innerHTML=s;

  // words
  const n=words.length, step=Math.min(0.12,0.9/Math.max(1,n));
  words.forEach((w,i)=>{ const dd=0.06+i*step, p=cl(((st.instant?st.lu+3:st.lu)-dd)/0.2), hl=w.classList.contains('h');
    let sc=eob(p,2.4), rot=0; if(hl){ const q=cl((st.lu-dd-0.15)/0.35); sc*=1+0.18*Math.sin(q*Math.PI); rot=Math.sin(t*3+i)*2.5; }
    w.style.opacity=Math.min(1,p*2); w.style.transform='translateY('+((1-p)*40)+'px) scale('+sc+') rotate('+rot+'deg)'; });
  const sk=document.getElementById('stk'), sp=cl((st.lu-0.55)/0.18);
  sk.style.opacity=sp>0?1:0; sk.style.transform='scale('+(sp>0?(1+(1-sp)*2.2):0)+') rotate('+(12+Math.sin(t*4)*6)+'deg)';
  let sx=0,sy=0,fl=0; if(st.punch&&st.lu<0.45){ const a=(1-st.lu/0.45)*16; sx=Math.sin(st.lu*90)*a; sy=Math.cos(st.lu*70)*a; fl=0.4*cl(1-st.lu/0.22); }
  if(st.pu&&st.pu.age<0.25) fl=Math.max(fl,0.35*(1-st.pu.age/0.25));
  document.getElementById('stage').style.transform='translate('+sx+'px,'+sy+'px)';
  document.getElementById('flash').style.opacity=fl;
  let fx=''; if(st.confetti){ const cols=[Y,PINK,'#5BBF4A','#3C7DD9','#F4EFE6'];
    for(let i=0;i<70;i++){ const x=(i*157)%1080, v=260+((i*37)%200), y=-60+((st.lu*v+(i*89)%1900)%1980), r=(st.lu*200+i*40)%360;
      fx+='<rect x="'+(x+Math.sin(st.lu*3+i)*30)+'" y="'+y+'" width="18" height="30" rx="4" fill="'+cols[i%5]+'" transform="rotate('+r+' '+x+' '+y+')"/>'; } }
  document.getElementById('fx').innerHTML=fx;
};
</script></body></html>`;

function runStart(i, key) { let j = i; while (j > 0 && slides[j - 1][key] && slides[j][key]) j--; return j; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(d => window.init(d), { coins, obstacles, powers });
  let cur = -1;
  const endSlide = slides.find(s => s.end);
  for (let f = 0; f < N; f++) {
    const t = COVER ? 3.3 : f / FPS;
    let si = slides.findIndex(s => t < s.start + s.dur); if (si < 0) si = slides.length - 1;
    const s = COVER ? slides[0] : slides[si];
    if (si !== cur) { await page.evaluate(([a, b, c]) => window.setup(a, b, c), [s.t, s.tag, s.sticker || '']); cur = si; }
    const d = COVER ? dAt(3.3) : dAt(t);
    const got = powers.filter(p => p.at <= t).length;
    const lastP = powers.filter(p => p.at <= t).pop();
    const pu = lastP && t - lastP.at < 1.8 ? { age: t - lastP.at, label: lastP.label } : null;
    const coinsGot = coins.filter(c => c.pos < d).length;
    const frozen = endSlide && t >= endSlide.start ? endSlide.start : t;
    const ms = Math.floor(frozen * 100), timer = Math.floor(ms / 6000) + ':' + String(Math.floor(ms / 100) % 60).padStart(2, '0') + '.' + String(ms % 100).padStart(2, '0');
    const st = { t, d, lu: COVER ? 5 : t - s.start, speed: 1 + 0.2 * got, got, pu, score: coinsGot * 10 + got * 500,
      timer, mood: s.mood || 'happy', punch: !!s.punch, confetti: !!s.confetti, end: !!s.end, bonus: s.bonus === true ? 'walkin' : (s.bonus || false), ready: !!s.ready, instant: !!s.instant, k: si - runStart(si, 'bonus'),
      boss: s.boss ? t - slides[runStart(si, 'boss')].start : null, bossKind: s.boss === true ? 'clock' : s.boss };
    await page.evaluate(x => window.frame(x), st);
    await page.screenshot({ path: path.join(OUT, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
  }
  console.log(`slides ${slides.length}, ${TOTAL.toFixed(1)}s, frames ${N}, obstacles ${obstacles.length}, coins ${coins.length}`);
  await browser.close();
})();
