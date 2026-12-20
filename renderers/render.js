// Renders the channel-intro text video frames with Playwright, then builds an ffmpeg concat list.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
const FPS = 30;
const POP = 7; // frames of pop-in animation

// [text with *highlight*, section tag]
const slides = [
  ['I work<br>*fast food.*', 'BEHIND THE COUNTER'],
  ['Most people have<br>*no idea*<br>what it\'s really<br>like back here.', 'BEHIND THE COUNTER'],
  ['I\'ve been<br>doing this for<br>*8 months.*', 'BEHIND THE COUNTER'],
  ['You see us for<br>about *30 seconds*<br>at the window.', 'YOU ONLY SEE THE WINDOW'],
  ['You don\'t see<br>the *timer*<br>on the screen.', 'YOU ONLY SEE THE WINDOW'],
  ['Or the orders<br>*stacking up*<br>behind you.', 'YOU ONLY SEE THE WINDOW'],
  ['And honestly?', 'REAL TALK'],
  ['A lot of workers<br>get treated like<br>we\'re *not people.*', 'REAL TALK'],
  ['*We are.*', 'REAL TALK'],
  ['Most of us are<br>working hard to get<br>your order *right.*', 'REAL TALK'],
  ['So that\'s what<br>*this channel* is.', 'WHAT YOU\'LL GET HERE'],
  ['What it\'s *really like*<br>behind the counter.', 'WHAT YOU\'LL GET HERE'],
  ['What workers<br>*wish you knew.*', 'WHAT YOU\'LL GET HERE'],
  ['Small stuff that<br>makes your order<br>*faster* and our<br>day *better.*', 'WHAT YOU\'LL GET HERE'],
  ['*No hate*<br>on customers.', 'WHAT YOU\'LL GET HERE'],
  ['Just the<br>*honest*<br>inside view.', 'WHAT YOU\'LL GET HERE'],
  ['Work fast food?<br>Tell me what you<br>*wish customers knew.*', 'COMMENT BELOW'],
  ['Follow for the<br>*other side*<br>of the counter.', 'FOLLOW'],
];

if (process.argv[3]) { slides.length = 0; slides.push(...JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); }

// Seconds on screen: about 2.6 spoken words a second, plus a beat to read.
const __D = process.env.DURS ? JSON.parse(fs.readFileSync(process.env.DURS, 'utf8')) : null; let __di = 0;
function holdFor(text) {
  if (__D) return __D[__di++];
  const words = text.replace(/<br>|\*/g, ' ').trim().split(/\s+/).length;
  return Math.max(1.6, words / 2.8 + 0.75);
}

const html = `<!DOCTYPE html><html><head><style>
  html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
  body{background:radial-gradient(ellipse at 50% 38%, #2a2320 0%, #121010 70%);font-family:'Inter Display','Inter',sans-serif;color:#fff}
  .stripe{position:absolute;left:0;right:0;top:0;height:22px;background:repeating-linear-gradient(90deg,#FFC83D 0 60px,#121010 60px 90px)}
  .tag{position:absolute;top:300px;left:0;right:0;text-align:center}
  .tag span{display:inline-block;font-weight:800;font-size:40px;letter-spacing:6px;color:#121010;background:#FFC83D;padding:14px 30px;border-radius:10px}
  .wrap{position:absolute;left:90px;right:150px;top:470px;height:820px;display:flex;align-items:center;justify-content:center}
  #t{white-space:nowrap;font-weight:900;font-size:100px;line-height:1.08;text-align:center;letter-spacing:-1px;text-shadow:0 6px 0 rgba(0,0,0,.45);transform-origin:50% 50%}
  #t b{color:#FFC83D;font-weight:900}
  .bar{position:absolute;left:90px;right:150px;top:1340px;height:10px;background:rgba(255,255,255,.12);border-radius:5px}
  .bar i{display:block;height:100%;background:#FFC83D;border-radius:5px}
</style></head><body>
  <div class="stripe"></div>
  <div class="tag"><span id="tag"></span></div>
  <div class="wrap"><div id="t"></div></div>
  <div class="bar"><i id="bar"></i></div>
</body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const list = [];
  let total = 0;
  for (let s = 0; s < slides.length; s++) {
    const [text, tag] = slides[s];
    const markup = text.replace(/\*([^*]+)\*/g, '<b>$1</b>');
    await page.evaluate(([m, tg, pct]) => {
      document.getElementById('t').innerHTML = m;
      document.getElementById('tag').textContent = tg;
      document.getElementById('bar').style.width = pct + '%';
    }, [markup, tag, ((s + 1) / slides.length) * 100]);
    // Shrink long lines until they fit the safe area.
    await page.evaluate(() => {
      const t = document.getElementById('t'); let size = 100; t.style.fontSize = size + 'px';
      while ((t.scrollWidth > 840 || t.scrollHeight > 800) && size > 50) { size -= 4; t.style.fontSize = size + 'px'; }
    });
    const hold = holdFor(text);
    for (let f = 0; f < POP; f++) {
      const p = (f + 1) / POP, ease = 1 - Math.pow(1 - p, 3);
      const scale = 0.82 + 0.18 * ease + 0.04 * Math.sin(p * Math.PI);
      await page.evaluate(([sc, op]) => {
        const t = document.getElementById('t'); t.style.transform = `scale(${sc})`; t.style.opacity = op;
      }, [scale, Math.min(1, ease * 1.4)]);
      const file = path.join(OUT, `s${String(s).padStart(2, '0')}_${f}.png`);
      await page.screenshot({ path: file });
      const d = f === POP - 1 ? hold - (POP - 1) / FPS : 1 / FPS;
      list.push(`file '${file}'\nduration ${d.toFixed(4)}`);
      total += d;
    }
  }
  list.push(`file '${path.join(OUT, `s${String(slides.length - 1).padStart(2, '0')}_${POP - 1}.png`)}'`);
  fs.writeFileSync(path.join(OUT, 'list.txt'), list.join('\n') + '\n');
  console.log(`slides ${slides.length}, total ${total.toFixed(1)}s`);
  await browser.close();
})();
