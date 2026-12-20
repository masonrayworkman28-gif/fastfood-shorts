// Renders an animation strip (1080x560) whose scene follows the text cards.
// Usage: node scenes.js <outdir> <slides.json>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
const slides = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const FPS = 30, W = 1080, H = 560, FADE = 0.35;

// Same timing as render.js.
const __D = process.env.DURS ? JSON.parse(fs.readFileSync(process.env.DURS, 'utf8')) : null; let __di = 0;
function holdFor(text) {
  if (__D) return __D[__di++];
  const words = text.replace(/<br>|\*/g, ' ').trim().split(/\s+/).length;
  return Math.max(1.6, words / 2.8 + 0.75);
}
const sceneFor = tag =>
  tag.startsWith('TIP 1') ? 'phone' : tag.startsWith('TIP 2') ? 'special' : tag.startsWith('TIP 3') ? 'money' :
  tag.startsWith('TIP 4') ? 'coupon' : tag.startsWith('TIP 5') ? 'close' : tag === 'REAL TALK' ? 'thanks' :
  tag === 'COMMENT BELOW' ? 'comment' : 'burger';

// Merge consecutive slides with the same scene into blocks.
const blocks = [];
let t0 = 0;
for (const [text, tag, forced] of slides) {
  const d = holdFor(text), sc = forced || sceneFor(tag);
  if (blocks.length && blocks[blocks.length - 1].scene === sc) blocks[blocks.length - 1].end += d;
  else blocks.push({ scene: sc, start: t0, end: t0 + d });
  t0 += d;
}
const TOTAL = t0;

const html = `<!DOCTYPE html><html><head><style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#121010;font-family:'Inter Display','Inter',sans-serif}
svg{display:block}
</style></head><body><svg id="s" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"></svg>
<script>
const W=${W},H=${H},BASE=430,CX=540,Y='#FFC83D',INK='#121010';
const eob=(x,c1=1.1)=>{const c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
const eo=x=>1-Math.pow(1-x,3), ei=x=>x*x*x;
const cl=x=>Math.max(0,Math.min(1,x));
const txt=(x,y,s,size,fill,anchor='middle',w=900)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+w+'" fill="'+fill+'" text-anchor="'+anchor+'">'+s+'</text>';
const badge=(x,y,sc,s,rot=-8,bg=Y,fg=INK,size=40)=>{const w=s.length*size*0.62+48;return '<g transform="translate('+x+','+y+') scale('+sc+') rotate('+rot+')"><rect x="'+(-w/2)+'" y="-38" width="'+w+'" height="76" rx="14" fill="'+bg+'"/>'+txt(0,14,s,size,fg)+'</g>'};
const counter=()=>'<rect x="0" y="'+BASE+'" width="'+W+'" height="'+(H-BASE)+'" fill="url(#steel)"/><rect x="0" y="'+BASE+'" width="'+W+'" height="6" fill="#8a847d"/>';
const heart=(x,y,s,fill,op)=>'<path transform="translate('+x+','+y+') scale('+s+')" d="M0,8 C0,-4 -18,-4 -18,6 C-18,16 0,24 0,30 C0,24 18,16 18,6 C18,-4 0,-4 0,8Z" fill="'+fill+'" opacity="'+op+'"/>';

// ---------- burger station ----------
const L=[['bun',44],['patty',42],['cheese',16],['lettuce',18],['tomato',20],['top',92]];
function layer(n,x,y){
  switch(n){
    case 'bun': return '<rect x="'+(x-150)+'" y="'+(y-44)+'" width="300" height="44" rx="20" fill="#D98A2B"/><rect x="'+(x-150)+'" y="'+(y-44)+'" width="300" height="14" rx="7" fill="#F2B866"/>';
    case 'patty': { let g='<rect x="'+(x-162)+'" y="'+(y-42)+'" width="324" height="42" rx="21" fill="#5A2E1A"/>';
      for(let i=0;i<5;i++) g+='<rect x="'+(x-110+i*50)+'" y="'+(y-30)+'" width="26" height="6" rx="3" fill="#3B1C0E"/>'; return g; }
    case 'cheese': return '<path d="M'+(x-165)+' '+(y-16)+' H'+(x+165)+' V'+(y-4)+' L'+(x+120)+' '+y+' L'+(x+95)+' '+(y+26)+' L'+(x+70)+' '+y+' L'+(x-40)+' '+y+' L'+(x-62)+' '+(y+32)+' L'+(x-86)+' '+y+' L'+(x-165)+' '+(y-4)+' Z" fill="'+Y+'"/>';
    case 'lettuce': { let d='M'+(x-170)+' '+(y-10); for(let i=0;i<=17;i++){const px=x-170+i*20; d+=' Q'+(px+10)+' '+(y+(i%2?10:-4))+' '+(px+20)+' '+(y-6);} d+=' V'+(y-18)+' H'+(x-170)+' Z'; return '<path d="'+d+'" fill="#5BBF4A"/>'; }
    case 'tomato': return '<ellipse cx="'+(x-72)+'" cy="'+(y-10)+'" rx="84" ry="11" fill="#E0412F"/><ellipse cx="'+(x+72)+'" cy="'+(y-10)+'" rx="84" ry="11" fill="#E0412F"/>';
    case 'top': { let g='<path d="M'+(x-158)+' '+y+' Q'+(x-160)+' '+(y-92)+' '+x+' '+(y-92)+' Q'+(x+160)+' '+(y-92)+' '+(x+158)+' '+y+' Z" fill="#E39A35"/>';
      g+='<path d="M'+(x-120)+' '+(y-58)+' Q'+x+' '+(y-104)+' '+(x+120)+' '+(y-58)+'" stroke="#F5C27A" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/>';
      for(const [sx,sy] of [[-80,-50],[-30,-70],[25,-74],[75,-58],[-110,-28],[110,-30],[0,-45],[-55,-30],[55,-34]]) g+='<ellipse cx="'+(x+sx)+'" cy="'+(y+sy)+'" rx="7" ry="4" fill="#FFF3D6"/>';
      return g; }
  }
}
function ticket(x,y,n){
  return '<g transform="translate('+x+','+y+') rotate(-2)"><rect width="150" height="96" rx="6" fill="#F4EFE6"/><rect width="150" height="16" rx="6" fill="'+Y+'"/>'
   +txt(12,44,'#'+n,22,INK,'start')+'<rect x="12" y="56" width="110" height="7" rx="3" fill="#bdb6aa"/><rect x="12" y="72" width="80" height="7" rx="3" fill="#bdb6aa"/></g>';
}
function burger(u,t){
  const T=4.0, idx=Math.floor(u/T), lt=u-idx*T;
  let s='<rect x="0" y="92" width="'+W+'" height="8" fill="#3a3531"/>';
  const sp=90,gap=210,off=(t*sp)%gap;
  for(let i=-1;i<7;i++) s+=ticket(i*gap-off+30,100,1040+Math.floor(t*sp/gap)+i);
  s+=counter();
  const slide=lt>3.2?ei(cl((lt-3.2)/0.55))*820:0;
  let y=BASE; s+='<ellipse cx="'+(CX+slide)+'" cy="'+(BASE+4)+'" rx="190" ry="14" fill="#000" opacity=".35"/>';
  for(let i=0;i<L.length;i++){ const p=cl((lt-0.15-i*0.36)/0.3); if(p<=0) break;
    s+='<g opacity="'+Math.min(1,p*4)+'">'+layer(L[i][0],CX+slide,y+(1-eob(p))*-420)+'</g>'; y-=L[i][1]; }
  if(lt>2.35&&lt<3.6){ const op=lt>3.3?cl((3.6-lt)/0.3):1; s+='<g opacity="'+op+'">'+badge(CX+250,250,eob(cl((lt-2.35)/0.25),1.9),'ORDER UP!')+'</g>'; }
  return s;
}

// ---------- tip 1: on the phone, line building up ----------
function car(x,color,wheelSpin){
  const b=BASE-6;
  return '<g transform="translate('+x+',0)"><path d="M-95 '+(b-30)+' Q-95 '+(b-62)+' -60 '+(b-64)+' L-40 '+(b-100)+' Q-34 '+(b-110)+' -20 '+(b-110)+' L45 '+(b-110)+' Q58 '+(b-110)+' 66 '+(b-98)+' L84 '+(b-64)+' Q100 '+(b-60)+' 100 '+(b-36)+' L100 '+(b-22)+' L-95 '+(b-22)+' Z" fill="'+color+'"/>'
   +'<path d="M-30 '+(b-66)+' L-18 '+(b-98)+' L6 '+(b-98)+' L6 '+(b-66)+' Z M16 '+(b-66)+' L16 '+(b-98)+' L42 '+(b-98)+' L60 '+(b-66)+' Z" fill="#9fd3e6" opacity=".85"/>'
   +[-55,58].map(wx=>'<circle cx="'+wx+'" cy="'+(b-20)+'" r="22" fill="#1d1b1a"/><circle cx="'+wx+'" cy="'+(b-20)+'" r="9" fill="#8a847d"/>').join('')+'</g>';
}
function phone(u){
  let s=counter();
  s+='<rect x="0" y="'+(BASE+40)+'" width="'+W+'" height="8" fill="'+Y+'" opacity=".35"/>';
  // speaker post
  s+='<rect x="96" y="250" width="16" height="'+(BASE-250)+'" fill="#5d5853"/><rect x="50" y="190" width="108" height="92" rx="12" fill="#2f2b28" stroke="#5d5853" stroke-width="4"/>';
  for(let i=0;i<4;i++) s+='<rect x="68" y="'+(208+i*14)+'" width="72" height="6" rx="3" fill="#5d5853"/>';
  // cars: first at speaker, others arrive and queue
  const colors=['#E0412F','#3C7DD9','#5BBF4A','#E8E2D6','#9b59b6'];
  const slots=[290,520,750,980,1210];
  for(let i=0;i<5;i++){ const arrive=i===0?0:0.3+i*0.75; const p=eo(cl((u-arrive)/0.7)); if(i>0&&p<=0) continue;
    const x=i===0?slots[0]:slots[i]+(1-p)*700; s+=car(x,colors[i]); }
  // phone + typing dots over car 1
  const by=150+Math.sin(u*4)*6;
  s+='<g transform="translate(300,'+by+')"><rect x="-30" y="-52" width="60" height="104" rx="12" fill="#1d1b1a" stroke="#8a847d" stroke-width="4"/><rect x="-22" y="-40" width="44" height="78" rx="4" fill="#3C7DD9"/></g>';
  s+='<g transform="translate(400,'+(by-40)+')"><rect x="-56" y="-30" width="112" height="60" rx="30" fill="#F4EFE6"/>';
  for(let k=0;k<3;k++){ const a=0.35+0.65*Math.max(0,Math.sin(u*7-k*0.9)); s+='<circle cx="'+(-26+k*26)+'" cy="0" r="9" fill="'+INK+'" opacity="'+a+'"/>'; }
  s+='</g>';
  // timer
  const secs=Math.floor(u*6), mm=Math.floor(secs/60), ss=String(secs%60).padStart(2,'0');
  s+='<g transform="translate(900,120)"><rect x="-120" y="-44" width="240" height="88" rx="16" fill="#2f2b28" stroke="#E0412F" stroke-width="5"/>'+txt(0,20,mm+':'+ss,56,'#E0412F')+'</g>';
  return s;
}

// ---------- tip 2: special order ticket keeps printing ----------
function special(u){
  let s=counter();
  const items=['1 BURGER','NO PICKLES','NO ONION','EXTRA SAUCE','LIGHT ICE','CUT IN HALF','SAUCE ON SIDE'];
  const len=Math.min(60+u*110, 60+items.length*44);
  s+='<rect x="'+(CX-150)+'" y="40" width="300" height="70" rx="14" fill="#2f2b28" stroke="#5d5853" stroke-width="4"/><rect x="'+(CX-110)+'" y="96" width="220" height="10" rx="5" fill="#121010"/>';
  s+='<g><rect x="'+(CX-140)+'" y="100" width="280" height="'+len+'" fill="#F4EFE6"/>';
  for(let i=0;i<items.length;i++){ const yy=100+40+i*44; if(yy>100+len-10) break;
    s+=txt(CX-120,yy,items[i],26,i===0?INK:'#c0392b','start',800); }
  s+='</g>';
  if(u>1.8){ const p=eob(cl((u-1.8)/0.3),1.9); s+=badge(CX+290,200,p,'+1 MIN',-8); }
  // clock
  const cx=230,cy=230,ang=u*120;
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="70" fill="#F4EFE6" stroke="'+Y+'" stroke-width="10"/><line x1="'+cx+'" y1="'+cy+'" x2="'+(cx+48*Math.sin(ang*Math.PI/180))+'" y2="'+(cy-48*Math.cos(ang*Math.PI/180))+'" stroke="'+INK+'" stroke-width="8" stroke-linecap="round"/><line x1="'+cx+'" y1="'+cy+'" x2="'+cx+'" y2="'+(cy-30)+'" stroke="'+INK+'" stroke-width="10" stroke-linecap="round"/><circle cx="'+cx+'" cy="'+cy+'" r="8" fill="'+INK+'"/>';
  return s;
}

// ---------- tip 3: hand the money over ----------
function bill(x,y,rot){ return '<g transform="translate('+x+','+y+') rotate('+rot+')"><rect x="-90" y="-44" width="180" height="88" rx="8" fill="#6FBF73"/><rect x="-80" y="-34" width="160" height="68" rx="6" fill="none" stroke="#2E7D32" stroke-width="4"/><circle cx="0" cy="0" r="26" fill="#2E7D32"/>'+txt(0,13,'$',38,'#C8E6C9')+'</g>'; }
function money(u){
  let s=counter();
  const T=2.6, lt=u%T;
  // register
  s+='<rect x="700" y="230" width="260" height="170" rx="16" fill="#3a3531"/><rect x="730" y="250" width="200" height="60" rx="8" fill="#1d1b1a"/>'+txt(830,292,'$0.00',34,'#5BBF4A');
  const open=cl((lt-0.9)/0.2)*(lt<2.2?1:cl((2.5-lt)/0.3));
  s+='<rect x="'+(690)+'" y="'+(400+0)+'" width="280" height="'+(30)+'" rx="6" fill="#2c2926"/><rect x="'+(680-open*0)+'" y="'+(400)+'" width="300" height="'+(30+open*40)+'" rx="6" fill="#4a4540"/>';
  // bill travels from left into drawer
  const p=eo(cl(lt/0.9)), x=-120+p*(830+120), y=330-Math.sin(p*Math.PI)*120+(lt>0.9?cl((lt-0.9)/0.25)*80:0), op=lt>1.2?cl((1.5-lt)/0.3):1;
  s+='<g opacity="'+op+'">'+bill(x,y,-10+p*10)+'</g>';
  if(lt>1.0&&lt<2.3){ const q=cl((lt-1.0)/0.5); for(let k=0;k<6;k++){ const a=k*Math.PI/3; s+='<circle cx="'+(830+Math.cos(a)*(40+q*90))+'" cy="'+(400+Math.sin(a)*(30+q*60)-40)+'" r="'+(8*(1-q)+2)+'" fill="'+Y+'" opacity="'+(1-q)+'"/>'; } s+=badge(470,160,eob(cl((lt-1.0)/0.25),1.9),'HAND TO HAND',-6); }
  return s;
}

// ---------- tip 4: coupon gets stamped ----------
function coupon(u){
  let s=counter();
  const T=3.0, lt=u%T;
  const p=eo(cl(lt/0.5)), out=lt>2.5?ei(cl((lt-2.5)/0.45)):0, x=CX-(1-p)*900+out*900;
  s+='<g transform="translate('+x+',260) rotate(-3)"><rect x="-200" y="-110" width="400" height="220" rx="14" fill="#F4EFE6"/><rect x="-184" y="-94" width="368" height="188" rx="10" fill="none" stroke="'+INK+'" stroke-width="5" stroke-dasharray="16 12"/>'
    +txt(0,10,'$1 OFF',84,INK)+txt(0,62,'ANY COMBO',30,'#5d5853',undefined,800);
  if(lt>0.9){ const q=cl((lt-0.9)/0.18), sc=1+(1-q)*1.5;
    s+='<g transform="translate(30,40) rotate(-14) scale('+sc+')" opacity="'+q+'"><rect x="-170" y="-46" width="340" height="92" rx="10" fill="#F4EFE6" fill-opacity=".92" stroke="#E0412F" stroke-width="9"/>'+txt(0,22,'NOT VALID',62,'#E0412F')+'</g>'; }
  s+='</g>';
  return s;
}

// ---------- tip 5: right before close ----------
function close(u){
  let s='';
  const dim=cl((u-1.6)/1.2)*0.45;
  s+=counter();
  // clock
  const cx=230,cy=220,m=Math.min(u/1.4,1)*60;
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="80" fill="#F4EFE6" stroke="'+Y+'" stroke-width="10"/>';
  const ma=(300+m)%360*Math.PI/180;
  s+='<line x1="'+cx+'" y1="'+cy+'" x2="'+(cx+58*Math.sin(ma))+'" y2="'+(cy-58*Math.cos(ma))+'" stroke="'+INK+'" stroke-width="8" stroke-linecap="round"/><line x1="'+cx+'" y1="'+cy+'" x2="'+(cx+32*Math.sin(Math.PI*11/6))+'" y2="'+(cy-32*Math.cos(Math.PI*11/6))+'" stroke="'+INK+'" stroke-width="11" stroke-linecap="round"/><circle cx="'+cx+'" cy="'+cy+'" r="9" fill="'+INK+'"/>';
  // sign flips
  const f=cl((u-1.3)/0.5), sx=Math.cos(f*Math.PI), closed=f>0.5;
  s+='<line x1="'+(CX+100)+'" y1="40" x2="'+(CX+40)+'" y2="160" stroke="#8a847d" stroke-width="4"/><line x1="'+(CX+260)+'" y1="40" x2="'+(CX+320)+'" y2="160" stroke="#8a847d" stroke-width="4"/><circle cx="'+(CX+180)+'" cy="36" r="8" fill="#8a847d"/>';
  s+='<g transform="translate('+(CX+180)+',230) scale('+Math.max(0.02,Math.abs(sx))+',1)"><rect x="-170" y="-75" width="340" height="150" rx="18" fill="'+(closed?'#E0412F':'#5BBF4A')+'"/>'+txt(0,28,closed?'CLOSED':'OPEN',80,'#fff')+'</g>';
  // fryer light goes off
  const on=u<2.2;
  s+='<rect x="40" y="350" width="150" height="80" rx="10" fill="#3a3531"/><circle cx="160" cy="372" r="10" fill="'+(on?'#E0412F':'#4a4540')+'"/>'+txt(80,415,'FRYER',22,'#8a847d',undefined,800);
  s+='<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="#000" opacity="'+dim+'"/>';
  return s;
}

// ---------- thank you ----------
function thanks(u){
  let s=counter();
  for(let k=0;k<9;k++){ const ph=((u*0.45+k/9)%1); const x=140+((k*263)%800)+Math.sin(ph*6+k)*20; s+=heart(x,BASE-20-ph*360,1.6+((k*7)%3)*0.5,k%2?Y:'#E0412F',Math.sin(ph*Math.PI)*0.9); }
  const p=eob(cl(u/0.35),1.9);
  s+='<g transform="translate('+CX+',230) scale('+p+')"><rect x="-260" y="-80" width="520" height="160" rx="80" fill="#F4EFE6"/><path d="M-60 76 L-110 140 L0 76 Z" fill="#F4EFE6"/>'+txt(0,26,'THANK YOU!',78,INK)+'</g>';
  return s;
}

// ---------- comments ----------
function comment(u){
  let s=counter();
  const items=[[260,150,-4],[620,260,3],[420,370,-2]];
  items.forEach(([x,y,r],i)=>{ const p=eob(cl((u-i*0.45)/0.3),1.9); if(p<=0) return;
    s+='<g transform="translate('+x+','+(y-40)+') scale('+p+') rotate('+r+')"><rect x="-190" y="-48" width="380" height="96" rx="20" fill="'+(i===1?Y:'#F4EFE6')+'"/><circle cx="-140" cy="0" r="26" fill="#5d5853"/><rect x="-96" y="-18" width="230" height="12" rx="6" fill="#bdb6aa"/><rect x="-96" y="6" width="160" height="12" rx="6" fill="#bdb6aa"/></g>'; });
  s+=heart(880,260+Math.sin(u*3)*8,3,'#E0412F',0.9);
  return s;
}


// ---------- drive-thru helpers ----------
function speaker(talking,u){
  let s='<rect x="96" y="250" width="16" height="'+(BASE-250)+'" fill="#5d5853"/><rect x="50" y="190" width="108" height="92" rx="12" fill="#2f2b28" stroke="#5d5853" stroke-width="4"/>';
  for(let i=0;i<4;i++) s+='<rect x="68" y="'+(208+i*14)+'" width="72" height="6" rx="3" fill="#5d5853"/>';
  if(talking) for(let k=0;k<3;k++){ const ph=(u*1.6+k/3)%1; s+='<path d="M'+(170+ph*60)+' '+(200-ph*20)+' Q'+(190+ph*70)+' 236 '+(170+ph*60)+' '+(272+ph*20)+'" stroke="'+Y+'" stroke-width="6" fill="none" stroke-linecap="round" opacity="'+(1-ph)+'"/>'; }
  return s;
}
const road=()=>counter()+'<rect x="0" y="'+(BASE+40)+'" width="'+W+'" height="8" fill="'+Y+'" opacity=".35"/>';

// ---------- greet: wait for the welcome ----------
function greet(u){
  let s=road();
  // car ahead pulling away, then our car arrives
  const away=eo(cl(u/1.4)); s+=car(560+away*700,'#3C7DD9');
  const arrive=eo(cl((u-0.2)/0.9)); s+=car(290-(1-arrive)*0+(1-arrive)*-500,'#E0412F');
  s+=speaker(u>1.2,u);
  if(u<1.2){ s+='<g transform="translate(330,120)"><rect x="-56" y="-30" width="112" height="60" rx="30" fill="#F4EFE6"/>'; for(let k=0;k<3;k++){ const a=0.35+0.65*Math.max(0,Math.sin(u*7-k*0.9)); s+='<circle cx="'+(-26+k*26)+'" cy="0" r="9" fill="'+INK+'" opacity="'+a+'"/>'; } s+='</g>'; }
  else s+=badge(380,120,eob(cl((u-1.2)/0.3),1.9),'WELCOME IN!',-4,'#F4EFE6',INK,44);
  // headset worker side: order ticket finishing
  const p=cl(u/1.1); s+='<g transform="translate(820,150)"><rect x="-120" y="-70" width="240" height="140" rx="12" fill="#F4EFE6"/>'+txt(0,-20,'LAST ORDER',30,INK)+'<rect x="-90" y="5" width="180" height="12" rx="6" fill="#bdb6aa"/><rect x="-90" y="30" width="'+(180*p)+'" height="12" rx="6" fill="#5BBF4A"/></g>';
  return s;
}

// ---------- music: turn it down ----------
function note(x,y,sc,op,fill){ return '<g transform="translate('+x+','+y+') scale('+sc+')" opacity="'+op+'"><ellipse cx="0" cy="0" rx="14" ry="10" fill="'+fill+'" transform="rotate(-20)"/><rect x="10" y="-52" width="5" height="52" fill="'+fill+'"/><path d="M15 -52 Q35 -44 32 -24" stroke="'+fill+'" stroke-width="5" fill="none"/></g>'; }
function music(u){
  let s=road();
  const amp=u<2.6?1:Math.max(0.12,1-(u-2.6)/0.6);
  s+=speaker(false,u);
  s+='<g transform="translate(0,'+(Math.sin(u*14)*4*amp)+')">'+car(290,'#5BBF4A')+'</g>';
  for(let k=0;k<6;k++){ const ph=(u*0.7+k/6)%1; s+=note(250+k*30+Math.sin(ph*7+k)*30, 300-ph*240, 1.2, (1-ph)*amp, k%2?Y:'#F4EFE6'); }
  // headset
  s+='<g transform="translate(870,170)"><path d="M-70 20 Q-70 -70 0 -70 Q70 -70 70 20" stroke="#8a847d" stroke-width="14" fill="none"/><rect x="-92" y="0" width="44" height="74" rx="14" fill="#3a3531"/><rect x="48" y="0" width="44" height="74" rx="14" fill="#3a3531"/>';
  if(amp>0.5){ for(let k=0;k<3;k++){ const ph=(u*2+k/3)%1; s+='<path d="M'+(104+ph*40)+' '+(10-ph*14)+' Q'+(118+ph*46)+' 37 '+(104+ph*40)+' '+(64+ph*14)+'" stroke="#E0412F" stroke-width="6" fill="none" stroke-linecap="round" opacity="'+(1-ph)+'"/>'; } }
  s+='</g>';
  // equalizer
  for(let k=0;k<7;k++){ const h=20+amp*150*(0.45+0.55*Math.abs(Math.sin(u*9+k*1.3))); s+='<rect x="'+(520+k*36)+'" y="'+(BASE-30-h)+'" width="24" height="'+h+'" rx="6" fill="'+(amp>0.5?'#E0412F':'#5BBF4A')+'"/>'; }
  return s;
}

// ---------- big order: tickets pile up ----------
function bigorder(u){
  let s=counter();
  const n=Math.min(8,Math.floor(u*3)+1);
  for(let i=0;i<n;i++){ const p=eob(cl((u-i/3)/0.25),1.9); s+='<g transform="translate('+(170+(i%4)*220)+','+(110+Math.floor(i/4)*150)+') scale('+p+')">'+ticket(-75,-48,1060+i)+'</g>'; }
  if(u>2.7) s+=badge(CX,385,eob(cl((u-2.7)/0.3),1.9),'8 MEALS',-4);
  return s;
}

// ---------- screen: check your order ----------
function screen(u){
  let s=counter();
  s+='<rect x="'+(CX-280)+'" y="40" width="560" height="360" rx="18" fill="#10223a" stroke="#5d5853" stroke-width="8"/>'+txt(CX,100,'YOUR ORDER',40,Y);
  const items=['1 BURGER COMBO','1 LARGE FRIES',u<4.6?'3 DRINKS':'2 DRINKS'];
  items.forEach((it,i)=>{ const p=cl((u-0.3-i*0.4)/0.25); if(p<=0) return;
    const y=170+i*70, wrong=i===2&&u>3.0&&u<4.6, fixed=i===2&&u>=4.6;
    if(wrong) s+='<rect x="'+(CX-250)+'" y="'+(y-44)+'" width="500" height="60" rx="10" fill="#E0412F" opacity="'+(0.55+0.45*Math.sin(u*10))+'"/>';
    if(fixed) s+='<rect x="'+(CX-250)+'" y="'+(y-44)+'" width="500" height="60" rx="10" fill="#5BBF4A" opacity=".85"/>';
    s+='<g opacity="'+p+'">'+txt(CX-226,y,it,36,'#fff','start',800)+'</g>'; });
  if(u>3.0&&u<4.6) s+=badge(CX+300,330,eob(cl((u-3.0)/0.3),1.9),'WAIT, 2!',-8);
  if(u>=4.6) s+=badge(CX+300,330,eob(cl((u-4.6)/0.3),1.9),'FIXED',-8,'#5BBF4A','#fff');
  return s;
}


// ---------- part 4 scenes ----------
function bubble(x,y,s,sc,bg,fg,size,rot){ const w=s.length*size*0.62+60; return '<g transform="translate('+x+','+y+') scale('+sc+') rotate('+rot+')"><rect x="'+(-w/2)+'" y="-44" width="'+w+'" height="88" rx="44" fill="'+bg+'"/><path d="M-20 40 L-44 78 L14 40 Z" fill="'+bg+'"/>'+txt(0,16,s,size,fg)+'</g>'; }
function snap(u){
  let s=counter();
  const calm=u>5.4, fade=calm?cl(1-(u-5.4)/0.3):1;
  const loud=[[250,150,'SNAP!',0,-8],[560,110,'HEY!',0.7,6],[830,180,'PSST!',1.4,-5],[420,300,'HEY!!',2.1,4],[760,330,'*whistle*',2.8,-6]];
  for(const [x,y,w,t0,r] of loud){ const p=eob(cl((u-t0)/0.25),1.9); if(p<=0) continue; const shake=Math.sin(u*40+t0)*3;
    s+='<g opacity="'+fade+'">'+bubble(x+shake,y,w,p,'#E0412F','#fff',44,r)+'</g>'; }
  if(calm){ const p=eob(cl((u-5.5)/0.3),1.9); s+=bubble(CX,230,'EXCUSE ME!',p,'#5BBF4A','#fff',56,-3);
    if(u>6.0) s+=badge(CX+260,110,eob(cl((u-6.0)/0.25),1.9),'BE RIGHT THERE!',6,Y,INK,32); }
  return s;
}
function newbie(u){
  let s=counter();
  const sw=Math.sin(u*2.2)*5;
  s+='<line x1="'+CX+'" y1="0" x2="'+CX+'" y2="90" stroke="#8a847d" stroke-width="5"/>';
  s+='<g transform="translate('+CX+',230) rotate('+sw+')"><rect x="-210" y="-140" width="420" height="280" rx="22" fill="#F4EFE6"/><path d="M-210 -118 Q-210 -140 -188 -140 H188 Q210 -140 210 -118 V-50 H-210 Z" fill="#E0412F"/>'+txt(0,-78,'TRAINEE',56,'#fff');
  const day=Math.min(7,1+Math.floor(Math.max(0,u-2.9)/0.35));
  s+=txt(0,40,'DAY '+day,84,INK)+'<rect x="-160" y="78" width="320" height="18" rx="9" fill="#d8d1c4"/><rect x="-160" y="78" width="'+(320*day/7)+'" height="18" rx="9" fill="#5BBF4A"/></g>';
  if(u>5.6){ const p=eob(cl((u-5.6)/0.3),1.9); s+=badge(870,130,p,'BE NICE',8,Y,INK,40); }
  return s;
}
function person(x,c){ return '<g transform="translate('+x+',0)"><circle cx="0" cy="'+(BASE-190)+'" r="34" fill="'+c+'"/><rect x="-46" y="'+(BASE-148)+'" width="92" height="148" rx="40" fill="'+c+'"/></g>'; }
function pickup(u){
  let s='';
  // board
  const num=1072+(u>3.2?1:0);
  s+='<rect x="660" y="40" width="360" height="130" rx="14" fill="#10223a" stroke="#5d5853" stroke-width="6"/>'+txt(840,90,'NOW SERVING',28,Y)+txt(840,148,'#'+num,56,'#fff');
  // people crowd, then step back
  const back=eo(cl((u-2.2)/0.8))*1;
  const cols=['#6b6560','#7d746b','#585350','#8a7f74'];
  [[480,0],[560,1],[640,2],[720,3]].forEach(([x,i])=>{ const bx=110+i*120; s+=person(x+(bx-x)*back,cols[i]); });
  s+=counter();
  // pickup shelf with bag
  s+='<rect x="760" y="'+(BASE-14)+'" width="260" height="14" fill="#8a847d"/>';
  const bagx=900-(u>3.2?eo(cl((u-3.2)/0.5))*0:0);
  s+='<g transform="translate('+bagx+','+(BASE-14)+')"><rect x="-55" y="-120" width="110" height="120" rx="6" fill="#c99a5b"/><rect x="-55" y="-120" width="110" height="22" fill="#b5864a"/>'+txt(0,-50,'#1073',24,INK)+'</g>';
  if(u>3.3) s+=badge(480,110,eob(cl((u-3.3)/0.25),1.9),'#1073 READY!',-5,Y,INK,40);
  return s;
}
function trash(u){
  let s=counter();
  // table
  s+='<rect x="180" y="300" width="420" height="26" rx="8" fill="#a0673a"/><rect x="220" y="326" width="18" height="104" fill="#7a4d2a"/><rect x="542" y="326" width="18" height="104" fill="#7a4d2a"/>';
  // bin
  s+='<path d="M800 '+(BASE)+' L780 280 H960 L940 '+BASE+' Z" fill="#3a3531"/><rect x="770" y="266" width="200" height="22" rx="8" fill="#5d5853"/>';
  const items=[[260,'cup'],[350,'wrap'],[440,'fries'],[520,'wrap']];
  items.forEach(([x,k],i)=>{ const t0=0.6+i*0.55, p=cl((u-t0)/0.5); if(p>=1) return;
    const ex=870, ey=250, cx=x+(ex-x)*p, cy=290+(ey-290)*p-Math.sin(p*Math.PI)*170, r=p*300;
    let g;
    if(k==='cup') g='<path d="M-22 -50 H22 L16 0 H-16 Z" fill="#E0412F"/><rect x="-26" y="-58" width="52" height="10" rx="4" fill="#F4EFE6"/>';
    else if(k==='fries') g='<rect x="-12" y="-62" width="7" height="30" fill="'+Y+'"/><rect x="-2" y="-66" width="7" height="34" fill="'+Y+'"/><rect x="8" y="-60" width="7" height="28" fill="'+Y+'"/><path d="M-24 -36 H24 L18 0 H-18 Z" fill="#E0412F"/>';
    else g='<path d="M-30 0 L-20 -22 L0 -16 L18 -30 L30 0 Z" fill="#F4EFE6"/>';
    s+='<g transform="translate('+cx+','+cy+') rotate('+r+')">'+g+'</g>'; });
  if(u>3.0){ const p=cl((u-3.0)/0.6); for(let k=0;k<5;k++){ s+='<path transform="translate('+(230+k*80)+','+(270-((k*37)%40))+') scale('+(0.6+0.6*Math.sin(p*Math.PI+k))+')" d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z" fill="'+Y+'" opacity="'+(1-Math.abs(0.5-p)*0.8)+'"/>'; }
    s+=badge(390,150,eob(cl((u-3.0)/0.25),1.9),'SPOTLESS',-6,Y,INK,40); }
  return s;
}
function miniBurger(x,y,sc){ let g='', yy=0; for(const [n,h] of L){ g+=layer(n,0,yy); yy-=h; } return '<g transform="translate('+x+','+y+') scale('+sc+')">'+g+'</g>'; }
function nonstop(u){
  let s='<rect x="0" y="'+(BASE-26)+'" width="'+W+'" height="26" fill="#3a3531"/>';
  for(let i=0;i<12;i++) s+='<rect x="'+(((i*100-u*300)%1200+1200)%1200-60)+'" y="'+(BASE-22)+'" width="50" height="6" rx="3" fill="#5d5853"/>';
  const sp=330, gap=220;
  for(let i=-1;i<7;i++){ const x=((i*gap+u*sp)%(gap*6))-120; s+=miniBurger(x,BASE-26,0.42); }
  s+=counter();
  const n=Math.floor(u*4.2);
  s+='<g transform="translate(870,120)"><rect x="-150" y="-60" width="300" height="120" rx="16" fill="#2f2b28" stroke="'+Y+'" stroke-width="5"/>'+txt(0,-14,'ORDERS TODAY',26,Y)+txt(0,42,String(120+n),58,'#fff')+'</g>';
  const p=cl(u/6.5);
  s+='<g transform="translate(260,120)">'+txt(-150,-28,'SHIFT',26,Y,'start')+'<rect x="-150" y="-10" width="300" height="26" rx="13" fill="#3a3531"/><rect x="-150" y="-10" width="'+(300*p)+'" height="26" rx="13" fill="#E0412F"/></g>';
  return s;
}

const SCENES={burger,phone,special,money,coupon,close,thanks,comment,greet,music,bigorder,screen,snap,newbie,pickup,trash,nonstop};
window.draw=function(parts,t){
  let s='<defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121010" stop-opacity="1"/><stop offset="1" stop-color="#121010" stop-opacity="0"/></linearGradient>'
    +'<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d5853"/><stop offset="1" stop-color="#2c2926"/></linearGradient></defs>';
  for(const [name,u,op] of parts) s+='<g opacity="'+op+'">'+SCENES[name](u,t)+'</g>';
  s+='<rect x="0" y="0" width="'+W+'" height="70" fill="url(#fade)"/>';
  document.getElementById('s').innerHTML=s;
};
</script></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const n = Math.round(TOTAL * FPS);
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    let bi = blocks.findIndex(b => t < b.end); if (bi < 0) bi = blocks.length - 1;
    const b = blocks[bi], parts = [];
    const into = t - b.start;
    if (bi > 0 && into < FADE) { const prev = blocks[bi - 1]; parts.push([prev.scene, t - prev.start, 1]); parts.push([b.scene, into, into / FADE]); }
    else parts.push([b.scene, into, 1]);
    await page.evaluate(([p, tt]) => window.draw(p, tt), [parts, t]);
    await page.screenshot({ path: path.join(OUT, `a${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  console.log('blocks', blocks.map(b => `${b.scene}@${b.start.toFixed(1)}`).join(' '), `| frames ${n}, ${TOTAL.toFixed(1)}s`);
  await browser.close();
})();
