// Calm "night to sunrise" renderer for motivational videos: soft gradient sky, skyline with a glowing
// drive-thru, rising light particles, gentle word fade-in. Text kept inside TikTok's safe area.
// Usage: node glow.js <slides.json> <framesdir>   (DURS=durations.json to time slides to a voiceover)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const RAW = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const slides = Array.isArray(RAW) ? RAW : RAW.slides;
const OUT = process.argv[3];
const FPS = 30;
const __D = process.env.DURS ? JSON.parse(fs.readFileSync(process.env.DURS, 'utf8')) : null;
let t0 = 0;
slides.forEach((s, i) => { s.start = t0; s.dur = __D ? __D[i] : Math.max(2.2, s.t.split(/\s+/).length / 2.5 + 1.2); t0 += s.dur; });
const TOTAL = t0, N = Math.round(TOTAL * FPS);

const html = `<!DOCTYPE html><html><head><style>
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#0b1026}
body{font-family:'Inter Display','Inter','Noto Color Emoji',sans-serif}
#bg{position:absolute;left:0;top:0}
#wrap{position:absolute;left:70px;width:860px;top:470px;height:700px;display:flex;align-items:center;justify-content:center}
#t{white-space:nowrap;font-weight:800;font-size:92px;line-height:1.16;text-align:center;color:#fff;letter-spacing:-.5px;text-shadow:0 0 30px rgba(0,0,0,.55),0 4px 18px rgba(0,0,0,.5)}
#t .w{display:inline-block}
#t .h{color:#ffd27a;text-shadow:0 0 26px rgba(255,190,90,.65),0 4px 18px rgba(0,0,0,.5)}
</style></head><body>
<svg id="bg" width="1080" height="1920" viewBox="0 0 1080 1920"></svg>
<div id="wrap"><div id="t"></div></div>
<script>
const cl=x=>Math.max(0,Math.min(1,x));
const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,p)=>{const A=hex(a),B=hex(b);return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*p)).join(',')+')'};
let words=[];
window.setup=function(text){
  const t=document.getElementById('t'); let html='', hl=false;
  text.split('<br>').forEach((line,li)=>{ if(li) html+='<br>';
    line.split(' ').forEach((w,wi)=>{ let s=w, start=hl;
      if(s.startsWith('*')){ s=s.slice(1); start=true; hl=true; }
      let endHl=false; if(s.endsWith('*')){ s=s.slice(0,-1); endHl=true; }
      html+=(wi?' ':'')+'<span class="w'+(start?' h':'')+'">'+s+'</span>'; if(endHl) hl=false; }); });
  t.innerHTML=html; let size=92; t.style.fontSize=size+'px';
  while((t.scrollWidth>840||t.scrollHeight>660)&&size>46){ size-=4; t.style.fontSize=size+'px'; }
  words=[...t.querySelectorAll('.w')];
};
// deterministic pseudo-random
const R=i=>{const x=Math.sin(i*127.1)*43758.5453;return x-Math.floor(x)};
window.frame=function(st){
  const t=st.t, p=ease(cl(st.p)); let s='';
  // sky: night -> dawn
  const top=mix('#070a1e','#3d6fb6',p), mid=mix('#1b1f4a','#f29a7a',p), low=mix('#3a2a5e','#ffd59a',p);
  s+='<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+top+'"/><stop offset=".62" stop-color="'+mid+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient>'
    +'<radialGradient id="sun"><stop offset="0" stop-color="#fff6d8"/><stop offset=".45" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></radialGradient>'
    +'<radialGradient id="glow"><stop offset="0" stop-color="#ffcf6b" stop-opacity=".85"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient>'
    +'<radialGradient id="bokeh"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
  s+='<rect width="1080" height="1920" fill="url(#sky)"/>';
  // stars fade out with the dawn
  const so=cl(1-p*1.6); if(so>0) for(let i=0;i<90;i++){ const x=R(i)*1080, y=R(i+300)*1150, tw=.5+.5*Math.sin(t*2+i);
    s+='<circle cx="'+x+'" cy="'+y+'" r="'+(1.2+R(i+600)*2.2)+'" fill="#fff" opacity="'+(so*(.35+.55*tw))+'"/>'; }
  // moon sets, sun rises
  const my=200+p*220, mo=cl(1-p*2.2); s+='<circle cx="900" cy="'+my+'" r="58" fill="#f3f0ff" opacity="'+mo+'"/><circle cx="920" cy="'+(my-13)+'" r="52" fill="'+top+'" opacity="'+mo+'"/>';
  const sp=cl((st.p-0.55)/0.45), sy=1620-ease(sp)*430; if(sp>0) s+='<circle cx="540" cy="'+sy+'" r="'+(420)+'" fill="url(#sun)" opacity="'+sp+'"/>';
  // far skyline
  let x=0,i=0; const far=mix('#141433','#5a4a6e',p);
  while(x<1080){ const w=70+R(i)*90, h=180+R(i+50)*260; s+='<rect x="'+x+'" y="'+(1500-h)+'" width="'+w+'" height="'+(h+40)+'" fill="'+far+'"/>';
    for(let wy=1500-h+24;wy<1480;wy+=44) for(let wx=x+14;wx<x+w-18;wx+=30){ if(R(wx*3+wy)>0.62){ const off=R(wx+wy*7)<p*1.1; s+='<rect x="'+wx+'" y="'+wy+'" width="12" height="18" fill="#ffd27a" opacity="'+(off?0.08:0.55)+'"/>'; } }
    x+=w+6; i++; }
  // ground + road
  const near=mix('#0b0b1e','#2c2238',p);
  s+='<rect y="1500" width="1080" height="420" fill="'+near+'"/>';
  s+='<rect y="1690" width="1080" height="120" fill="'+mix('#15152c','#3b3148',p)+'"/>';
  for(let k=0;k<8;k++){ const dx=((k*170 - t*40)%1360+1360)%1360-140; s+='<rect x="'+dx+'" y="1744" width="90" height="10" rx="5" fill="#ffd27a" opacity=".45"/>'; }
  // drive-thru building with glowing window and sign
  s+='<circle cx="300" cy="1520" r="300" fill="url(#glow)" opacity="'+(0.55*(1-p*.6))+'"/>';
  s+='<rect x="120" y="1360" width="380" height="240" rx="10" fill="'+mix('#1d1838','#4a3a55',p)+'"/><rect x="100" y="1330" width="420" height="44" rx="8" fill="'+mix('#2a2350','#5a4866',p)+'"/>';
  s+='<rect x="320" y="1430" width="140" height="110" rx="8" fill="#ffcf6b" opacity=".92"/><rect x="330" y="1440" width="120" height="90" rx="6" fill="#ffe7b0"/>';
  const flick=Math.sin(t*13)>-.92?1:.35;
  s+='<rect x="150" y="1420" width="140" height="64" rx="10" fill="#140f2a" stroke="#ff7ab6" stroke-width="4" opacity="'+flick+'"/><text x="220" y="1464" font-family="Inter Display" font-weight="900" font-size="32" fill="#ff9acb" text-anchor="middle" opacity="'+flick+'">OPEN</text>';
  s+='<rect x="560" y="1400" width="16" height="200" fill="'+mix('#1d1838','#4a3a55',p)+'"/><rect x="520" y="1360" width="96" height="56" rx="10" fill="#140f2a" stroke="#ffd27a" stroke-width="4"/><text x="568" y="1398" font-family="Inter Display" font-weight="900" font-size="30" fill="#ffd27a" text-anchor="middle">➜</text>';
  // rising bokeh
  for(let k=0;k<26;k++){ const bx=R(k+900)*1080 + Math.sin(t*.6+k)*30, v=18+R(k+1000)*30, by=1920-((t*v+R(k+1100)*1920)%2000), r=6+R(k+1200)*16;
    s+='<circle cx="'+bx+'" cy="'+by+'" r="'+r+'" fill="url(#bokeh)" opacity="'+(.18+.25*R(k+1300))+'"/>'; }
  // soft vignette for text
  s+='<rect width="1080" height="1920" fill="#000" opacity=".12"/>';
  document.getElementById('bg').innerHTML=s;
  const n=words.length, step=Math.min(0.14,0.9/Math.max(1,n));
  words.forEach((w,i)=>{ const a=cl(((st.instant?st.lu+3:st.lu)-0.05-i*step)/0.38), e=ease(a);
    w.style.opacity=e; w.style.transform='translateY('+((1-e)*26)+'px)'; w.style.filter='blur('+((1-e)*8)+'px)'; });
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
    const t = f / FPS;
    let si = slides.findIndex(s => t < s.start + s.dur); if (si < 0) si = slides.length - 1;
    const s = slides[si];
    if (si !== cur) { await page.evaluate(a => window.setup(a), s.t); cur = si; }
    await page.evaluate(x => window.frame(x), { t, p: t / TOTAL, lu: t - s.start, instant: !!s.instant });
    await page.screenshot({ path: path.join(OUT, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
  }
  console.log(`slides ${slides.length}, ${TOTAL.toFixed(1)}s, frames ${N}`);
  await browser.close();
})();
