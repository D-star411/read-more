/* Videos, songs and pictures come from a fast free network that copies this same GitHub page. If it does not answer, the page's own files are used. */
const CDN = 'https://cdn.jsdelivr.net/gh/D-star411/read-more@3ce6e8e8f97b2f6ae3d52afec3c1773bf4f4d8cc/';
const grab = (u, kind) => {
  const read = r => { if (!r.ok) throw 0; return r[kind](); }, own = () => fetch(u).then(read);
  if (!CDN) return own();
  const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
  return fetch(CDN + u, { signal: c.signal }).then(r => { clearTimeout(t); return read(r); }).catch(own);
};
const pic = (img, u) => { if (CDN) img.addEventListener('error', () => { img.src = u; }, { once: true }); img.src = CDN + u; };
/* each film is fetched whole and played from memory, so it never stops to load */
const FILMS = {};
const film = u => FILMS[u] || (FILMS[u] = grab(u, 'blob').then(b => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(() => { delete FILMS[u]; return u; }));
const fetchAll = async list => { for (const u of list) await film(u); };
