// Service skit renderer: cartoon server vs. customer in a fast food, casual or fine dining set.
// Usage: DURS=voice-durs.json node skit.js <slides.json> <framesdir>   (voice-env.json beside it moves the mouths)
// Slide keys: scene fast|casual|fine|split, who server|customer (none = narrator), t (subtitle),
//   say (spoken instead of t), mood flat|angry|sad|shock|smug|happy, prop (see PROPS, or an emoji),
//   propX (540 = centre; 880 keeps steam off the face), label (badge), think (thought bubble), punch (snap zoom), shake, rays (manga burst), hush (music stops),
//   split can also take leftWho/rightWho (server|customer), leftScene/rightScene and rightProp; on a split, `who` talks
// Env: JOBS = pages drawing at once (default 4), ONLY=mid draws one frame per line into <framesdir> for a quick look
//   cast (a guest from another set, e.g. "fast" in a fine scene), left/right (split badges), tail,
//   sfx ding|beep|thud|boing|pop|scratch|crash|sting|crickets|tada, voice acting: pitch, bend, pace, drive, gain (tts/voice.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const RAW = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), slides = RAW.slides, OUT = process.argv[3], FPS = 30;
const CAST = JSON.parse(fs.readFileSync(path.join(__dirname, 'skit-cast.json'), 'utf8'));
const D = process.env.DURS ? JSON.parse(fs.readFileSync(process.env.DURS, 'utf8')) : null;
const envF = (process.env.DURS || '').replace('-durs.json', '-env.json');
const ENV = envF && fs.existsSync(envF) ? JSON.parse(fs.readFileSync(envF, 'utf8')) : [];
let t0 = 0; slides.forEach((s, i) => { s.start = t0; s.dur = D ? D[i] : 2.2; t0 += s.dur; });
const N = Math.round(t0 * FPS);

function lib(CAST) {
  const INK = '#17121f', cl = x => Math.max(0, Math.min(1, x));
  const eob = x => { x = cl(x); return 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); };
  const R = (x, y, w, h, r, f, sw = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${sw ? `stroke="${INK}" stroke-width="${sw}"` : ''}/>`;
  const C = (x, y, r, f, sw = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${sw ? `stroke="${INK}" stroke-width="${sw}"` : ''}/>`;
  const P = (d, f = 'none', sw = 8, st = INK) => `<path d="${d}" fill="${f}" ${sw ? `stroke="${st}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`;
  const T = (x, y, s, size, f, a = 'middle', ex = '') => `<text x="${x}" y="${y}" font-family="Inter Display,Inter,Noto Color Emoji" font-weight="900" font-size="${size}" fill="${f}" text-anchor="${a}" ${ex}>${s}</text>`;
  const badge = (x, y, s, bg, fg, size = 64) => { const w = s.length * size * .66 + 70; return R(x - w / 2 + 8, y + 10, w, size * 1.55, 24, INK, 0) + R(x - w / 2, y, w, size * 1.55, 24, bg) + T(x, y + size * 1.13, s, size, fg); };
  const steam = (t, x) => [0, 1, 2].map(i => { const k = (t * .7 + i / 3) % 1; return `<g opacity="${.8 * Math.sin(k * 3.14)}">` + P(`M${x - 60 + i * 60},${-90 - k * 90} q22,-24 0,-48 q-22,-24 0,-48`, 'none', 10, '#fff') + '</g>'; }).join('');
  // Props stand on y=0, centred on x=0
  const PROPS = {
    burger: () => R(-210, -18, 420, 30, 14, '#d8483b') + R(-130, -70, 260, 50, 24, '#e9a14b') + R(-145, -100, 290, 34, 14, '#6b3a22') + P('M-150,-104 l40,22 40,-22 40,22 40,-22 40,22 40,-22 z', '#ffd23e', 6) + P('M-150,-122 q30,-20 60,0 t60,0 t60,0 t60,0 t60,0', 'none', 16, '#58b64a') + P('M-138,-132 q10,-108 138,-108 t138,108 z', '#e9a14b') + [[-60, -190], [0, -212], [58, -186], [-20, -170]].map(p => `<ellipse cx="${p[0]}" cy="${p[1]}" rx="11" ry="7" fill="#fff3d0"/>`).join(''),
    hotburger: t => steam(t, 0).replace(/^/, '<g transform="translate(0,-150)">') + '</g>' + PROPS.burger(),
    bowl: () => R(-250, -16, 500, 24, 12, '#f7f3ea') + P('M-170,-130 h340 q-10,112 -110,112 h-120 q-100,0 -110,-112 z', '#ffffff') + P('M-140,-96 h280', 'none', 6, '#d9b45a'),
    soup: () => R(-250, -16, 500, 24, 12, '#f7f3ea') + P('M-170,-130 h340 q-10,112 -110,112 h-120 q-100,0 -110,-112 z', '#ffffff') + `<ellipse cx="0" cy="-130" rx="170" ry="40" fill="#e8492f" stroke="${INK}" stroke-width="8"/>` + C(-40, -134, 14, '#58b64a', 4) + C(20, -122, 12, '#fff3d0', 4) + C(70, -136, 14, '#58b64a', 4) + T(120, -190, '❄️', 80, '#fff'),
    cloche: () => R(-260, -18, 520, 28, 14, '#cfd4de') + P('M-215,-22 q0,-210 215,-210 t215,210 z', '#e6e9f0') + C(0, -246, 22, '#d9b45a') + P('M-150,-80 q20,-90 90,-112', 'none', 14, '#fff'),
    plate: () => R(-240, -22, 480, 30, 15, '#fff') + P('M-90,-26 q90,-70 180,0 z', '#8a4a2c') + C(110, -40, 14, '#58b64a', 5),
    steak: () => R(-240, -22, 480, 30, 15, '#fff') + P('M-150,-28 q-10,-80 90,-80 q160,0 210,50 q10,30 -20,30 z', '#8a4a2c') + P('M-80,-80 l30,40 M-10,-88 l30,46 M60,-80 l26,38', 'none', 9),
    wine: () => R(-60, -14, 120, 18, 9, '#dfe6ee') + P('M0,-14 v-110', 'none', 14, '#dfe6ee') + P('M-75,-290 h150 q10,166 -75,166 t-75,-166 z', '#ffffff55') + P('M-72,-230 h144 q-4,104 -72,104 t-72,-104 z', '#8e1f3c', 5),
    receipt: () => P('M-90,-10 v-290 l22,16 23,-16 22,16 23,-16 22,16 23,-16 22,16 23,-16 v290 z', '#fff') + [0, 1, 2, 3].map(i => P(`M-60,${-230 + i * 42} h${i == 3 ? 70 : 120}`, 'none', 9, '#8b8797')).join(''),
    water: () => P('M-85,-250 h170 l-20,250 h-130 z', '#ffffff88') + P('M-79,-185 h158 l-15,178 h-128 z', '#6cc4ff', 5) + P('M-50,-150 l8,100', 'none', 12, '#fff'),
    icewater: () => PROPS.water() + R(-50, -215, 52, 52, 10, '#e8f8ff', 6) + R(8, -205, 52, 52, 10, '#e8f8ff', 6) + R(-22, -165, 50, 50, 10, '#e8f8ff', 6),
    hotwater: t => '<g transform="translate(0,-170)">' + steam(t, 0) + '</g>' + PROPS.water(),
    cards: () => [['#e4362b', -24], ['#ffd23e', -8], ['#38a86a', 8], ['#4b7bec', 24]].map(([f, a], i) => `<g transform="translate(${-105 + i * 70},0) rotate(${a})">` + R(-70, -220, 140, 210, 16, f) + R(-70, -185, 140, 34, 0, INK, 0) + '</g>').join(''),
    cup: () => P('M-80,-240 h160 l-22,240 h-116 z', '#fff') + P('M-74,-170 h148 l-8,80 h-132 z', '#e4362b', 5) + R(-92, -262, 184, 28, 12, '#efe9dc') + P('M20,-262 l26,-110', 'none', 16, '#e4362b'),
    fries: () => [-70, -42, -14, 14, 42, 70].map((x, i) => R(x - 13, -250 - (i % 3) * 22, 26, 170, 5, '#ffcf4a', 6)).join('') + P('M-100,-170 q100,50 200,0 l-20,170 h-160 z', '#e4362b'),
    menu: () => R(-130, -300, 260, 300, 14, '#7b2d52') + R(-100, -262, 200, 70, 8, '#f4e6c8', 5) + T(0, -212, 'MENU', 46, INK),
    phone: () => R(-75, -270, 150, 270, 24, '#22222c') + R(-60, -245, 120, 215, 10, '#8fd3ff', 0),
  };
  function person(sc, who, m, t, amp, talking) {
    const c = CAST[sc][who], dark = '#00000022';
    const bob = talking ? Math.sin(t * 9) * 5 * cl(amp * 8) : 0, br = Math.sin(t * 2) * 3; let s = '';
    const hs = { long: P('M-215,-40 q-20,-270 215,-280 q235,10 215,280 l20,330 h-130 v-280 h-210 v280 h-130 z', c.hair), bob: P('M-222,120 q-60,-430 222,-440 q282,10 222,440 q-60,20 -100,-20 v-200 h-244 v200 q-40,40 -100,20 z', c.hair), bun: C(0, -345, 85, c.hair) }[c.style] || '';
    s += `<g transform="translate(0,${bob * .5 + br})">` + hs;
    s += P('M-390,640 q-10,-320 200,-350 h380 q210,30 200,350 z', c.top);
    s += R(-68, 170, 136, 170, 50, c.skin) + P('M-62,235 q62,50 124,0', 'none', 14, dark);
    if (sc === 'fine' && who === 'server') s += P('M-110,292 L0,470 L110,292 l-40,-14 L0,350 L-70,278 z', '#fff') + P('M0,350 l-85,-42 v86 z', '#c2323e') + P('M0,350 l85,-42 v86 z', '#c2323e') + C(0, 350, 20, '#c2323e');
    else if (who === 'server') s += P('M-95,290 L0,390 L95,290', 'none', 24, c.trim) + R(130, 322, 170, 62, 12, '#fff', 6) + T(215, 367, sc === 'fast' ? 'CREW' : 'HI!', 42, INK);
    else if (sc === 'fine') s += [-90, -55, -19, 19, 55, 90].map(x => C(x, 330 + (1 - x * x / 8100) * 38, 19, c.trim, 5)).join('');
    else s += P('M-95,290 q95,110 190,0', 'none', 26, c.trim) + P('M-45,350 v90 M45,350 v90', 'none', 10, '#fff');
    s += '</g>';
    const tilt = { sad: -5, smug: 5, shock: 0, angry: 2 }[m] || 0;
    s += `<g transform="translate(0,${bob + br}) rotate(${tilt + (talking ? Math.sin(t * 5) * 1.6 : 0)})">`;
    s += C(-196, 10, 40, c.skin) + C(196, 10, 40, c.skin) + R(-190, -240, 380, 460, 165, c.skin);
    if (c.style === 'cap') s += P('M-196,-120 q0,-190 196,-190 t196,190 z', c.top) + P('M-200,-118 q230,-56 440,14 q20,30 -20,34 q-220,-40 -420,-10 z', c.trim) + C(0, -215, 36, c.trim, 6) + P('M196,0 q24,140 -76,150', 'none', 14) + R(172, -48, 58, 96, 26, '#30303a') + C(112, 152, 18, '#30303a');
    if (c.style === 'slick') s += P('M-196,-60 q-14,-226 196,-226 t196,226 q-40,-110 -120,-120 q-160,10 -272,120 z', c.hair) + P('M-110,-226 q90,-36 190,0', 'none', 8, '#ffffff44');
    if (c.style === 'short') s += P('M-198,-70 q-30,-150 60,-190 q40,-60 130,-34 q130,-30 180,80 q40,60 26,144 q-30,-90 -90,-100 q-140,30 -230,0 q-60,20 -76,100 z', c.hair);
    if (c.style === 'long' || c.style === 'bob') s += P('M-192,-10 q-10,-262 192,-262 t192,262 q-30,-130 -130,-160 q-120,90 -254,160 z', c.hair);
    if (c.style === 'bun') s += P('M-194,-50 q-10,-222 194,-222 t194,222 q-60,-110 -194,-110 t-194,110 z', c.hair);
    // eyes, brows
    const blink = (t * 1.0 + (who === 'server' ? .4 : 0)) % 3.1 < .11, big = m === 'shock' ? 1.3 : 1, lid = { flat: .5, smug: .45, sad: .25 }[m] || 0;
    [-80, 80].forEach(x => {
      if (blink) s += P(`M${x - 38},0 h76`, 'none', 10); else {
        s += `<ellipse cx="${x}" cy="0" rx="${42 * big}" ry="${48 * big}" fill="#fff" stroke="${INK}" stroke-width="7"/>` + C(x + (m === 'smug' ? 12 : Math.sin(t * .9) * 5), m === 'flat' ? 8 : 4, m === 'shock' ? 14 : 20, INK, 0) + C(x + 8, -5, 6, '#fff', 0);
        if (lid) s += P(`M${x - 47},${-52} h94 v${lid * 96} h-94 z`, c.skin, 0) + P(`M${x - 44},${-52 + lid * 96} h88`, 'none', 9);
      }
      const k = x < 0 ? 1 : -1, b = { angry: [-26, 22], sad: [22, -24], shock: [-36, -36], smug: x < 0 ? [0, 0] : [-34, -34], happy: [-14, -14] }[m] || [0, 0];
      s += P(`M${x - 46 * k},${-82 + b[0]} L${x + 44 * k},${-82 + b[1]}`, 'none', 18, c.hair);
    });
    s += P('M-6,34 q30,34 -10,44', 'none', 9, '#00000055');
    if (c.style === 'slick') s += P('M0,104 q-50,-26 -92,14 M0,104 q50,-26 92,14', 'none', 13, c.hair);
    const o = talking ? cl(amp * 7) : 0, y = 142;
    if (o > .12) s += `<ellipse cx="0" cy="${y}" rx="${48 + o * 10}" ry="${10 + o * 40}" fill="#5a1620" stroke="${INK}" stroke-width="8"/>` + `<ellipse cx="0" cy="${y + o * 26}" rx="${28}" ry="${o * 14}" fill="#e8687a"/>`;
    else if (m === 'shock') s += `<ellipse cx="0" cy="${y}" rx="24" ry="32" fill="#5a1620" stroke="${INK}" stroke-width="8"/>`;
    else s += P({ sad: `M-50,${y + 14} q50,-40 100,0`, angry: `M-52,${y + 10} q52,-28 104,0`, smug: `M-40,${y} q50,24 92,-16`, happy: `M-60,${y - 12} q60,60 120,0` }[m] || `M-46,${y} h92`, 'none', 11);
    if (m === 'sad') { const k = (t * .6) % 1; s += `<g opacity="${1 - k}">` + P(`M86,${54 + k * 120} q-20,34 0,40 q20,-6 0,-40 z`, '#6cc4ff', 5) + '</g>'; }
    return s + '</g>';
  }
  function set(sc, t) {   // back wall
    let s = '';
    if (sc === 'fast') {
      s += R(-400, -400, 1880, 2700, 0, '#ffcf3f', 0); for (let i = 0; i < 14; i++) if (i % 2) s += R(-400 + i * 140, -400, 140, 2700, 0, '#ffc21f', 0);
      s += R(-60, 330, 1200, 270, 0, '#2b2230') + [0, 1, 2].map(i => R(20 + i * 360, 360, 320, 210, 16, ['#e4362b', '#fff6e0', '#38a86a'][i], 6) + T(180 + i * 360, 500, ['🍔', '🍟', '🥤'][i], 120, '#fff')).join('');
    } else if (sc === 'casual') {
      s += R(-400, -400, 1880, 2700, 0, '#b8573a', 0); for (let r = 0; r < 22; r++) for (let c = 0; c < 9; c++) s += R(-200 + c * 190 + (r % 2) * 95, 120 + r * 70, 178, 58, 6, (r * 7 + c * 5) % 4 ? '#a94c31' : '#c96a4a', 0);
      s += [200, 880].map(x => P(`M${x},-400 V330`, 'none', 10) + P(`M${x - 110},420 q10,-100 110,-100 t110,100 z`, '#2f7d5b') + `<circle cx="${x}" cy="440" r="${150 + Math.sin(t * 3) * 4}" fill="#ffe39a" opacity=".28"/>` + C(x, 430, 30, '#ffe9a8', 6)).join('');
    } else {
      s += R(-400, -400, 1880, 2700, 0, '#123a35', 0) + [-60, 320, 700].map(x => R(x, 300, 340, 1100, 8, '#174941', 0) + `<rect x="${x + 22}" y="322" width="296" height="1056" rx="6" fill="none" stroke="#c9a24d" stroke-width="5"/>`).join('');
      s += [130, 950].map(x => `<circle cx="${x}" cy="540" r="${190 + Math.sin(t * 7 + x) * 7}" fill="#ffd98a" opacity=".16"/>` + R(x - 15, 540, 30, 110, 6, '#f7efdc', 5) + P(`M${x},486 q${24 + Math.sin(t * 9 + x) * 5},40 0,54 q-24,-14 0,-54 z`, '#ffb636', 5) + P(`M${x - 46},654 h92 l-20,30 h-52 z`, '#c9a24d', 6)).join('');
    }
    return s;
  }
  const counter = sc => sc === 'fast' ? R(-60, 1290, 1200, 760, 0, '#e4362b') + R(-60, 1290, 1200, 46, 0, '#fff6e0') : sc === 'casual' ? R(-60, 1290, 1200, 760, 0, '#6b3d22') + R(-60, 1290, 1200, 46, 0, '#8d5530') : R(-60, 1290, 1200, 760, 0, '#f6f1e6') + P('M-60,1336 q100,60 200,0 t200,0 t200,0 t200,0 t200,0 t200,0', 'none', 6, '#cfc5ae');
  const prop = (p, t, lu, x = 540) => { if (!p) return ''; const d = (1 - eob(lu / .3)) * -60; return `<g transform="translate(${x},${1312 + d})">` + (PROPS[p] ? PROPS[p](t) : T(0, -10, p, 220, '#fff')) + '</g>'; };
  const rays = t => `<g transform="translate(540,800) rotate(${Math.floor(t * 12) * 7})" opacity=".85">` + [...Array(18)].map((_, i) => `<polygon points="0,0 -90,-1700 90,-1700" fill="${i % 2 ? '#fff' : '#ff4d4d'}" transform="rotate(${i * 20})"/>`).join('') + '</g>';
  const LABEL = { fast: ['#e4362b', '#fff'], casual: ['#38a86a', '#fff'], fine: ['#c9a24d', INK] };
  window.frame = s => {
    const { t, lu, amp } = s; let o = '';
    if (s.scene === 'split') {
      const L = s.leftScene || 'fast', Rr = s.rightScene || 'fine';
      const half = (sc, m, y, id, w, pr) => `<clipPath id="${id}"><rect x="0" y="${y}" width="1080" height="960"/></clipPath><g clip-path="url(#${id})"><g transform="translate(0,${y - 330})">` + set(sc, t) + `<g transform="translate(${540 + (s.shake && s.who === w ? Math.sin(t * 71) * 14 : 0)},930) scale(.92)">` + person(sc, w, m, t, s.who === w ? amp : 0, s.who === w) + '</g>' + (pr ? `<g transform="translate(890,1275)">` + PROPS[pr](t) + '</g>' : '') + '</g></g>';
      o += half(L, s.leftMood || 'flat', 0, 'a', s.leftWho || 'server') + half(Rr, s.rightMood || 'sad', 960, 'b', s.rightWho || 'server', s.rightProp) + R(-20, 948, 1120, 24, 0, INK, 0);
      const p = s.instant ? 1 : eob(lu / .25);
      o += `<g transform="translate(230,300) rotate(-5) scale(${p})">` + badge(0, 0, s.left || '$6 MEAL', ...LABEL[L], 60) + `</g><g transform="translate(${Math.max(232, (s.right || '').length * 20 + 70)},1190) rotate(-5) scale(${p})">` + badge(0, 0, s.right || '$200 MEAL', ...LABEL[Rr], 60) + '</g>';
    } else {
      const z = 1 + .05 * (lu / s.dur) + (s.punch ? .22 * eob(lu / .18) : 0);
      o += `<g transform="translate(540,800) scale(${z}) translate(-540,-800) translate(${s.shake ? Math.sin(t * 71) * 16 * Math.max(.25, 1 - lu * 1.6) : 0},${s.shake ? Math.cos(t * 57) * 12 * Math.max(.25, 1 - lu * 1.6) : 0})">` + set(s.scene, t) + (s.rays ? rays(t) : '') + `<g transform="translate(540,810) scale(${s.who === 'customer' ? -1.12 : 1.12},1.12)">`;
      // text on uniforms must not be mirrored: only customers (no text) are flipped
      o += person(s.cast || s.scene, s.who || 'server', s.mood || 'flat', t, amp, !!s.who && !s.think) + '</g>' + counter(s.scene) + prop(s.prop, t, s.propHold ? 9 : lu, s.propX) + '</g>';
      if (s.label) o += badge(540, 232, s.label, ...LABEL[s.scene], 58);
      if (s.think) o += C(790, 480, 20, '#fff', 6) + C(840, 420, 32, '#fff', 6) + T(900, 400, '💭', 130, '#fff');
    }
    document.getElementById('bg').innerHTML = o;
    const sub = document.getElementById('sub'), k = s.instant ? 1 : .8 + .2 * eob(lu / .16);
    sub.style.transform = `translate(-50%,-50%) scale(${k})`;
  };
  window.setup = s => {
    const w = document.getElementById('sub'); w.className = (s.scene === 'split' ? 'mid ' : '') + (s.who || 'nar') + (s.think ? ' think' : '');
    w.innerHTML = s.t.replace(/\*([^*]+)\*/g, '<b>$1</b>'); let z = s.scene === 'split' ? 104 : 88; w.style.fontSize = z + 'px';
    while ((w.scrollWidth > 960 || w.scrollHeight > 330) && z > 46) w.style.fontSize = (z -= 4) + 'px';
  };
}
const html = `<!DOCTYPE html><html><head><style>html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#17121f}
#bg{position:absolute;left:0;top:0}
#sub{position:absolute;left:50%;top:1490px;white-space:nowrap;text-align:center;font-family:'Inter Display','Inter','Noto Color Emoji',sans-serif;font-weight:900;line-height:1.12;letter-spacing:-1px;color:#fff;background:#17121f;padding:22px 40px 28px;border-radius:30px}
#sub.mid{top:960px} #sub b{color:#ffd23e} #sub.customer{background:#fff;color:#17121f;box-shadow:0 0 0 8px #17121f} #sub.customer b{color:#e4362b} #sub.think{font-style:italic;background:#fff;color:#4a4458;box-shadow:0 0 0 8px #17121f}
</style></head><body><svg id="bg" width="1080" height="1920" viewBox="0 0 1080 1920"></svg><div id="sub"></div>
<script>(${lib.toString()})(${JSON.stringify(CAST)})</script></body></html>`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const draw = async frames => {
    const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    page.on('pageerror', e => { console.error(e); process.exit(1); });
    await page.setContent(html); await page.evaluate(() => document.fonts.ready);
    let cur = -1;
    for (const f of frames) {
      const t = f / FPS; let i = slides.findIndex(s => t < s.start + s.dur - 1e-6); if (i < 0) i = slides.length - 1;
      const s = slides[i]; if (i !== cur) { await page.evaluate(x => setup(x), s); cur = i; }
      await page.evaluate(x => frame(x), { ...s, t, lu: t - s.start, amp: ENV[f] || 0 });
      await page.screenshot({ path: path.join(OUT, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
    }
  };
  const all = process.env.ONLY === 'mid' ? slides.map(s => Math.floor((s.start + s.dur * .6) * FPS)) : [...Array(N).keys()];
  const J = +process.env.JOBS || 4, n = Math.ceil(all.length / J);
  await Promise.all([...Array(J)].map((_, j) => draw(all.slice(j * n, (j + 1) * n))));
  console.log(`skit: ${slides.length} lines, ${t0.toFixed(1)}s, ${N} frames`); await b.close();
})();
