/* ══════════════════════════════════════════════════════════════
   ELITESTOCKS TV · CEO Edition
   script.js
══════════════════════════════════════════════════════════════ */

/* ── CONFIG ── */
const M3U   = 'https://iptv-org.github.io/iptv/index.m3u';
const CHUNK = 4;   // category groups loaded per scroll tick
const RPR   = 12;  // channels per row
const SLIM  = 40;  // max search results

/* ── STATE ── */
let all      = [];
let groups   = {};
let cats     = [];
let gIdx     = 0;

let hlsInst    = null;
let ctrlReady  = false;
let playerOn   = false;
let retries    = 0;
let failTimer  = null;
let bufTimer   = null;
let ctrlTimer  = null;
let curChannel = null;

let favs   = lsGet('estv_favs')   || [];
let recent = lsGet('estv_recent') || [];

/* ── LOADING QUIPS ── */
const QUIPS = [
  'Waking up satellites… please wait.',
  'Luxury streams don\'t rush.',
  'Optimizing pixels for premium eyes.',
  'CEO is personally approving this stream.',
  'Calibrating cinematic experience.',
  'Negotiating with the internet gods.',
  'Checking signal quality twice… just to be sure.',
  'Almost there… hold tight.'
];

/* ════════════════════════════════════════
   LOCAL STORAGE HELPERS
════════════════════════════════════════ */
function lsGet(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); }
  catch { /* storage unavailable */ }
}

/* ════════════════════════════════════════
   SCREEN HELPERS
════════════════════════════════════════ */
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  document.getElementById(id).classList.remove('hidden');
}
function setLoader(pct, text) {
  document.getElementById('ld-fill').style.width = pct + '%';
  if (text) document.getElementById('ld-text').textContent = text;
}

/* ════════════════════════════════════════
   BOOT / LOGIN
════════════════════════════════════════ */
async function handleLogin() {
  show('loader');
  setLoader(12, 'TUNING IN…');

  let data = null;
  const sources = [
    M3U,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(M3U)}`
  ];

  for (const url of sources) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const txt = await res.text();
        if (txt.includes('#EXTM3U')) { data = txt; break; }
      }
    } catch { /* try next source */ }
  }

  if (!data) {
    toast('Couldn’t load channels. Check your connection (or try a VPN), then tap Get Started again.');
    show('splash');
    return;
  }

  setLoader(60, 'READING THE GUIDE…');
  parseM3U(data);
  setLoader(100, 'ON AIR');

  setTimeout(() => {
    show('dash');
    renderHero();
    renderChunk();
    initInfiniteScroll();
  }, 550);
}

/* ════════════════════════════════════════
   M3U PARSER
════════════════════════════════════════ */
function parseM3U(raw) {
  all = []; groups = {}; cats = []; gIdx = 0;
  let cur = null;

  raw.split('\n').forEach(line => {
    line = line.trim();

    if (line.startsWith('#EXTINF')) {
      cur = {
        name:  line.split(',').pop().trim(),
        logo:  line.match(/tvg-logo="([^"]+)"/i)?.[1]  || '',
        group: line.match(/group-title="([^";]+)/i)?.[1] || 'Other'
      };
    } else if (line.startsWith('http') && cur) {
      cur.url = line;
      if (/^xxx$/i.test(cur.group)) { cur = null; return; }
      all.push(cur);
      if (!groups[cur.group]) { groups[cur.group] = []; cats.push(cur.group); }
      groups[cur.group].push(cur);
      cur = null;
    }
  });
}

/* ════════════════════════════════════════
   HERO BANNER
════════════════════════════════════════ */
function renderHero() {
  const pool = all.filter(c => c.logo);
  const h = pool[Math.floor(Math.random() * pool.length)] || all[0];
  document.getElementById('hero-ttl').textContent = h.name;
  document.getElementById('hero-dsc').textContent = h.group + ' · live now on EliteStocks OnAir.';
  document.getElementById('hero-img').src = h.logo || placeholder();
  document.getElementById('hero-btn').onclick = () => openPlayer(h);
}

/* ════════════════════════════════════════
   CHANNEL ROWS
════════════════════════════════════════ */
function renderChunk() {
  const container = document.getElementById('rows');

  // Prepend "Recently Watched" on first load
  if (gIdx === 0 && recent.length) {
    container.appendChild(makeRow('Recently Watched', recent));
  }

  cats.slice(gIdx, gIdx + CHUNK).forEach(group => {
    container.appendChild(makeRow(group, groups[group].slice(0, RPR)));
  });

  gIdx += CHUNK;
}

function makeRow(title, items) {
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = `
    <div class="row-head">${esc(title)}</div>
    <div class="row-scroll">
      ${items.map(cardHTML).join('')}
    </div>
  `;
  row.querySelectorAll('.card').forEach((el, i) => {
    el.addEventListener('click', () => openPlayer(items[i]));
  });
  return row;
}

function cardHTML(item) {
  return `
    <div class="card">
      <img src="${esc(item.logo)}" onerror="this.src='${placeholder()}'" loading="lazy">
      <div class="card-name">${esc(item.name)}</div>
    </div>
  `;
}

function placeholder() {
  return 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 9%27%3E%3Crect width=%2716%27 height=%279%27 fill=%27%23141414%27/%3E%3Ccircle cx=%278%27 cy=%274.5%27 r=%271.2%27 fill=%27%23ff2233%27/%3E%3C/svg%3E';
}

/* ════════════════════════════════════════
   INFINITE SCROLL
════════════════════════════════════════ */
function initInfiniteScroll() {
  const area = document.getElementById('scroll-area');
  area.addEventListener('scroll', () => {
    if (gIdx >= cats.length) return;
    if (area.scrollTop + area.clientHeight < area.scrollHeight - 400) return;
    const dots = document.getElementById('dots');
    dots.style.display = 'flex';
    renderChunk(); dots.style.display = 'none';
  });
}

/* ════════════════════════════════════════
   SEARCH
════════════════════════════════════════ */
function toggleSearch() {
  const wrap = document.getElementById('search-wrap');
  wrap.classList.toggle('hidden');
  if (!wrap.classList.contains('hidden')) {
    document.getElementById('s-in').value = '';
    document.getElementById('s-grid').innerHTML = '';
    setTimeout(() => document.getElementById('s-in').focus(), 80);
  }
}

function doSearch() {
  const q    = document.getElementById('s-in').value.toLowerCase().trim();
  const grid = document.getElementById('s-grid');
  grid.innerHTML = '';
  if (!q) return;

  all.filter(i => i.name.toLowerCase().includes(q))
     .slice(0, SLIM)
     .forEach(item => {
       const d = document.createElement('div');
       d.className = 'card';
       d.innerHTML = `
         <img src="${esc(item.logo)}" onerror="this.src='${placeholder()}'" loading="lazy">
         <div class="card-name">${esc(item.name)}</div>
       `;
       d.addEventListener('click', () => { toggleSearch(); openPlayer(item); });
       grid.appendChild(d);
     });
}

/* ════════════════════════════════════════
   CATEGORIES
════════════════════════════════════════ */
function toggleCat() {
  const modal = document.getElementById('cat-modal');
  modal.classList.toggle('hidden');

  if (!modal.classList.contains('hidden')) {
    document.getElementById('cat-list').innerHTML = cats.map(cat =>
      `<div class="cat-item" data-cat="${esc(cat)}">${esc(cat)}</div>`
    ).join('');

    document.querySelectorAll('.cat-item').forEach(el => {
      el.addEventListener('click', () => {
        const cat = el.dataset.cat;
        document.getElementById('rows').innerHTML = '';
        gIdx = 0;
        document.getElementById('rows').appendChild(makeRow(cat, groups[cat].slice(0, 40)));
        toggleCat();
      });
    });
  }
}

/* ════════════════════════════════════════
   PLAYER — OPEN
════════════════════════════════════════ */
function openPlayer(channel) {
  curChannel = channel;

  // Save to recently watched
  recent = [channel, ...recent.filter(i => i.name !== channel.name)].slice(0, 12);
  lsSet('estv_recent', recent);

  // Show player shell
  document.getElementById('player').classList.remove('hidden');
  document.getElementById('buffer').classList.remove('hidden');
  document.getElementById('stage-ttl').textContent = channel.name;
  document.getElementById('info-ch').textContent   = channel.name;
  document.getElementById('info-grp').textContent  = channel.group;
  updateFavIcon();

  // Buffer quip cycling
  clearInterval(bufTimer);
  const msg = document.getElementById('buf-msg');
  msg.textContent = QUIPS[0];
  bufTimer = setInterval(() => {
    msg.textContent = QUIPS[Math.floor(Math.random() * QUIPS.length)];
  }, 3200);

  // Load stream
  const vid = document.getElementById('vid');
  vid.onplaying = () => {
    document.getElementById('buffer').classList.add('hidden');
    document.getElementById('buffer').classList.remove('failed');
    clearInterval(bufTimer); clearTimeout(failTimer);
  };

  if (window.Hls && Hls.isSupported()) {
    startHls(channel.url, vid);
  } else if (vid.canPlayType('application/vnd.apple.mpegurl')) {
    vid.src = channel.url;
    vid.play().catch(() => {});
  }

  renderSuggested(channel);
  setupControls();
  mediaMeta(channel);
  if (!playerOn) history.pushState({ p: 1 }, '');
  playerOn = true;
}

/* ════════════════════════════════════════
   PLAYER — CLOSE
════════════════════════════════════════ */
function closePlayer() {
  if (history.state && history.state.p) history.back(); else doClose();
}
function doClose() {
  playerOn = false;
  clearTimeout(failTimer);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (hlsInst) { hlsInst.destroy(); hlsInst = null; }
  clearInterval(bufTimer);
  clearTimeout(ctrlTimer);

  const vid = document.getElementById('vid');
  vid.pause();
  vid.src = '';

  document.getElementById('player').classList.add('hidden');
  document.getElementById('buffer').classList.add('hidden');
}

/* ════════════════════════════════════════
   CONTROLS SETUP (called each time player opens)
════════════════════════════════════════ */
function setupControls() {
  if (ctrlReady) return;
  ctrlReady = true;
  const vid   = document.getElementById('vid');
  const ctrl  = document.getElementById('ctrl');
  const stage = document.getElementById('stage');
  const stTop = document.getElementById('stage-top');
  const wrap  = document.getElementById('prog-wrap');
  const fill  = document.getElementById('prog-fill');
  const thumb = document.getElementById('prog-thumb');
  const tt    = document.getElementById('prog-tt');
  const ppBtn = document.getElementById('pp-btn');

  /* ─ Time update ─ */
  vid.ontimeupdate = () => {
    if (!vid.duration) return;
    const pct = (vid.currentTime / vid.duration) * 100;
    fill.style.width  = pct + '%';
    thumb.style.left  = pct + '%';
    document.getElementById('td').textContent =
      `${fmt(vid.currentTime)} / ${fmt(vid.duration)}`;
  };

  /* ─ Play / pause icon sync ─ */
  vid.onplay  = () => ppBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
  vid.onpause = () => ppBtn.innerHTML = '<i class="fa-solid fa-play"></i>';

  /* ─ Progress scrubbing ─ */
  let scrubbing = false;

  function scrubAt(clientX) {
    const rect = wrap.getBoundingClientRect();
    const x    = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const pct  = x * 100;
    fill.style.width   = pct + '%';
    thumb.style.left   = pct + '%';
    tt.style.left      = pct + '%';
    tt.textContent     = vid.duration ? fmt(x * vid.duration) : 'Live';
    if (scrubbing && vid.duration) vid.currentTime = x * vid.duration;
  }

  wrap.addEventListener('mousemove', e => scrubAt(e.clientX));
  wrap.addEventListener('mousedown', e => {
    scrubbing = true;
    scrubAt(e.clientX);
    const onUp = () => { scrubbing = false; window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mouseup', onUp);
  });
  wrap.addEventListener('touchstart', e => { scrubbing = true; scrubAt(e.touches[0].clientX); }, { passive: true });
  wrap.addEventListener('touchmove',  e => { if (scrubbing) scrubAt(e.touches[0].clientX); }, { passive: true });
  wrap.addEventListener('touchend',   () => scrubbing = false);

  /* ─ Click video to toggle play, double-click to fullscreen ─ */
  vid.addEventListener('click',    () => { togglePlay(); doFlash(); });
  vid.addEventListener('dblclick', toggleFS);

  /* ─ Auto-hide controls after 3 s of inactivity ─ */
  function showControls() {
    ctrl.classList.add('vis');
    stTop.classList.add('vis');
    clearTimeout(ctrlTimer);
    ctrlTimer = setTimeout(() => {
      if (!vid.paused) {
        ctrl.classList.remove('vis');
        stTop.classList.remove('vis');
      }
    }, 3000);
  }
  stage.addEventListener('mousemove',  showControls);
  stage.addEventListener('touchstart', showControls, { passive: true });

  /* ─ Volume slider gradient fill ─ */
  document.getElementById('vol-s').addEventListener('input', function () {
    const pct = this.value * 100;
    this.style.background =
      `linear-gradient(to right, #fff ${pct}%, rgba(255,255,255,0.2) ${pct}%)`;
  });
}

/* ════════════════════════════════════════
   PLAYBACK CONTROLS
════════════════════════════════════════ */
function togglePlay() {
  const v = document.getElementById('vid');
  v.paused ? v.play() : v.pause();
}

function skipBack() {
  const v = document.getElementById('vid');
  if (v.duration) v.currentTime = Math.max(0, v.currentTime - 10);
  showSkipBadge('l');
}

function skipFwd() {
  const v = document.getElementById('vid');
  if (v.duration) v.currentTime = Math.min(v.duration, v.currentTime + 10);
  showSkipBadge('r');
}

function showSkipBadge(side) {
  const el = document.getElementById(side === 'l' ? 'skip-l' : 'skip-r');
  el.classList.remove('show');
  void el.offsetWidth; // force reflow to restart animation
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 700);
}

function toggleMute() {
  const v = document.getElementById('vid');
  const b = document.getElementById('mute-btn');
  v.muted = !v.muted;
  b.innerHTML = v.muted
    ? '<i class="fa-solid fa-volume-xmark"></i>'
    : '<i class="fa-solid fa-volume-high"></i>';
}

function setVol(val) {
  const v = document.getElementById('vid');
  const b = document.getElementById('mute-btn');
  v.volume = val;
  b.innerHTML = +val === 0
    ? '<i class="fa-solid fa-volume-xmark"></i>'
    : '<i class="fa-solid fa-volume-high"></i>';
}

function toggleFS() {
  const p = document.getElementById('stage');
  const v = document.getElementById('vid');
  if (!document.fullscreenElement) {
    (p.requestFullscreen ? p.requestFullscreen() : Promise.reject()).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => { if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); });
  } else {
    document.exitFullscreen();
  }
}

function togglePip() {
  const v = document.getElementById('vid');
  if (document.pictureInPictureElement) {
    document.exitPictureInPicture().catch(() => {});
  } else {
    v.requestPictureInPicture().catch(() => {});
  }
}

/* ─ Centre flash animation ─ */
function doFlash() {
  const vid   = document.getElementById('vid');
  const flash = document.getElementById('flash');
  flash.innerHTML = vid.paused
    ? '<i class="fa-solid fa-pause"></i>'
    : '<i class="fa-solid fa-play"></i>';
  flash.classList.remove('show');
  void flash.offsetWidth;
  flash.classList.add('show');
}

/* ─ Buffered bar update ─ */
function updateBuffered() {
  const v = document.getElementById('vid');
  const b = document.getElementById('prog-buf');
  if (v.buffered.length && v.duration) {
    b.style.width = (v.buffered.end(v.buffered.length - 1) / v.duration * 100) + '%';
  }
}

/* ════════════════════════════════════════
   FAVOURITES
════════════════════════════════════════ */
function toggleFav() {
  if (!curChannel) return;
  const idx = favs.findIndex(f => f.name === curChannel.name);
  if (idx === -1) favs.push(curChannel);
  else favs.splice(idx, 1);
  lsSet('estv_favs', favs);
  updateFavIcon();
}

function updateFavIcon() {
  if (!curChannel) return;
  const active = favs.some(f => f.name === curChannel.name);
  const ico    = document.getElementById('fav-ico');
  ico.className    = active ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
  ico.style.color  = active ? 'var(--red)' : '';
}

/* ════════════════════════════════════════
   SUGGESTED CHANNELS
════════════════════════════════════════ */
function renderSuggested(channel) {
  const row = document.getElementById('sug-row');
  row.innerHTML = '';

  (groups[channel.group] || [])
    .filter(i => i.name !== channel.name)
    .slice(0, 16)
    .forEach(item => {
      const d = document.createElement('div');
      d.className  = 'card';
      d.style.flex = '0 0 clamp(140px, 22vw, 220px)';
      d.innerHTML  = `
        <img src="${esc(item.logo)}" onerror="this.src='${placeholder()}'" loading="lazy">
        <div class="card-name">${esc(item.name)}</div>
      `;
      d.addEventListener('click', () => openPlayer(item));
      row.appendChild(d);
    });
}

/* ════════════════════════════════════════
   TIME FORMATTER
════════════════════════════════════════ */
function fmt(seconds) {
  if (!isFinite(seconds)) return 'Live';
  const m  = Math.floor(seconds / 60);
  const ss = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${ss}`;
}

/* ════════════════════════════════════════
   KEYBOARD SHORTCUTS
════════════════════════════════════════ */
document.addEventListener('keydown', e => {
  // Ignore when typing in inputs
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

  const playerOpen = !document.getElementById('player').classList.contains('hidden');

  switch (e.key) {
    case 'Escape':
      if (!document.getElementById('search-wrap').classList.contains('hidden')) toggleSearch();
      else if (!document.getElementById('cat-modal').classList.contains('hidden')) toggleCat();
      else if (playerOpen) closePlayer();
      break;
    case ' ':
      if (playerOpen) { e.preventDefault(); togglePlay(); doFlash(); }
      break;
    case 'ArrowLeft':
      if (playerOpen) skipBack();
      break;
    case 'ArrowRight':
      if (playerOpen) skipFwd();
      break;
    case 'f':
    case 'F':
      if (playerOpen) toggleFS();
      break;
    case 'm':
    case 'M':
      if (playerOpen) toggleMute();
      break;
  }
});

/* ════════════════════════════════════════
   v3 · OnAir additions
════════════════════════════════════════ */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastT;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200);
}

function startHls(url, vid) {
  if (hlsInst) hlsInst.destroy();
  retries = 0;
  const h = hlsInst = new Hls({ enableWorker: true, capLevelToPlayerSize: true, backBufferLength: 30, maxBufferLength: 30 });
  h.loadSource(url);
  h.attachMedia(vid);
  h.on(Hls.Events.MANIFEST_PARSED, () => vid.play().catch(() => {}));
  h.on(Hls.Events.BUFFER_APPENDED, updateBuffered);
  h.on(Hls.Events.ERROR, (_, d) => {
    if (!d.fatal) return;
    if (d.type === Hls.ErrorTypes.NETWORK_ERROR && retries++ < 2) return h.startLoad();
    if (d.type === Hls.ErrorTypes.MEDIA_ERROR && retries++ < 2) return h.recoverMediaError();
    streamFailed();
  });
  clearTimeout(failTimer);
  failTimer = setTimeout(() => { if (vid.paused || vid.readyState < 3) streamFailed(); }, 25000);
}
function streamFailed() {
  clearInterval(bufTimer);
  document.getElementById('buf-msg').textContent = 'This stream isn’t available right now.';
  document.getElementById('buffer').classList.add('failed');
}
function retryStream() {
  if (curChannel) { document.getElementById('buffer').classList.remove('failed'); openPlayer(curChannel); }
}
window.addEventListener('popstate', () => { if (playerOn) doClose(); });

function mediaMeta(ch) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: ch.name, artist: 'EliteStocks OnAir', artwork: ch.logo ? [{ src: ch.logo }] : [] });
    navigator.mediaSession.setActionHandler('play', togglePlay);
    navigator.mediaSession.setActionHandler('pause', togglePlay);
  } catch {}
}

/* Share + double-tap skip + volume keys */
document.querySelector('.act:last-child').onclick = () => {
  const d = { title: 'EliteStocks OnAir', text: 'Watch ' + (curChannel ? curChannel.name : 'live TV') + ' on EliteStocks OnAir', url: location.href };
  if (navigator.share) navigator.share(d).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(() => toast('Link copied'));
};
(function () {
  let last = 0;
  document.getElementById('vid').addEventListener('touchend', e => {
    const now = Date.now(), t = e.changedTouches[0], r = e.target.getBoundingClientRect();
    if (now - last < 300) {
      const x = (t.clientX - r.left) / r.width;
      if (x < .35) skipBack(); else if (x > .65) skipFwd();
    }
    last = now;
  }, { passive: true });
})();
document.addEventListener('keydown', e => {
  if (!playerOpenNow() || ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  const v = document.getElementById('vid'), s = document.getElementById('vol-s');
  if (e.key === 'k' || e.key === 'K') { togglePlay(); doFlash(); }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    v.volume = Math.max(0, Math.min(1, v.volume + (e.key === 'ArrowUp' ? .1 : -.1)));
    s.value = v.volume; s.dispatchEvent(new Event('input'));
  }
});
function playerOpenNow() { return !document.getElementById('player').classList.contains('hidden'); }

/* ── Launch animation ── */
function thump() {
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)();
    if (a.state !== 'running') return a.close();
    [[.5, 70], [.95, 52]].forEach(([t, f]) => {
      const o = a.createOscillator(), g = a.createGain(), n = a.currentTime + t;
      o.frequency.setValueAtTime(f * 2, n); o.frequency.exponentialRampToValueAtTime(f, n + .3);
      g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.45, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + 1);
      o.connect(g).connect(a.destination); o.start(n); o.stop(n + 1.1);
    });
  } catch {}
}
(function () {
  const el = document.getElementById('intro');
  if (!el) return;
  const done = () => el.remove();
  let seen = false;
  try { seen = sessionStorage.getItem('estv_intro'); sessionStorage.setItem('estv_intro', '1'); } catch {}
  if (seen) return done();
  const w = el.querySelector('.in-w');
  w.setAttribute('aria-label', w.textContent);
  w.innerHTML = [...w.textContent].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
  thump();
  const t = setTimeout(done, 3800);
  window.endIntro = () => { clearTimeout(t); el.style.animation = 'inOut .3s forwards'; setTimeout(done, 320); };
})();
