/* ===== Two things you can change =====
   DANYAL: your WhatsApp number with country code and no plus, e.g. '92300...'. Empty = she picks you from her contacts.
   REPLY:  the words waiting in her message box. */
const DANYAL = '', REPLY = 'About those three messages: ';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $('#stage'), calm = FX.calm, cap = $('#cap'), foot = $('#foot'), note = $('#note'), dark = $('#dark'), hint = $('#hint'), clock = $('#clock');
const wait = s => new Promise(r => s > 0 ? gsap.delayedCall(s, r) : r());                       // the film's own clock: it stops when she pauses or leaves
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const store = { get: () => { try { return +localStorage.getItem('film') || 0; } catch (e) { return 0; } }, set: v => { try { localStorage.setItem('film', v); } catch (e) {} } };
gsap.defaults({ overwrite: 'auto' });

/* ---------- pictures ---------- */
const NAMES = ['door', 'pack', 'bus', 'dayA', 'dayB', 'nightA', 'nightB', 'mother', 'corridor', 'rain', 'job', 'drawing', 'chai', 'prayer', 'city', 'curtain', 'home'];
const LOOPS = ['dayA', 'dayB', 'prayer'], P = {};
for (const n of NAMES) {
  const half = /[AB]$/.exec(n), el = document.createElement('div'), box = half ? el : document.createElement('div');
  el.className = half ? 'pic' : 'shot'; if (!half) { box.className = 'cover'; el.append(box); }
  const img = new Image(), v = document.createElement('video'); img.alt = ''; v.muted = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'none'; v.loop = LOOPS.includes(n); v.disablePictureInPicture = true;
  v.addEventListener('playing', () => v.classList.add('live')); box.append(img, v); (half ? $(`.half[data-n=${half[0]}]`) : $('#film')).append(el); P[n] = { n, el, box, img, v };
}
const gloom = document.createElement('div'); gloom.className = 'gloom'; P.prayer.box.append(gloom);
const recap = document.createElement('div'); recap.className = 'shot'; recap.innerHTML = '<div class="cover"></div>'; $('#film').append(recap);
const RECAP = ['door', 'office', 'night', 'rain', 'chai', 'hands'];

function load(n) {
  const p = P[n]; if (!p || p.on) return; p.on = true; const id = p.id = {}, v = p.v; if (!p.img.src) pic(p.img, `assets/${n}.webp`);
  film(`assets/${n}.mp4`).then(src => { if (p.id !== id) return; v.preload = 'auto'; v.src = src; v.load(); if (!p.go) return; v.currentTime = p.go.from; v.playbackRate = p.go.rate; paused ? playing.push(v) : v.play().catch(() => {}); });   // if its scene has already begun, it starts at once
}
function free(n) { const p = P[n]; if (!p.on) return; p.on = false; p.id = p.go = null; p.v.pause(); p.v.classList.remove('live'); p.v.removeAttribute('src'); p.v.load(); }   // phones can hold only a few films at once
const ahead = n => NAMES.slice(NAMES.indexOf(n) + 1, NAMES.indexOf(n) + 4).forEach(load);
const canPlay = (n, max = 5) => { load(n); const v = P[n].v; return v.readyState > 2 ? wait(0) : Promise.race([new Promise(r => v.addEventListener('canplay', r, { once: true })), wait(max)]); };
function roll(n, rate = 1, from = 0) { const v = P[n].v; P[n].go = { rate, from }; if (!v.src) return; if (from || v.currentTime > .05) v.currentTime = from; v.playbackRate = rate; v.play().catch(() => {}); }

/* the two big moments: if a weak phone falls behind the song, the picture catches up */
async function onSong(n, songT, clipT) {
  const v = P[n].v; for (let i = 0; i < 26; i++) { await wait(.3); const p = Sound.pos(); if (p === null || !P[n].on) return; const want = clipT + p - songT; if (want > .3 && want < v.duration - .5 && want - v.currentTime > .3) v.currentTime = want + .1; if (v.paused && !v.ended) v.play().catch(() => {}); }
}
const whole = async (n, max = 9) => { load(n); const v = P[n].v; for (let i = 0; i < max * 4; i++) { if (v.buffered.length && v.buffered.end(v.buffered.length - 1) > v.duration - .3) return; await wait(.25); } };

let top_ = null, z = 1;
/* hard cut by default; 'slit' opens like a door, 'fade' melts. push = how far the camera moves in */
async function cut(n, { how, dur = 1.4, rate = 1, push = 1.07, len = 14, from = 0, origin = '50% 45%', delay = 0 } = {}) {
  await canPlay(n); const p = P[n], old = top_; p.el.style.zIndex = ++z; p.el.classList.add('on'); p.el.style.clipPath = ''; gsap.set(p.el, { opacity: 1 }); top_ = n;
  gsap.set(p.box, { transformOrigin: origin }); if (!calm) gsap.fromTo(p.box, { scale: 1 }, { scale: push, duration: len, ease: 'sine.inOut' });
  const amb = $('#ambient'); amb.style.backgroundImage = `url(${CDN}assets/${n}.webp)`; amb.style.opacity = 1;
  if (delay) gsap.delayedCall(delay, () => roll(n, rate, from)); else roll(n, rate, from); ahead(n);
  const done = () => { if (old && old !== n) { P[old].el.classList.remove('on'); free(old); } recap.classList.remove('on'); };
  if (how === 'slit') { slit(p.el, dur, true); gsap.delayedCall(dur, done); } else if (how === 'fade') { gsap.fromTo(p.el, { opacity: 0 }, { opacity: 1, duration: dur }); gsap.delayedCall(dur, done); } else requestAnimationFrame(done);
}
function slit(el, dur, open) { const o = { k: open ? 50 : 0 }; const put = () => { el.style.clipPath = o.k > .01 ? `inset(0 ${o.k}% 0 ${o.k}%)` : ''; }; put(); gsap.to(o, { k: open ? 0 : 50, duration: dur, ease: 'power3.inOut', onUpdate: put }); }
function clearFilm() { if (top_) { P[top_].el.classList.remove('on'); free(top_); top_ = null; } recap.classList.remove('on'); }

const show = (s, on, d = .6) => gsap.to(s, { autoAlpha: on ? 1 : 0, duration: d, ease: 'power1.inOut' });
const dim = (v, d = .7) => { gsap.to(dark, { opacity: v, duration: d, ease: 'power1.inOut' }); return wait(d); };

/* ---------- words ---------- */
let saying = false;
async function say(text, at = 'base') {
  if (saying) { saying = false; gsap.to(cap, { autoAlpha: 0, duration: .25 }); await wait(.28); }
  saying = true; cap.className = at; cap.innerHTML = ''; gsap.killTweensOf(cap);
  text.split('\n').forEach((l, i) => { if (i) cap.append(document.createElement('br')); l.split(' ').forEach(w => { const s = document.createElement('span'); s.textContent = w + ' '; cap.append(s); }); });
  gsap.set(cap, { autoAlpha: 1, y: 0 }); foot.className = at === 'top' ? 'top' : ''; gsap.to(foot, { opacity: at === 'base' || at === 'top' ? 1 : 0, duration: .5 });
  gsap.fromTo(cap.children, { opacity: 0, y: calm ? 0 : 16 }, { opacity: 1, y: 0, duration: .8, stagger: .07, ease: 'power3.out' });
}
function unsay(d = .5) { saying = false; gsap.to(cap, { autoAlpha: 0, y: -8, duration: d }); gsap.to(foot, { opacity: 0, duration: d }); return wait(d); }
async function read(text, at, extra = 0) { say(text, at); await wait(1.500 + text.split(' ').length * .32 + extra); }
function memo(label, text, { who = '', time = '', hold = 4 } = {}) {                              // a message bubble over the picture
  note.className = who; $('p', note).innerHTML = (label ? `<b>${label}</b> ` : '') + text; $('time', note).textContent = time; Sound.sfx('pop', { duck: .75, len: .25 });
  gsap.fromTo(note, { autoAlpha: 0, scale: .82, y: 14, transformOrigin: who === 'her' ? '0 100%' : '100% 100%' }, { autoAlpha: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(1.500)' });
  if (hold) gsap.to(note, { autoAlpha: 0, y: -14, duration: .5, delay: hold, overwrite: false });
}
const tip = t => { if (t) hint.textContent = t; gsap.to(hint, { autoAlpha: t ? 1 : 0, duration: .5 }); };

/* ---------- the song leads ---------- */
async function at(T) { for (;;) { const p = Sound.pos(); if (p === null) return; const d = T - p; if (d < .015) return; await wait(Math.min(d, 1)); } }
function song(T, o = {}) { const p = Sound.pos(); if (p === null || Math.abs(p - T) > 1.6) Sound.play(T, o); else Sound.level(o.level || 1, .8); }
const piano = (level = 1.8, fade = 1.2) => Sound.play(.57, { level, fade, loop: [.57, 9.57] });

/* ---------- the chat ---------- */
const log = $('#roll'), NO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M5.700 5.700l12.600 12.600"/></svg>';
function bubble(html, { me, time = '', cls = '', tag = 'div' } = {}) { const b = document.createElement(tag); b.className = `b ${me ? 'me' : ''} ${cls}`; b.innerHTML = html + (time ? `<time>${time}</time>` : ''); return b; }
function add(b, d = .4) { const h = log.offsetHeight; log.append(b); const dy = log.offsetHeight - h; gsap.fromTo(log, { y: dy }, { y: 0, duration: d, ease: 'power3.out' }); gsap.fromTo(b, { opacity: 0 }, { opacity: 1, duration: d }); return b; }
const DEL = NO + 'This message was deleted';
const update = () => bubble(`<ul><li>Photos: Most pages shared the same few stock photos. Now each page has its own.</li><li>Areas: The site covered one city only. It now covers more.</li><li>Unfinished text: Blanks like <span style="white-space:nowrap">&quot;[WARRANTY PERIOD]&quot;</span> were showing on the pages. All of them are now filled.</li><li>Reviews: The section was empty, so it is hidden until real reviews come in.</li><li>Design: The pages were plain. They now have a slow zoom on the main pho&hellip; <button id="more" tabindex="-1">Read more</button></li></ul>`, { me: 1, time: '1:14 am' });
function openChat(name, letter, colour, time) { log.innerHTML = ''; gsap.set(log, { y: 0 }); $('#cname').textContent = name; const a = $('#avatar'); a.textContent = letter; a.style.background = colour; $('#ctime').textContent = time; $('#chat').className = ''; }
const HER = ['Maryam', 'M', '#a3485a'];
async function type(text) {
  const box = $('#box'), t = $('#typed'); box.classList.add('typing'); t.textContent = '';
  for (const c of text) { t.textContent += c; Sound.sfx('key', { rate: .9 + Math.random() * .25 }); await wait(c === ' ' ? .16 : .07 + Math.random() * .07); }
  await wait(.45); box.classList.remove('typing'); t.textContent = '';
}
async function dots(s) { const d = add(bubble('&bull; &bull; &bull;', { cls: 'dots' }), .25); if (!calm) gsap.to(d, { opacity: .45, duration: .4, repeat: -1, yoyo: true, delay: .3 }); await wait(s); gsap.killTweensOf(d); d.remove(); gsap.set(log, { y: 0 }); }
function ticker(el, a, b, dur, ease = 'power2.inOut') {                                            // minutes run by
  const o = { m: a }; let last = -1; const put = () => { const m = Math.round(o.m); if (m === last) return; last = m; el.textContent = `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, '0')} am`; };
  put(); gsap.to(o, { m: b, duration: dur, ease, onUpdate: put });
}
const tapped = el => new Promise(r => { const go = e => { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); el.removeEventListener('click', go); el.removeEventListener('keydown', go); r(e); }; el.addEventListener('click', go); el.addEventListener('keydown', go); });

/* ---------- the two windows ---------- */
async function windows(a, b, { fall = true } = {}) {
  await Promise.all([canPlay(a), canPlay(b)]); $$('#split .pic').forEach(e => e.classList.remove('on')); [a, b].forEach(n => { P[n].el.classList.add('on'); roll(n); });
  gsap.set('#split', { autoAlpha: 1 }); const d = calm || !fall ? .01 : .75;
  gsap.fromTo('.half.top', { yPercent: -101 }, { yPercent: 0, duration: d, ease: 'expo.out' }); gsap.fromTo('.half.bot', { yPercent: 101 }, { yPercent: 0, duration: d, ease: 'expo.out' });
  gsap.fromTo('#line', { scaleX: 0 }, { scaleX: 1, duration: d * 1.3, ease: 'power3.inOut' }); gsap.fromTo('.place', { autoAlpha: 0 }, { autoAlpha: 1, duration: .6, delay: d * .7 });
}
function closeWindows(d = .8) { show('#split', 0, d); gsap.delayedCall(d, () => ['dayA', 'dayB', 'nightA', 'nightB'].forEach(n => { if (P[n].el.classList.contains('on')) { P[n].el.classList.remove('on'); free(n); } })); }
const who = $('#who span');
function pill(t) { gsap.timeline().to(who, { rotationX: 90, duration: .18, ease: 'power2.in' }).add(() => { who.textContent = t; }).to(who, { rotationX: 0, duration: .35, ease: 'back.out(2)' }); Sound.sfx('tick'); }
function fly(t, mine) {                                                                          // a message crosses from one city to the other
  const e = document.createElement('b'); e.className = mine ? 'm' : 'h'; e.textContent = t; $('#fly').append(e); const H = FX.H, x = (Math.random() - .5) * FX.W * .22 + (mine ? -1 : 1) * FX.W * .1;
  gsap.timeline({ onComplete: () => e.remove() }).fromTo(e, { xPercent: -50, yPercent: -50, x, y: (mine ? -.2 : .2) * H, scale: .4, opacity: 0 }, { y: (mine ? -.13 : .13) * H, scale: 1, opacity: 1, duration: .35, ease: 'back.out(1.600)' }).to(e, { y: (mine ? .16 : -.16) * H, duration: .95, ease: 'power2.inOut' }).to(e, { opacity: 0, scale: .7, duration: .3 }, '-=.15');
  Sound.sfx(mine ? 'send' : 'pop', { vol: .7, pan: 0 });
}

/* ========================= THE FILM ========================= */
const FILM = [
  /* 1 - true: the door */
  ['door', async () => {
    Sound.amb('street', .5, 1); await canPlay('door', 9); Sound.sfx('doors', { vol: .7 }); Sound.play(.5, { level: 2.500, fade: .4 });
    cut('door', { how: 'slit', dur: 1.700, delay: 1.200, rate: .7, push: 1.09, len: 13, origin: '45% 42%' }); FX.ambient('jacaranda');
    await at(1.300); say('My last day at DOT Media, Islamabad.'); await at(3.700); say('Someone was walking in.'); await at(6.300); say('I looked back.'); await at(8.450); Sound.sfx('door', { vol: .7 });
    await at(9.200); say('I didn’t know why.'); await at(12.1); unsay(.4); await at(12.500);
  }],
  /* 2 - true: home to Peshawar */
  ['pack', async () => {
    FX.ambient(null); FX.wipe(); gsap.set(dark, { opacity: 0 }); song(12.57, { level: 1.700 }); Sound.amb(null, 0, 1); cut('pack', { rate: .85, len: 8 }); await at(13.500); say('So I packed my bag.'); await at(17.500); Sound.sfx('seal', { vol: .6 }); await at(18.200); unsay(.3); await at(18.57);
    Sound.amb('bus', .5, .5); cut('bus', { rate: .85, len: 8, origin: '60% 40%' }); await at(19.300); say('And went home to Peshawar.'); await at(23.100); unsay(.4); Sound.amb(null, 0, 1.300); await dim(1, .9); clearFilm();
  }],
  /* 3 - true: the introduction, and months of work */
  ['dayA', async () => {
    load('door'); load('dayA'); load('dayB'); song(24.300, { level: 1.300 }); openChat('DOT Media', 'D', '#7a0d16', '10:02'); gsap.set('#chat', { autoAlpha: 1 }); dim(0, .5);
    await wait(.3); dots(1.200); await at(26.07); Sound.sfx('buzz', { duck: .6, len: .4 }); buzz(60); add(bubble('Danyal, this is Maryam. She will coordinate with you while you work remotely.', { time: '10:02 am' }));
    await at(29.07); Sound.sfx('pop'); add(bubble('<b>Maryam</b>DOT Media, Islamabad', { cls: 'card', time: '10:02 am' })); await at(30.500);
    P.door.el.classList.add('memory'); show('#chat', 0, .5); cut('door', { how: 'fade', dur: .5, rate: .6, push: 1.500, len: 6.500, origin: '22% 46%' }); Sound.sfx('whoosh');
    await at(31.100); say('I had already seen you once.'); await at(33.700); say('I just didn’t know it was you.'); await at(36.42);
    unsay(.2); Sound.level(1.200, .1); who.textContent = '+92 ··· ··· ····'; Sound.sfx('whoosh', { vol: 1.500 }); await windows('dayA', 'dayB'); gsap.delayedCall(.8, () => { clearFilm(); P.door.el.classList.remove('memory'); });
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], [pt, pb] = $$('.place'); let d = 0, on = true;
    const TALK = [['Is it ready?', 0], ['Almost done.', 1], ['Please check.', 1], ['Looks good.', 0], ['One small change?', 0], ['Of course.', 1], ['Take your time.', 0], ['Done.', 1], ['Thank you, Danyal.', 0], ['Thank you, Maryam.', 1], ['Rest now.', 0], ['You too.', 1]];
    (async () => { for (let i = 0; on; i++) { await at(37.32 + i * 1.500); if (!on) break; const m = TALK[i % TALK.length]; fly(m[0], m[1]); } })();
    (async () => { while (on) { pt.textContent = 'Peshawar · ' + days[d % 7]; pb.textContent = 'Islamabad · ' + days[d % 7]; d++; await wait(.75); } })();
    await at(38.07); say('We only talked about work.'); await at(42.57); pill('Maryam (work)'); say('We never even met.'); await at(48.57);
    say('But the way you spoke.'); await at(51.57); say('How humble you are.'); await at(54.57); pill('Maryam'); say('How kind.'); await at(57.200); say('I was only supposed to like the job.'); on = false; await at(60.500);
    pt.textContent = 'Peshawar'; pb.textContent = 'Islamabad'; Sound.stop(1.300, true); unsay(.6); dim(1, 1); await wait(1.100); closeWindows(.01); await wait(.9);
  }],
  /* 4 - true: the night */
  ['nightA', async () => {
    load('nightA'); load('nightB'); gsap.set(dark, { opacity: 1 }); Sound.amb('night', 1.300, 2);
    clock.innerHTML = '<small>24 December 2026</small><span>1:14 am</span>'; gsap.fromTo(clock, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }); await wait(3); show(clock, 0, .5); await wait(.6);
    openChat(...HER, '1:14 am'); gsap.set('#chat', { autoAlpha: 1 }); await dim(0, .6); await wait(.4); const up = update(); Sound.sfx('send'); add(up, 1.100); await wait(3.200);
    const emo = document.createElement('span'); emo.className = 'emo'; emo.textContent = '😮'; up.append(emo); up.style.marginBottom = '1em'; Sound.sfx('pop'); gsap.from(emo, { scale: 0, duration: .5, ease: 'back.out(2.500)' }); await wait(1.500);
    ticker($('#ctime'), 74, 167, 2.200); Sound.sfx('tick'); gsap.to(dark, { opacity: .55, duration: 1.100, repeat: 1, yoyo: true }); await wait(2.700);
    for (const [t, s, w] of [['2:47 am', 1.500, 1.100], ['2:47 am', 1.100, .8], ['2:48 am', 1.300, 1.300]]) {
      await dots(s); if (t === '2:48 am') $('#ctime').textContent = t; Sound.sfx('buzz'); buzz(120);
      const b = add(bubble(`<span class="smudge">${['Mmmm mm mmmmm mmm', 'Mmm mmmmm mm mmm', 'Mmmm mmmm mmmmmm'][log.children.length % 3]}</span>`, { time: t }), .25); await wait(.75);
      Sound.sfx('tick'); b.className = 'b del'; b.innerHTML = `${DEL}<time>${t}</time>`; gsap.fromTo(b, { opacity: .2 }, { opacity: 1, duration: .5 }); await wait(w); Sound.sfx('heart', { vol: .7 });
    }
    await wait(1); await type('Khair hon itne'); Sound.sfx('send'); add(bubble('Khair hon itne', { me: 1, time: '2:48 am' })); await wait(.7); await type('Raat'); Sound.sfx('send'); add(bubble('Raat', { me: 1, time: '2:48 am' })); await wait(1.300);
    dim(.86, .9); await wait(.5); await read('At 2:47 you told me something.', 'mid'); await read('Three times.', 'mid', .2); Sound.sfx('heart'); await read('Then you took it back.', 'mid', .4); unsay(); await dim(0, .8);
    await dots(1.700); Sound.sfx('buzz'); buzz(60); add(bubble('It’s amazing, it’s good 👍👍')); await wait(2.600); await dim(1, .8); gsap.set('#chat', { autoAlpha: 0 });
  }],
  /* 5 - true: until morning */
  ['nightB', async () => {
    song(128.700, { level: 1.600, fade: .8 }); Sound.amb('night', .3, 1); $$('.place').forEach((e, i) => { e.textContent = ['Peshawar', 'Islamabad'][i]; }); who.textContent = '2:48 am'; await windows('nightA', 'nightB', { fall: false }); dim(0, .8);
    ticker(who, 168, 480, 7.600, 'sine.inOut'); await at(130.300); say('We talked until 8 in the morning.'); await at(135.300); say('Neither of us said goodnight.'); await at(137.500); Sound.amb('street', .4, 2); await at(140.600); unsay(); Sound.stop(1.800, true); Sound.amb(null, 0, 1.500); await dim(1, 1.200); closeWindows(.01);
  }],
  /* 6 - Read more */
  ['more', async () => {
    load('mother'); gsap.set(dark, { opacity: 1 }); piano(2, 1.500); await read('I still don’t know what those three messages said.', 'mid', .4); await unsay();
    openChat(...HER, '8:00 am'); $('#chat').classList.add('quiet'); const up = update(); log.append(up); gsap.set('#chat', { autoAlpha: 1 }); dim(.8, 1.200);
    await read('Other men send poems.', 'up', .3); await read('I sent you a website update.', 'up', .5); await unsay(.3); dim(0, .8); say('But you never saw the rest of it.', 'up'); await wait(1.800);
    const more = $('#more'); more.className = 'on'; more.tabIndex = 0; tip('Tap Read more'); await tapped(more); tip(); more.className = '';
    const r = more.getBoundingClientRect(), s = stage.getBoundingClientRect(), x = r.x + r.width / 2 - s.x, y = r.y + r.height / 2 - s.y, o = { k: 0 }, bloom = $('#bloom'), R = Math.hypot(FX.W, FX.H);
    Sound.sfx('glow', { duck: .5, len: .8 }); buzz(30); FX.glitter(x, y, 24, 5); bloom.style.clipPath = `circle(0 at ${x}px ${y}px)`; gsap.set(bloom, { autoAlpha: 1 }); unsay(.3);
    gsap.to(o, { k: R, duration: calm ? .01 : 1.100, ease: 'power3.inOut', onUpdate() { bloom.style.clipPath = `circle(${o.k}px at ${x}px ${y}px)`; } }); await wait(1.200); gsap.set('#chat', { autoAlpha: 0 });
    await read('Nobody knows the rest yet.', 'mid'); await read('This is how I see it.', 'mid', .9); Sound.stop(1.200); await unsay(.6);
  }],
  /* 7 - the dream: two cities */
  ['mother', async () => {
    await canPlay('mother'); song(90.400, { level: 1, fade: .3 }); Sound.amb('street', .3); cut('mother', { len: 11, push: 1.1, origin: '55% 42%' }); gsap.set(dark, { opacity: 0 }); show('#bloom', 0, .9); await at(91.200); memo('Areas:', 'Covered one city. Now covers two.', { hold: 5 });
    await at(93.57); say('I came back to Islamabad.'); await at(96.57); say('Ammi asked why I was smiling.'); await at(99.500);
  }],
  /* 8 - the dream: the hard part */
  ['corridor', async () => {
    unsay(.2); song(99.57, { level: 1 }); Sound.amb(null); cut('corridor', { rate: .8, push: 1 }); gsap.set(dark, { opacity: 0 }); Sound.sfx('door'); await at(100.200); memo('Errors found:', 'Many.', { hold: 4.500 }); await at(101.07); say('“We’ll call you back.”'); await at(103.200); say('“Not this time.”');
    await at(105.300); Sound.stop(1.200, true); unsay(); await dim(1, .8); Sound.amb('rain', .7, 1); await canPlay('rain'); await wait(.4);
    Sound.play(11.600, { level: 1.700, fade: .3 }); cut('rain', { len: 13, push: 1.13, origin: '40% 50%' }); dim(0, .8); await at(13); memo('', 'It went well.', { who: 'me', time: '11:52 pm', hold: 2.100 }); await at(15.900); buzz(60); Sound.sfx('buzz', { vol: .6 }); memo('', 'You’re lying. Did you eat?', { who: 'her', time: '11:52 pm', hold: 4.200 });
    await at(18.300); say('Anyone can love a man who has arrived.'); await at(21.400); say('You loved me on the way.'); await at(24.350); unsay(.4); Sound.stop(.9, true); Sound.amb(null, 0, 1); await dim(1, .7);
    await canPlay('job'); Sound.play(117.100, { level: 1, fade: .1 }); await at(117.500); cut('job', { rate: .85, len: 7 }); gsap.set(dark, { opacity: 0 }); Sound.sfx('splash', { delay: .35 }); await at(118.300); memo('Errors found:', 'All fixed.', { hold: 4.600 });
    await at(120); say('The first person I told was you.'); await at(123.500); Sound.stop(1, true); unsay(.4); await dim(1, .7);
  }],
  /* 9 - the dream: her family */
  ['drawing', async () => {
    await canPlay('drawing'); Sound.play(75.500, { level: 1.400, fade: .2 }); cut('drawing', { rate: .72, push: 1 }); dim(0, .5); await at(76.300); memo('Photos:', 'No more stock photos.', { hold: 3.500 }); Sound.sfx('cup', { vol: .8 }); await at(77.700); say('I practised one sentence for a month.'); await at(80.57); Sound.sfx('cup', { vol: .9 }); say('Then I forgot it.');
    await at(82.500); say('“What do you have, beta?”'); await at(84.57); unsay(.15); Sound.level(1.100); cut('chai', { len: 13, push: 1.09, origin: '46% 42%' }); await at(86.07); say('Then I saw you.'); await at(88.900); say('“Not enough yet, uncle.”'); await at(91.900); say('“But she will never face anything alone.”');
    await at(96.300); unsay(); Sound.stop(1.500, true); await dim(1, 1);
  }],
  /* 10 - the dream: waiting. She keeps the last lamp alive */
  ['prayer', async () => {
    Sound.amb('night', .5, 1.500); await cut('prayer', { push: 1 }); load('city'); gsap.set(gloom, { opacity: 0, scale: 2.600 }); dim(0, 1); await wait(.7); memo('Reviews:', 'Empty, until real ones come in.', { hold: 0 }); await wait(2.200); await read('“We need time.”', 'base', .3); unsay();
    const row = $('#lamps'); row.innerHTML = '<i></i>'.repeat(7); show(row, 1, .8); await wait(1.100); gsap.to(gloom, { opacity: .92, scale: 1.500, duration: 6 });
    let i = 0; for (const l of $$('i', row).reverse()) { const r = l.getBoundingClientRect(), s = stage.getBoundingClientRect(); gsap.to(l, { '--f': 0, duration: .3 }); FX.puff(r.x + r.width / 2 - s.x, r.y - s.y); Sound.sfx('heart', { vol: .55 + i * .07 }); await wait(1 - i++ * .07); }
    gsap.to(gloom, { opacity: 1, scale: .8, duration: 1.200 }); show(row, 0, 1); gsap.to(note, { autoAlpha: 0, duration: .8 }); await wait(1.300);
    const lamp = $('#lamp'), ring = $('#ring'), put = () => { const c = P.prayer.box.getBoundingClientRect(), s = stage.getBoundingClientRect(); lamp.style.left = c.x - s.x + c.width * .396 + 'px'; lamp.style.top = c.y - s.y + c.height * .772 + 'px'; }; put(); addEventListener('resize', put);
    show(lamp, 1); lamp.classList.add('call'); tip('Hold the lamp. Keep it burning.');
    await new Promise(done => {
      let k = 0, held = false, begun = false, half = false; const LONG = 4.800;
      const press = e => { if (e.type === 'keydown' && (e.repeat || (e.key !== ' ' && e.key !== 'Enter'))) return; e.preventDefault(); held = true; lamp.classList.remove('call'); try { e.pointerId !== undefined && lamp.setPointerCapture(e.pointerId); } catch (x) {} if (!begun) { begun = true; tip(); piano(.6, .5); say('Sabr is not waiting.', 'top'); buzz(20); } };
      const lift = () => { held = false; if (k < 1) lamp.classList.add('call'); };
      lamp.addEventListener('pointerdown', press); lamp.addEventListener('keydown', press); ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup', 'blur'].forEach(n => lamp.addEventListener(n, lift)); lamp.addEventListener('contextmenu', e => e.preventDefault());
      const tick = (_, dt) => {
        if (gsap.globalTimeline.paused()) return; k = Math.min(1, Math.max(0, k + (held ? dt / 1000 / LONG : -dt / 1000 / 14))); ring.style.strokeDashoffset = 1 - k; gsap.set(gloom, { scale: .8 + k * 1.100 + Math.sin(performance.now() / 130) * .02 });
        if (begun) Sound.level(.7 + k * 1.700, .1); if (k > .5 && !half) { half = true; say('Sabr is staying.', 'top'); }
        if (k >= 1) { gsap.ticker.remove(tick); removeEventListener('resize', put); done(); }
      }; gsap.ticker.add(tick);
    });
    show(lamp, 0); buzz([30, 60, 30]); Sound.sfx('twinkle', { duck: .7 }); gsap.to(gloom, { opacity: 0, scale: 3, duration: 2.200, ease: 'power2.out' }); gsap.set('#lamps i', { '--f': 1 }); show('#lamps', 1, 1.200); FX.glitter(FX.W / 2, FX.H * .3, 20, 4); await wait(2.800); unsay(); show('#lamps', 0); Sound.stop(1.500); await dim(1, 1.200);
  }],
  /* 11 - the dream: yes */
  ['city', async () => {
    await canPlay('city'); Sound.amb('night', .5); clock.innerHTML = '<span>2:47 am</span>'; show(clock, 1, .5); await wait(1.500); Sound.sfx('buzz'); buzz(120); await wait(.7); show(clock, 0, .5);
    Sound.play(44.900, { level: .55, fade: .8 }); cut('city', { len: 13, push: 1.05, origin: '60% 45%' }); onSong('city', 48.400, 3.400); dim(0, .6); await at(45.900); memo('', 'Abbu said yes.', { who: 'her', time: '2:47 am', hold: 5.200 }); buzz(60); await at(48.42); Sound.level(1.120, .15); Sound.sfx('finale', { vol: .8, delay: .1 });
    await at(51.57); memo('First review:', '★★★★★', { hold: 5 }); [[.25, .24], [.74, .2], [.48, .3]].forEach(([x, y], i) => FX.firework(FX.W * x, FX.H * y, { delay: i * .75, k: .6, kind: ['willow', 'peony', 'heart'][i], col: ['#ffcf5c', '#ffe9b8', '#ff5470'][i], from: FX.H * .55 }));
    say('That night, the whole city stayed awake with me.'); await at(54.57); [[.7, .26], [.3, .3], [.5, .2]].forEach(([x, y], i) => FX.firework(FX.W * x, FX.H * y, { delay: i * .75, k: .6, from: FX.H * .55 })); await at(57.400); unsay(); Sound.stop(1.300, true); Sound.amb(null); await dim(1, 1);
  }],
  /* 12 - the dream: the last blank */
  ['paper', async () => {
    load('curtain'); Sound.play(24.450, { level: 1.700, fade: .5 }); gsap.set('.sheet dd', { clipPath: 'inset(-20% 100% -20% 0%)' }); gsap.set('#paper', { autoAlpha: 1 }); dim(0, .8); if (!calm) gsap.fromTo('.sheet', { y: 50, rotation: -2.500 }, { y: 0, rotation: -.6, duration: 1.400, ease: 'power3.out' }); Sound.sfx('page');
    await at(25.300); memo('Unfinished text:', 'All blanks are now filled.', { hold: 0 }); const dd = $$('.sheet dd'), ink = (e, d) => { Sound.sfx('pen', { vol: .8 }); gsap.to(e, { clipPath: 'inset(-20% -5% -20% 0%)', duration: d, ease: 'power1.inOut' }); };
    for (let i = 0; i < 4; i++) { await at(26.07 + i * 1.500); ink(dd[i], 1); } await at(32.350); if (!calm) gsap.to('.sheet', { scale: 1.07, y: -FX.H * .03, duration: 3, ease: 'power2.inOut' }); await at(33.200); ink(dd[4], 1.700); Sound.sfx('pen', { vol: .8, delay: .9 }); await at(34.900); const r = dd[4].getBoundingClientRect(), s = stage.getBoundingClientRect(); FX.glitter(r.x + r.width / 2 - s.x, r.y + r.height / 2 - s.y, 26, 3); Sound.sfx('twinkle');
    await at(36.350); Sound.stop(1.200, true); gsap.to(note, { autoAlpha: 0, duration: .5 }); await dim(1, 1); gsap.set('#paper', { autoAlpha: 0 });
  }],
  /* 13 - the dream: three messages */
  ['curtain', async () => {
    load('curtain'); load('home'); openChat(...HER, '2:48 am'); $('#chat').classList.add('quiet'); gsap.set('#chat', { autoAlpha: 1 }); const up = update(); log.append(up); Sound.amb('night', .35); piano(1.500, 1.500);
    const three = ['2:47 am', '2:47 am', '2:48 am'].map(t => { const b = bubble(DEL, { cls: 'del', tag: 'button', time: t }); log.append(b); return b; }); up.style.opacity = .35; await dim(0, 1); await wait(.6); three.forEach((b, i) => gsap.delayedCall(i * .25, () => b.classList.add('live'))); tip('Touch them, one by one');
    let n = 0; await new Promise(done => three.forEach(b => tapped(b).then(() => {
      b.classList.remove('live'); n++; const me = n; buzz(25); Sound.sfx('glow', { rate: [1, 1.122, 1.26][n - 1], duck: .6, len: .4 }); if (n === 1) tip(); const t = $('time', b).textContent, r = b.getBoundingClientRect(), s = stage.getBoundingClientRect();
      gsap.timeline().to(b, { rotationX: 90, duration: .2, ease: 'power2.in' }).add(() => { b.className = 'b yes'; b.innerHTML = `Qubool hai.<time>${t}</time>`; b.disabled = true; }).to(b, { rotationX: 0, duration: .5, ease: 'back.out(1.800)' });
      FX.burst('ivory', r.x + r.width + 12 - s.x, r.y + r.height / 2 - s.y, 6 + me * 5, 170); if (n === 3) done();
    })));
    await Promise.all([wait(1.900), whole('curtain')]); Sound.amb(null); Sound.play(137.900, { level: 1.600, fade: .8 }); await at(139.500); const beam = $('#beam'); gsap.set(beam, { autoAlpha: 1, rotation: 0, opacity: 1 }); gsap.fromTo(beam, { scaleX: 0 }, { scaleX: 1, duration: .9, ease: 'power3.inOut' }); show('#chat', 0, .9); gsap.to(dark, { opacity: 0, duration: .1 });
    await at(140.450); gsap.to(beam, { rotation: 90, duration: 1, ease: 'power3.inOut' }); await at(141.350); cut('curtain', { how: 'slit', dur: 1.300, delay: .75, push: 1.14, len: 17, origin: '50% 52%' }); onSong('curtain', 144.500, 2.400); gsap.to(beam, { opacity: 0, scaleY: 9, duration: 1, delay: .3 });
    await at(144.42); gsap.set(beam, { autoAlpha: 0, scaleY: 1 }); Sound.level(1, .1); Sound.sfx('fabric'); FX.shower('ivory', 90); await at(146); FX.shower('blush', 26); await at(147.57); say('You and I, in one frame.', 'top'); await at(151.57); unsay(.4); memo('Design:', 'A slow zoom on the main photo.', { hold: 5.500 }); FX.ambient('ivory'); await at(159.400);
  }],
  /* 14 - the dream: the other door */
  ['home', async () => {
    song(159.400, { level: 1 }); await at(159.55); FX.wipe(); cut('home', { len: 13, push: 1.03, origin: '30% 45%' }); gsap.set(dark, { opacity: 0 }); FX.ambient('jacaranda'); FX.shower('jacaranda', 24); await at(160.57); say('The same kind of evening.'); await at(163.300); say('Another door.'); await at(166.300); say('This time, we go in together.'); await at(171); unsay(.4);
    const box = recap.firstChild; box.innerHTML = RECAP.map(n => `<img alt="" src="${CDN}assets/r_${n}.webp" style="opacity:0">`).join(''); const pics = [...box.children]; await at(171.50); FX.ambient(null); FX.wipe(); recap.style.zIndex = ++z; recap.classList.add('on');
    for (let i = 0; i < 6; i++) { await at(171.55 + i * 1.500); pics.forEach((p, k) => { p.style.opacity = k === i ? 1 : 0; }); if (!calm) gsap.fromTo(pics[i], { scale: 1.12 }, { scale: 1, duration: 1.800, ease: 'power2.out' }); Sound.sfx('whoosh', { vol: .5 }); }
    await at(179.900); slit(recap, .75, false); closeRecap(); await at(180.570); await wait(2.400);
  }],
  /* 15 - true: the question */
  ['ask', async () => {
    store.set(0); $('#tell').href = `https://wa.me/${DANYAL}?text=${encodeURIComponent(REPLY)}`; gsap.set('#ask', { autoAlpha: 1 }); gsap.set('#pause', { autoAlpha: 0 }); piano(1.700, 2);
    const k = $('#ask').children; gsap.set(k, { autoAlpha: 0 }); [...k].forEach((e, i) => gsap.fromTo(e, { autoAlpha: 0, y: calm ? 0 : 16 }, { autoAlpha: 1, y: 0, duration: 1.200, delay: [.2, 2.600, 4.600, 6, 7.500][i], ease: 'power3.out' })); await wait(4.600); $('#tell').focus({ preventScroll: true });
  }]
];
function closeRecap() { gsap.delayedCall(.05, () => { if (top_) { P[top_].el.classList.remove('on'); free(top_); top_ = null; } }); gsap.delayedCall(.8, () => { recap.classList.remove('on'); recap.style.clipPath = ''; }); }

/* ========================= opening, pause, sound ========================= */
async function run(i) {
  for (; i < FILM.length; i++) { if (i < FILM.length - 1) store.set(i); window.chapter = i; await FILM[i][1](); }
}
function start(i) {
  if (window.started) return; window.started = true; const t0 = gsap.globalTimeline; Sound.unlock(() => t0.time()); buzz(20); try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
  const g = $('#gate'); g.style.background = 'none'; gsap.to(g.querySelectorAll('h1,p,button'), { autoAlpha: 0, duration: .4 }); gsap.to('#slit', { scaleX: 5, scaleY: 2.300, opacity: 0, duration: i ? .5 : 1.300, ease: 'power3.in' }); gsap.delayedCall(1.400, () => { g.remove(); }); gsap.to('#pause', { autoAlpha: 1, duration: .5, delay: 1.500 });
  if (i) gsap.set(dark, { opacity: 1 }); wait(i ? .7 : 0).then(() => run(i)).catch(e => { console.error(e); });
}
let playing = [], paused = false, byHer = false;
function pause(v) {
  if (v === paused || !window.started) return; paused = v; gsap.globalTimeline.paused(v); Sound.freeze(v);
  if (v) { playing = $$('video').filter(x => !x.paused && !x.ended); playing.forEach(x => x.pause()); } else playing.forEach(x => x.play().catch(() => {}));
}
$('#pause').onclick = () => { byHer = !paused; pause(byHer); $('#pause').setAttribute('aria-pressed', byHer); $('#pause').setAttribute('aria-label', byHer ? 'Play' : 'Pause'); };
$('#mute').onclick = () => { const v = $('#mute').getAttribute('aria-pressed') !== 'true'; $('#mute').setAttribute('aria-pressed', v); Sound.mute(v); };
const side = matchMedia('(orientation:landscape) and (max-height:480px) and (pointer:coarse)'), away = () => document.hidden || side.matches;
side.addEventListener('change', () => { if (away()) pause(true); else if (!byHer) pause(false); });
document.addEventListener('visibilitychange', () => { if (away()) pause(true); else if (!byHer) { pause(false); try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} } });
$('#again').onclick = () => { store.set(0); location.replace(location.pathname); };
document.addEventListener('contextmenu', e => e.preventDefault());

/* loading draws the line of light; the film opens when the first scene and the song are in */
(async () => {
  const slitEl = $('#slit'); let n = 0; const step = () => { n++; gsap.to(slitEl, { scaleY: .08 + .92 * n / 7, duration: .8, ease: 'power2.out' }); };
  const at0 = +(new URLSearchParams(location.search).get('ch') || 0), saved = store.get(); load('door');
  const vid = Promise.race([film('assets/door.mp4'), new Promise(r => setTimeout(r, 25000))]).then(step);
  await Promise.all([Promise.race([Sound.first(step), new Promise(r => setTimeout(r, 25000))]), vid, document.fonts.ready.then(step)]);
  $('#gate').classList.add('ready'); Sound.rest(); fetchAll(NAMES.map(n => `assets/${n}.mp4`)).then(() => RECAP.forEach(n => { new Image().src = `${CDN}assets/r_${n}.webp`; }));   // the rest follows in story order
   const o = $('#open'); o.disabled = false; o.onclick = () => start(at0);
  if (saved > 1 && saved < FILM.length) { const r = $('#resume'); r.hidden = false; r.onclick = () => start(saved); }
})();
