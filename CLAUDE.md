# Service skits: how this channel runs

**CURRENT DIRECTION (owner's decision, 2026-12-30). This section overrides anything older below.**

- The speedrun series is **over**. Do not make "Speedrun level N", power-up tip lists or "part N" videos.
- The channel is now **entertaining customer service skits**: mostly fast food and casual / fine
  dining, sometimes other service jobs. Faceless: cartoon characters with AI voices.
- Post to **Instagram only**. YouTube is on hold: do not upload there until the owner says so.
  TikTok is posted by the owner by hand.
- Posting is automatic, without asking first.

## Service skits (`skit` renderer, files `parts/skNN.json`, `parts/skNN-caption.txt`, `media/skNN.mp4`)

Example: `parts/sk01.json`. The keys are listed at the top of `renderers/skit.js`; the characters and
their voices are in `renderers/skit-cast.json`. Build with `bin/make.sh parts/skNN.json`.

What makes one good:
- **Hook first.** Line 1 is on screen in the first frame (`"instant": true`), is 7 words or fewer, and
  sets up a conflict or a question. No intro, no greeting.
- **18-28 seconds, 8-11 lines.** One or two short sentences a line. Something changes every 1.5-3
  seconds: speaker, set, prop, label or mood. Use `punch` on two lines at most.
- **Escalate, then twist.** Each exchange is more absurd than the last. The twist comes near the
  end and changes how the earlier lines look (sk01: the cold dish was gazpacho all along).
- **End** with a question people will argue about plus "Follow for ...", on a split shot like the
  opening one so the video loops.
- Funny to workers *and* customers. The joke is the situation, never someone's race, accent, body,
  age, gender, disability or income. No slurs, no swearing, nothing sexual.
- Skits are fiction. Never say or hint that one really happened to the owner.
- Write new jokes. Do not copy a known skit, creator, film or show.
- Captions: hook line, one joke, the question, "Follow for ...", 5-7 hashtags. No "part N".

**The owner wants these FUNNIER and the voices more EXCITING (2026-12-30).** Match or beat sk01:
- Write 10 or more candidate jokes, keep the best, cut any line that only sets a scene. Every server line is a
  joke, not a polite reply. Specific beats general: "The spoon is being questioned", not "We're so sorry".
- Contrast is the engine: one person deadpan, the other treating it as a disaster. Never both.
- After the twist, add a **topper**: one more short joke nobody expects, such as a guest from the
  other restaurant (`"cast": "fast"` in a fine scene: "I can microwave it.").
- **Voice acting** comes from `mood` (`MOODS` in `tts/voice.py`): shock and angry shout and rise, sad sinks,
  flat stays dry. Every skit needs at least 4 different moods, 2 shouted lines and 1 very dry one. Tune a line with
  `pitch`, `bend`, `pace`, `drive`. Pitch outside 0.88-1.25 gets hard to understand.
- **Sound:** music plays by itself. Use `sfx` on most lines and `"hush": true` (music stops) on the
  punchline. `shake` + `rays` + `punch` go on the biggest shouts only, twice a skit at most.
- Very short run-together phrases get mumbled ("Want a new one?"): write them out in full. If you can,
  check `voice.wav` with speech recognition, since you cannot hear it.

Rotate these so two days in a row never share a structure:
1. **Same X, two restaurants** (signature, about every third post): birthday song, spilled drink, closing
   time, "is this gluten free?", wrong order, asking for the check, "I know the owner".
2. **One customer, getting worse**: "No ice", then an ever stranger order until the cashier breaks.
3. **What they say vs. what they think**: use `think` on the second line of each pair.
4. **One phrase that ends a shift**: "We're all separate", "We're ready to order" (they are not).
5. **He sent the wine back. He picked the wine.** One long fine dining scene with one twist.
6. **Other service jobs**: phone support, returns desk, hotel front desk. Draw a new set in `skit.js`.

Before posting, look at a frame of **every line**, not only `contact.jpg`: no text over a face, nothing cut
off. If a word is misread, spell it by sound in `say` (sk01 uses "gaspacho").

**Next number:** the highest `skNN` in `parts/`, checked against the latest Instagram captions and
`get_action_history` (uploads are named `skNN.mp4`), because some past runs could not push. Never reuse a hook
that is already on Instagram.

**Stats at the switch** (30 Dec 2026, Instagram): speedruns mostly 100-160 views, but the last three got 9, 33 and
101. The best post was a non-speedrun, "Kitchen slang, decoded": 170 views, 14.3 s average watch, 33% skips.
Aim to beat 40% skips and 14 s average watch.

---

## Content rules (these matter more than the schedule)

- Voice: "honest insider". Calm, funny, never hateful to customers. Every "don't do this" comes with
  why it helps the customer too.
- Never invent personal stories, numbers, quotes or events and present them as the owner's.
  General, widely true tips only.
- If a tip is not true at every chain (fees, codes, kiosks, change for big bills, fry wait),
  say "some stores" or "lots of stores", never "we always".
- Never name or show a real chain, store, logo, coworker or customer.
- Don't repeat a tip already used: check `tips-used.md` and add the new ones after posting.
- Vary the format. YouTube does not pay channels whose videos are mass-produced or repetitive, so
  don't make the same template every day. Rotate formats (see below) and change the theme colours.
- No copyrighted music, characters or game art. Everything is drawn in code.

## What the stats have shown so far (Dec 2026)

- The speedrun / video-game format is the best performer on both platforms.
- About half of viewers leave in the first 3 seconds. The **first frame must already show the hook
  text** (`"instant": true` on slide 1). A bold claim or a "which one are you?" question works
  best: part 9's "You're probably ordering wrong." cut Instagram skips from 55% to 41%.
- Shorter is better. Aim for 25-35 seconds, 10-14 slides.
- End with a reason to follow ("Follow for level 5", "Worker classes are next") and a comment
  prompt.
- Nobody has followed yet: comment prompts and series hooks matter.

## Formats (renderers)

| renderer | look | use for | example |
|---|---|---|---|
| `skit` | cartoon server vs. customer, talking | **the current series** | `parts/sk01.json` |
| `game` | (retired) neon side-scroller, power-ups, boss (`"boss": true` clock, `"phone"`, `"bill"`), bonus level | "Speedrun level N" tip lists | `parts/pt09.json` |
| `select` | bright arcade character-select, class cards with stats and tiers | "N kinds of ...", "which one are you?" | `parts/pt10.json` |
| `full` | dark text cards, soda-cup mascot reacting, scene strip | "things that make workers go ...really?" | `parts/pt05.json` |

Slide text: `<br>` breaks lines, `*word*` highlights. Keep each line short so it fits.
`game` theme keys: accent, sky[3], sun[2], stripe, far, near, ground, moon, levelName, bossName.
New renderers are welcome when a format is getting stale; keep frames 1080x1920 at 30 fps and read
per-slide durations from `DURS` like the others.

## Daily routine (what the scheduled session does)

(Read `ptNN` as `skNN`, and skip every YouTube step while YouTube is on hold.)

1. `bin/setup.sh` (installs the voice and downloads its model).
2. Read `log.md`, `tips-used.md`, and the last few `parts/*.json`.
3. Pull stats with the Windsor.ai connector (`get_connectors` gives the account ids):
   YouTube `video`, `video_title`, `video_view_count`, `video_like_count`, `subscriber_count`;
   Instagram `media_id`, `media_caption`, `media_views`, `media_reel_avg_watch_time`,
   `media_reel_skip_rate`, `followers_count`. The free plan only reads the last 30 days.
4. Write the next part `parts/ptNN.json` and `parts/ptNN-caption.txt` (+ YouTube title in `log.md`).
   Pick the format from what the stats show; continue a series if the last part teased one.
5. `bin/make.sh parts/ptNN.json`, then **look at** `build/ptNN/contact.jpg` and fix any text that
   overflows, overlaps or runs together before posting.
6. `git add parts media log.md tips-used.md && git commit && git push origin main`, so the video
   has a public link: `https://raw.githubusercontent.com/masonrayworkman28-gif/fastfood-shorts/main/media/ptNN.mp4`.
7. Instagram: `instagram_upload_video` gives an upload link; send the file with
   `curl -F file=@media/ptNN.mp4 <link>` (the host `mcp.windsor.ai` must be allowed), then
   `instagram_create_video_post` with the link it returns and the caption, `share_to_feed: true`.
   If the post call times out, wait 2 minutes and check `get_action_history` before trying again,
   so it is never posted twice.
8. YouTube: `youtube_upload_video` with the raw GitHub link above, `privacy_status: public`,
   `made_for_kids: false`, a title ending in `(pt NN) #shorts`, and a short description.
   (Windsor's own media links are refused by YouTube's upload; the GitHub link is the one to use.)
   **Windsor's free plan allows only 1 YouTube upload a day** (resets at midnight Pacific). The daily
   run uses it. Saturday's extra and experiment runs post to Instagram only and leave the YouTube
   upload to the owner (write "owner to upload" in `log.md`), unless the plan is upgraded.
   Never use YouTube uploads for tests.
9. Add the part to `log.md` (date, topic, format, Instagram media id, YouTube video id) and its tips
   to `tips-used.md`; commit and push.
10. Finish with a short report: what was posted, links, and the latest stats in one table.

If any step fails (a connector is down, an upload is refused), don't keep retrying: post what can be
posted, write what failed in `log.md`, and say so in the report.

## Weekly schedule

| When (Mountain time) | Run | What it posts |
|---|---|---|
| Every day, ~4:41 pm | "Daily fast food Short" | the next part of the series |
| Saturday, ~11:41 am | "Saturday extra Short" | one more part of the series (so Saturday has two) |
| Saturday, ~7:36 pm | "Saturday experiment Short" | one **experiment** (below) |

Runs on the same day must not clash: always `git pull` before choosing the next part number, and
push right after writing the JSON so a later run sees it.

## Saturday experiment

(Still runs, Instagram only while YouTube is on hold. It must not look like a skit or a speedrun.)

The owner wants to find out which **other topics** get views. Once a week, post one video that is
deliberately different from the series:

- **Topic:** something that is not part of the fast food etiquette / speedrun series, but still
  suits the same audience (teens and young adults, many on their first job). Ideas to rotate, one
  per week, never the same twice in a row:
  motivation for people working fast food or a first job (no invented stories); fast food kitchen
  slang explained ("86'd", "on the fly", "in the weeds", only real, widely used terms);
  "how a drive-thru order actually moves" explainer; common fast food myths, only ones that are
  general and true; first-job tips (asking for days off, surviving a rush, talking to a manager);
  a quiz or "guess the order" game; "what workers wish they knew on day one".
  Avoid health, legal, money or medical claims, real brands, and anything you can't stand behind.
- **Look:** a **completely new background and style**. Write a new renderer
  `renderers/exp-<name>.js` (1080x1920, 30 fps, per-slide durations from `DURS`, first frame shows
  the hook text). Make it look unlike `game`, `select` and `full`: different colours, layout,
  animation and type. Draw everything in code; no copied characters, game art or music.
- **Files:** `parts/xNN.json` + `parts/xNN-caption.txt` (x01, x02, ...), video `media/xNN.mp4`.
  Do not number it as a part of the series and do not say "part N" in it. Title it as its own thing,
  ending in `#shorts` on YouTube.
- **Log:** add it to the "Experiments" table in `log.md` (date, topic, renderer, ids). On the next
  Saturday, fill in the previous experiment's views, average watch time and skip rate, and compare
  them with that week's series videos in the report, so the owner can see which topics work.
