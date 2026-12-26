/* The song is the score: every chapter plays its own real part of it, on the bar.
   Every effect lowers the music first, then lifts it back a little brighter on the next beat. */
const Sound = (() => {
  const BEAT = .75, BAR = 3, FIRST = .57;                   // measured: 80 beats a minute, bars exactly 3 s apart
  const FILES = [{ n: 'songA', a: 0, b: 63 }, { n: 'songB', a: 74, b: 184.4 }];   // two halves, so the film can start sooner
  const SFX = ['doors', 'door', 'whoosh', 'buzz', 'pop', 'key', 'send', 'tick', 'glow', 'heart', 'twinkle', 'page', 'cup', 'pen', 'splash', 'fabric', 'finale', 'seal'];
  const VOL = { doors: .5, door: .8, cup: .7, buzz: .8, key: .35, pop: .5, send: .45, pen: .5, page: .6, splash: .8, tick: .4, glow: .55, heart: 1.1, twinkle: 1.7, whoosh: .3, fabric: .7, finale: .55, seal: .7 };
  const TOP = .88, buf = {};
  let ctx, master, duck, shelf, echo, cur = null, muted = false, ambs = {}, wantAmb = null, film = () => 0;
  /* decoded at 32 kHz: a third less memory on her phone, no difference to the ear */
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = Off && (() => { try { return new Off(2, 32000, 32000); } catch (e) { return new Off(2, 44100, 44100); } })();
  const get = n => fetch(`assets/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); });
  const one = n => !dec ? Promise.resolve() : get(n).catch(() => get(n)).then(b => new Promise(res => dec.decodeAudioData(b, a => { buf[n] = a; res(); }, res))).catch(() => {}).then(() => {
    if (ctx && cur && !cur.s && cur.f.n === n) join(.8);           // on a slow line the song joins at the right place as soon as it is here
    if (wantAmb && 'a_' + wantAmb[0] === n) amb(...wantAmb);
  });
  const first = step => Promise.all(['songA', 'a_street', 's_doors', 's_door', 's_whoosh'].map(n => one(n).then(step)));
  const rest = () => [...SFX.slice(3, 9).map(n => 's_' + n), 'a_bus', 'a_night', 'songB', 'a_rain', ...SFX.slice(9).map(n => 's_' + n)].reduce((p, n) => p.then(() => one(n)), Promise.resolve());

  function unlock(clock) {                                  // must run inside a tap
    film = clock; if (ctx || !dec) return;
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .16;
    master = ctx.createGain(); master.gain.value = muted ? 0 : TOP; master.connect(lim).connect(ctx.destination);
    duck = ctx.createGain(); shelf = ctx.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 3200; shelf.connect(duck).connect(master);
    const d = ctx.createDelay(1), fb = ctx.createGain(); echo = ctx.createGain(); echo.gain.value = 0; d.delayTime.value = BEAT / 2; fb.gain.value = .55; echo.connect(d); d.connect(fb).connect(d); d.connect(master);
  }
  const now = () => ctx ? ctx.currentTime : 0;
  function hold(p) { const t = now(), v = p.value; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { p.cancelScheduledValues(t); p.setValueAtTime(v, t); } p.setValueAtTime(p.value, t); }
  const ramp = (p, v, s) => { hold(p); p.linearRampToValueAtTime(v, now() + Math.max(.02, s)); };

  /* where the song is now. Without sound (still loading, or blocked) the film's own clock keeps the time */
  function pos() {
    if (!cur) return null;
    let p = cur.s ? cur.from + now() - cur.at : cur.from + film() - cur.film;
    if (cur.loop) while (p >= cur.loop[1]) p -= cur.loop[1] - cur.loop[0];
    return p;
  }
  function join(fade) {
    const c = cur, from = pos(), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[c.f.n];
    if (c.loop) { s.loop = true; s.loopStart = c.loop[0] - c.f.a; s.loopEnd = c.loop[1] - c.f.a; }
    g.gain.value = 0; s.connect(g).connect(shelf); g.connect(echo); s.start(0, Math.max(0, from - c.f.a)); c.s = s; c.g = g; c.at = now(); c.from = from; ramp(g.gain, c.level, fade);
  }
  /* play(48.57) starts the song there; an optional loop [from, to] keeps a quiet part going while she decides */
  function play(from, { level = 1, fade = .05, loop } = {}) {
    stop(Math.max(.12, fade)); if (ctx) { echo.gain.cancelScheduledValues(now()); echo.gain.setValueAtTime(0, now()); }
    cur = { f: FILES.find(f => from >= f.a && from < f.b), from, loop, level, film: film() }; if (ctx && buf[cur.f.n]) join(fade);
  }
  function stop(fade = 1.2, ring) {                          // ring: the last word echoes away
    if (!cur) return; const o = cur; cur = null; if (!o.s) return;
    if (ring) { hold(echo.gain); echo.gain.linearRampToValueAtTime(.7, now() + .08); echo.gain.setTargetAtTime(0, now() + .5, .2); }
    ramp(o.g.gain, 0, fade); o.s.stop(now() + fade + .1);
  }
  function level(v, fade = .5) { if (!cur) return; cur.level = v; if (cur.g) ramp(cur.g.gain, v, fade); }
  function toBeat(n = 1) { const p = pos(); if (p === null) return 0; const u = BEAT * n, q = p - FIRST; return Math.ceil(q / u - 1e-3) * u - q; }

  function amb(name, lev = .5, fade = 1.5) {                // amb() stops every room sound
    if (!ctx) return; wantAmb = null;
    for (const k in ambs) if (k !== name) { const o = ambs[k]; ramp(o.g.gain, 0, fade); o.s.stop(now() + fade + .1); delete ambs[k]; }
    if (!name) return; if (ambs[name]) return ramp(ambs[name].g.gain, lev, fade);
    const b = buf['a_' + name]; if (!b) { wantAmb = [name, lev, fade]; return; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .06; g.gain.value = 0; s.connect(g).connect(master); s.start(0, .06); ambs[name] = { s, g }; ramp(g.gain, lev, fade);
  }
  function dip(depth, len, lift) {
    if (!cur || !cur.s) return; const t = now(), r = toBeat() - len, up = t + len + ((r % BEAT) + BEAT) % BEAT;
    hold(duck.gain); hold(shelf.gain);
    duck.gain.linearRampToValueAtTime(depth, t + .07); duck.gain.setValueAtTime(depth, up - .06);
    duck.gain.linearRampToValueAtTime(lift, up + .08); duck.gain.setTargetAtTime(1, up + BAR / 2, .6);
    shelf.gain.setValueAtTime(0, up - .06); shelf.gain.linearRampToValueAtTime(lift > 1 ? 3 : 0, up + .08); shelf.gain.setTargetAtTime(0, up + BAR / 2, .6);
  }
  function sfx(name, o = {}) {
    const b = buf['s_' + name]; if (!ctx || !b || document.hidden) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = (VOL[name] || 1) * (o.vol || 1); s.connect(g).connect(master); s.start(now() + (o.delay || 0));
    if (o.duck) dip(o.duck, o.len || .5, o.lift || 1.18);
  }
  function mute(v) { muted = v; if (ctx) ramp(master.gain, v ? 0 : TOP, .15); }
  const freeze = v => { if (ctx) v ? ctx.suspend() : ctx.resume(); };
  return { first, rest, unlock, play, stop, level, amb, sfx, pos, toBeat, mute, freeze, get duck() { return duck ? duck.gain.value : 1; }, get level_() { return cur && cur.g ? cur.g.gain.value : 0; }, get ctx() { return ctx; }, get out() { return master; }, get loaded() { return Object.keys(buf); } };
})();
