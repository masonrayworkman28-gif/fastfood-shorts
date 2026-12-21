// Arcade "character select" renderer: kinetic text panel + customer class cards.
// Usage: node select.js <slides.json> <framesdir> [--cover]   (DURS=durations.json to time slides to a voiceover)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const RAW = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const slides = RAW.slides, CLASSES = RAW.classes;
// optional theme: bg[2], dots, accent, header, stats[3] (labels for speed/patience/chaos), ask (end-card line)
const TH = Object.assign({ bg: ['#ffd84a', '#ff9b1a'], base: '#ffc21a', dots: '#ff9d00', accent: '#ff2e88', header: 'SELECT YOUR CUSTOMER', stats: ['SPEED', 'PATIENCE', 'CHAOS'], ask: 'COMMENT YOUR CLASS' }, RAW.theme || {});
const OUT = process.argv[3];
const COVER = process.argv.includes('--cover');
const FPS = 30;
const __D = process.env.DURS ? JSON.parse(fs.readFileSync(process.env.DURS, 'utf8')) : null;
let t0 = 0;
slides.forEach((s, i) => { s.start = t0; s.dur = __D ? __D[i] : Math.max(1.9, s.t.split(/\s+/).length / 2.8 + 1); t0 += s.dur; });
const TOTAL = COVER ? 1 : t0, N = COVER ? 1 : Math.round(TOTAL * FPS);
// first time each class appears
const clsStart = CLASSES.map((_, k) => { const s = slides.find(x => x.cls === k); return s ? s.start : 1e9; });

const html = `<!DOCTYPE html><html><head><style>
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:${TH.base}}
body{font-family:'Inter Display','Inter','Noto Color Emoji',sans-serif}
#bg,#fx{position:absolute;left:0;top:0}
#stage{position:absolute;inset:0}
.tag{position:absolute;top:262px;left:0;right:0;text-align:center;z-index:2}
.tag span{display:inline-block;font-family:'JetBrains Mono',monospace;font-weight:800;font-size:38px;letter-spacing:4px;color:#fff;background:#1a1033;padding:10px 26px;border-radius:10px}
#wrap{position:absolute;left:56px;right:56px;top:300px;height:470px;display:flex;align-items:center;justify-content:center;background:#fff;border:10px solid #1a1033;border-radius:36px;box-shadow:14px 16px 0 #1a1033}
#t{white-space:nowrap;font-weight:900;font-size:100px;line-height:1.1;text-align:center;letter-spacing:-1px;color:#1a1033}
#t .w{display:inline-block}
#t .h{color:${TH.accent};margin:0 .08em}
#stk{position:absolute;font-size:118px;left:880px;top:220px;z-index:3;filter:drop-shadow(6px 8px 0 #1a1033)}
#flash{position:absolute;inset:0;background:#fff;opacity:0}
</style></head><body>
<div id="stage">
  <svg id="bg" width="1080" height="1920" viewBox="0 0 1080 1920"></svg>
  <div id="wrap"><div id="t"></div></div>
  <div class="tag"><span id="tag"></span></div>
  <div id="stk"></div>
</div>
<svg id="fx" width="1080" height="1920"></svg>
<div id="flash"></div>
<script>
const C=${JSON.stringify(CLASSES)}, CS=${JSON.stringify(clsStart)};
const INK='#1a1033', PINK=${JSON.stringify(TH.accent)}, TH=${JSON.stringify(TH)};
const cl=x=>Math.max(0,Math.min(1,x));
const eob=(x,c1=1.7)=>{const c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
const mono=(x,y,s,size,fill,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-family="JetBrains Mono" font-weight="800" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'">'+s+'</text>';
const big=(x,y,s,size,fill,anchor='middle',extra='')=>'<text x="'+x+'" y="'+y+'" font-family="Inter Display" font-weight="900" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'" '+extra+'>'+s+'</text>';
const emo=(x,y,e,size)=>'<text x="'+x+'" y="'+y+'" font-family="Noto Color Emoji" font-size="'+size+'" text-anchor="middle" dominant-baseline="central">'+e+'</text>';
let words=[];
window.setup=function(text,tag,sticker){
  const t=document.getElementById('t'); let html='', hl=false;
  text.split('<br>').forEach((line,li)=>{ if(li) html+='<br>';
    line.split(' ').forEach((w,wi)=>{ let s=w, start=hl;
      if(s.startsWith('*')){ s=s.slice(1); start=true; hl=true; }
      let endHl=false; if(s.endsWith('*')){ s=s.slice(0,-1); endHl=true; }
      html+=(wi?' ':'')+'<span class="w'+(start?' h':'')+'">'+s+'</span>'; if(endHl) hl=false; }); });
  t.innerHTML=html; let size=100; t.style.fontSize=size+'px';
  while((t.scrollWidth>900||t.scrollHeight>420)&&size>48){ size-=4; t.style.fontSize=size+'px'; }
  words=[...t.querySelectorAll('.w')];
  document.getElementById('tag').textContent=tag;
  document.getElementById('stk').textContent=sticker||'';
};
function card(k,x,y,w,h,revealed,sel,t){
  const c=C[k]; let g='<g transform="translate('+x+','+y+')">';
  g+='<rect x="8" y="10" width="'+w+'" height="'+h+'" rx="24" fill="'+INK+'"/>';
  g+='<rect width="'+w+'" height="'+h+'" rx="24" fill="'+(revealed?c.color:'#fff')+'" stroke="'+(sel?PINK:INK)+'" stroke-width="'+(sel?12:7)+'"/>';
  if(revealed){ g+=emo(w/2,h/2-8,c.icon,88)+mono(w/2,h-16,c.tier+'-TIER',24,INK,'middle'); }
  else g+=big(w/2,h/2+38,'?',110,INK);
  return g+'</g>';
}
window.frame=function(st){
  const t=st.t; let s='';
  // background: halftone + moving stripes
  s+='<defs><pattern id="dots" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="translate('+((t*24)%36)+','+((t*24)%36)+')"><circle cx="9" cy="9" r="6" fill="'+TH.dots+'" opacity=".55"/></pattern>'
    +'<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+TH.bg[0]+'"/><stop offset="1" stop-color="'+TH.bg[1]+'"/></linearGradient></defs>';
  s+='<rect width="1080" height="1920" fill="url(#g)"/><rect width="1080" height="1920" fill="url(#dots)"/>';
  const off=(t*70)%160; for(let i=-2;i<16;i++){ const x=i*160+off; s+='<polygon points="'+x+',800 '+(x+70)+',800 '+(x-330)+',1920 '+(x-400)+',1920" fill="#fff" opacity=".13"/>'; }
  // header banner
  const blink=Math.floor(t*2.5)%2===0;
  s+='<rect x="0" y="70" width="1080" height="130" fill="'+INK+'"/>'+mono(540,158,TH.header,58,'#ffd84a','middle')+(blink?mono(1010,158,'P1',40,PINK,'end'):'');
  s+=mono(70,158,'◀',40,'#fff')+mono(1000-90,158,'',40,'#fff');
  // which class is featured
  const k=st.cls, all=st.cls==='all';
  const revealed=C.map((_,i)=>all||t>=CS[i]+0.15);
  // featured card
  if(typeof k==='number'){
    const c=C[k], age=t-CS[k], inP=eob(cl(age/0.45),1.3), cx=90+(1-inP)*1100;
    s+='<g transform="translate('+cx+',850)">';
    s+='<rect x="14" y="16" width="900" height="690" rx="40" fill="'+INK+'"/><rect width="900" height="690" rx="40" fill="#fff" stroke="'+INK+'" stroke-width="10"/>';
    s+='<rect width="900" height="210" rx="40" fill="'+c.color+'"/><rect y="170" width="900" height="40" fill="'+c.color+'"/><line x1="0" y1="210" x2="900" y2="210" stroke="'+INK+'" stroke-width="8"/><rect width="900" height="690" rx="40" fill="none" stroke="'+INK+'" stroke-width="10"/>';
    const bob=Math.sin(t*4)*8;
    s+='<circle cx="150" cy="'+(150+bob)+'" r="112" fill="#fff" stroke="'+INK+'" stroke-width="9"/>'+emo(150,150+bob,c.icon,140);
    const nsz=Math.min(74,560/(c.name.length*0.74));
    s+=mono(300,86,'THE',34,INK)+big(298,166,c.name,nsz,INK,'start');
    const stats=[[TH.stats[0],c.speed],[TH.stats[1],c.patience],[TH.stats[2],c.chaos]];
    stats.forEach(([lab,v],i)=>{ const y=330+i*110, p=eob(cl((age-0.35-i*0.15)/0.6),1.2);
      s+=mono(60,y+38,lab,36,INK)+'<rect x="330" y="'+y+'" width="500" height="50" rx="12" fill="#eee6d4" stroke="'+INK+'" stroke-width="6"/>';
      const fw=Math.max(0,490*v/100*p); if(fw>0) s+='<rect x="335" y="'+(y+5)+'" width="'+fw+'" height="40" rx="8" fill="'+(i===2?PINK:'#3ec46d')+'"/>';
      for(let j=1;j<10;j++) s+='<line x1="'+(330+j*50)+'" y1="'+(y+6)+'" x2="'+(330+j*50)+'" y2="'+(y+44)+'" stroke="'+INK+'" stroke-width="2" opacity=".25"/>'; });
    // tier stamp
    const sa=age-1.0; if(sa>0){ const sc=1+2.2*(1-eob(cl(sa/0.3),1.1)); s+='<g transform="translate(790,610) rotate(-12) scale('+sc+')" opacity="'+cl(sa/0.12)+'"><circle r="92" fill="'+c.tierColor+'" stroke="'+INK+'" stroke-width="10"/>'+big(0,40,c.tier,120,'#fff','middle','stroke="'+INK+'" stroke-width="8" paint-order="stroke"')+'</g>'; }
    if(st.tip){ const tp=eob(cl(st.lu/0.35),1.6); s+='<g transform="translate(60,'+(612)+') scale('+tp+')">'+'<rect x="0" y="0" width="260" height="62" rx="14" fill="'+INK+'"/>'+mono(130,44,'PRO TIP',36,'#ffd84a','middle')+'</g>'; }
    s+='</g>';
  } else {
    // mystery card for intro/ending
    const pulse=1+0.04*Math.sin(t*6);
    s+='<g transform="translate(540,1215) scale('+pulse+')"><rect x="-436" y="-339" width="900" height="690" rx="40" fill="'+INK+'"/><rect x="-450" y="-355" width="900" height="690" rx="40" fill="#fff" stroke="'+INK+'" stroke-width="10"/>';
    if(all){ s+=big(0,-130,'WHICH ONE',96,INK)+big(0,-20,'ARE YOU?',96,PINK)+mono(0,120,TH.ask,44,INK,'middle')+emo(0,230,'👇',110); }
    else { s+=big(0,90,'?',360,INK)+mono(0,250,'CHOOSE WISELY',42,PINK,'middle'); }
    s+='</g>';
  }
  // bottom select grid
  const sel = typeof k==='number' ? k : (all ? Math.floor(t*3)%5 : Math.floor(t*7)%5);
  for(let i=0;i<5;i++){ const x=40+i*204, y=1640, isSel=i===sel, lift=isSel?-14+Math.sin(t*8)*4:0;
    s+=card(i,x,y+lift,170,190,revealed[i],isSel,t);
    if(isSel) s+='<g transform="translate('+(x+85)+','+(y-36+Math.sin(t*8)*6)+')"><polygon points="-26,-30 26,-30 0,0" fill="'+PINK+'" stroke="'+INK+'" stroke-width="5"/>'+mono(0,-42,'P1',34,INK,'middle')+'</g>'; }
  document.getElementById('bg').innerHTML=s;
  // text pop
  const n=words.length, step=Math.min(0.11,0.6/Math.max(1,n));
  words.forEach((w,i)=>{ const dd=0.05+i*step, p=cl(((st.instant?st.lu+3:st.lu)-dd)/0.2), hl=w.classList.contains('h');
    let sc=eob(p,2.4), rot=0; if(hl){ const q=cl((st.lu-dd-0.15)/0.35); sc*=1+0.16*Math.sin(q*Math.PI); rot=Math.sin(t*3+i)*2; }
    w.style.opacity=Math.min(1,p*2); w.style.transform='translateY('+((1-p)*36)+'px) scale('+sc+') rotate('+rot+'deg)'; });
  const sk=document.getElementById('stk'), sp=cl((st.lu-0.5)/0.18);
  sk.style.opacity=sp>0?1:0; sk.style.transform='scale('+(sp>0?(1+(1-sp)*2.2):0)+') rotate('+(10+Math.sin(t*4)*6)+'deg)';
  let sx=0,sy=0,fl=0; if(st.punch&&st.lu<0.4){ const a=(1-st.lu/0.4)*14; sx=Math.sin(st.lu*90)*a; sy=Math.cos(st.lu*70)*a; fl=0.3*cl(1-st.lu/0.2); }
  document.getElementById('stage').style.transform='translate('+sx+'px,'+sy+'px)';
  document.getElementById('flash').style.opacity=fl;
  let fx=''; if(st.confetti){ const cols=['#ffd84a',PINK,'#3ec46d','#3C7DD9','#fff'];
    for(let i=0;i<70;i++){ const x=(i*157)%1080, v=260+((i*37)%200), y=-60+((st.lu*v+(i*89)%1900)%1980), r=(st.lu*200+i*40)%360;
      fx+='<rect x="'+(x+Math.sin(st.lu*3+i)*30)+'" y="'+y+'" width="18" height="30" rx="4" fill="'+cols[i%5]+'" stroke="'+INK+'" stroke-width="2" transform="rotate('+r+' '+x+' '+y+')"/>'; } }
  document.getElementById('fx').innerHTML=fx;
};
</script></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  let cur = -1;
  for (let f = 0; f < N; f++) {
    const t = COVER ? 0.0 : f / FPS;
    let si = slides.findIndex(s => t < s.start + s.dur); if (si < 0) si = slides.length - 1;
    const s = slides[si];
    if (si !== cur) { await page.evaluate(([a, b, c]) => window.setup(a, b, c), [s.t, s.tag, s.sticker || '']); cur = si; }
    const st = { t, lu: t - s.start, cls: s.cls === undefined ? null : s.cls, tip: !!s.tip, punch: !!s.punch, instant: !!s.instant, confetti: !!s.confetti };
    await page.evaluate(x => window.frame(x), st);
    await page.screenshot({ path: path.join(OUT, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
  }
  console.log(`slides ${slides.length}, ${TOTAL.toFixed(1)}s, frames ${N}`);
  await browser.close();
})();
