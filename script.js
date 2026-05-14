const CG = {
  ready: false,
  async init() {
    try { await window.CrazyGames.SDK.init(); this.ready = true; } catch(e) {}
  },
  gameplayStart() { if (!this.ready) return; try { window.CrazyGames.SDK.game.gameplayStart(); } catch(e){} },
  gameplayStop()  { if (!this.ready) return; try { window.CrazyGames.SDK.game.gameplayStop(); }  catch(e){} },
  happytime()     { if (!this.ready) return; try { window.CrazyGames.SDK.game.happytime(); }      catch(e){} },
  async showAd(type) {
    if (!this.ready) return;
    document.getElementById('adOverlay').style.display = 'flex';
    try {
      await window.CrazyGames.SDK.ad.requestAd(type, {
        adFinished: () => { document.getElementById('adOverlay').style.display = 'none'; },
        adError:    () => { document.getElementById('adOverlay').style.display = 'none'; },
      });
    } catch(e) { document.getElementById('adOverlay').style.display = 'none'; }
  }
};
CG.init();

/* ── SOUND ENGINE ───────────────────────────────────────────── */
const SFX = {
  _ctx: null,
  _muted: false,
  _masterGain: null,

  _ac() {
    if (!this._ctx) {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
      this._masterGain = this._ctx.createGain();
      this._masterGain.gain.value = 0.7;
      this._masterGain.connect(this._ctx.destination);
    }
    if (this._ctx.state === 'suspended') this._ctx.resume();
    return this._ctx;
  },

  toggleMute() {
    this._muted = !this._muted;
    if (this._masterGain) this._masterGain.gain.value = this._muted ? 0 : 0.7;
    document.getElementById('soundIcon').textContent  = this._muted ? '🔇' : '🔊';
    document.getElementById('soundLabel').textContent = this._muted ? 'SOUND OFF' : 'SOUND ON';
  },

  play(type) {
    if (this._muted) return;
    try {
      const ac = this._ac(), now = ac.currentTime, dest = this._masterGain;

      if (type === 'eat') {
        const o = ac.createOscillator(), g = ac.createGain();
        o.connect(g); g.connect(dest);
        o.type = 'sine';
        o.frequency.setValueAtTime(523, now);
        o.frequency.setValueAtTime(659, now + 0.05);
        o.frequency.setValueAtTime(784, now + 0.1);
        g.gain.setValueAtTime(0.25, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        o.start(now); o.stop(now + 0.18);

      } else if (type === 'eatBig') {
        [0, 0.06, 0.12].forEach((delay, i) => {
          const freqs = [220, 330, 440];
          const o = ac.createOscillator(), g = ac.createGain();
          o.connect(g); g.connect(dest);
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(freqs[i], now + delay);
          o.frequency.exponentialRampToValueAtTime(freqs[i] * 2, now + delay + 0.25);
          g.gain.setValueAtTime(0.18, now + delay);
          g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.3);
          o.start(now + delay); o.stop(now + delay + 0.3);
        });

      } else if (type === 'boost') {
        const bufSize = ac.sampleRate * 0.12;
        const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const f = ac.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.value = 2000; f.Q.value = 0.5;
        f.frequency.exponentialRampToValueAtTime(4000, now + 0.1);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        src.connect(f); f.connect(g); g.connect(dest);
        src.start(now); src.stop(now + 0.12);

        const o2 = ac.createOscillator(), g2 = ac.createGain();
        o2.connect(g2); g2.connect(dest);
        o2.type = 'square';
        o2.frequency.setValueAtTime(330, now);
        o2.frequency.exponentialRampToValueAtTime(660, now + 0.1);
        g2.gain.setValueAtTime(0.07, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        o2.start(now); o2.stop(now + 0.1);

      } else if (type === 'death') {
        const o = ac.createOscillator(), g = ac.createGain();
        o.connect(g); g.connect(dest);
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(440, now);
        o.frequency.exponentialRampToValueAtTime(55, now + 0.9);
        g.gain.setValueAtTime(0.35, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        o.start(now); o.stop(now + 0.95);

        const o2 = ac.createOscillator(), g2 = ac.createGain();
        o2.connect(g2); g2.connect(dest);
        o2.type = 'sine';
        o2.frequency.setValueAtTime(80, now + 0.1);
        o2.frequency.exponentialRampToValueAtTime(30, now + 0.9);
        g2.gain.setValueAtTime(0.2, now + 0.1);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        o2.start(now + 0.1); o2.stop(now + 0.95);

      } else if (type === 'fanfare') {
        const notes = [523, 659, 784, 1047, 1319];
        notes.forEach((freq, i) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.connect(g); g.connect(dest);
          o.type = 'sine';
          o.frequency.setValueAtTime(freq, now + i * 0.09);
          g.gain.setValueAtTime(0.2, now + i * 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.22);
          o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.22);
        });
        const harmNotes = [659, 784, 988, 1319];
        harmNotes.forEach((freq, i) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.connect(g); g.connect(dest);
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, now + 0.05 + i * 0.09);
          g.gain.setValueAtTime(0.1, now + 0.05 + i * 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.05 + i * 0.09 + 0.18);
          o.start(now + 0.05 + i * 0.09); o.stop(now + 0.05 + i * 0.09 + 0.18);
        });

      } else if (type === 'nearMiss') {
        const o = ac.createOscillator(), g = ac.createGain();
        o.connect(g); g.connect(dest);
        o.type = 'sine';
        o.frequency.setValueAtTime(200, now);
        o.frequency.setValueAtTime(180, now + 0.05);
        o.frequency.setValueAtTime(160, now + 0.1);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        o.start(now); o.stop(now + 0.15);

      } else if (type === 'kill') {
        // Punchy impact + rising tone for kill feedback
        const o = ac.createOscillator(), g = ac.createGain();
        o.connect(g); g.connect(dest);
        o.type = 'square';
        o.frequency.setValueAtTime(80, now);
        o.frequency.exponentialRampToValueAtTime(200, now + 0.08);
        g.gain.setValueAtTime(0.4, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        o.start(now); o.stop(now + 0.15);

        const o2 = ac.createOscillator(), g2 = ac.createGain();
        o2.connect(g2); g2.connect(dest);
        o2.type = 'sine';
        o2.frequency.setValueAtTime(440, now + 0.05);
        o2.frequency.exponentialRampToValueAtTime(880, now + 0.25);
        g2.gain.setValueAtTime(0.2, now + 0.05);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        o2.start(now + 0.05); o2.stop(now + 0.3);

      } else if (type === 'heartbeat') {
        // Low heartbeat thud
        const o = ac.createOscillator(), g = ac.createGain();
        o.connect(g); g.connect(dest);
        o.type = 'sine';
        o.frequency.setValueAtTime(60, now);
        o.frequency.exponentialRampToValueAtTime(30, now + 0.15);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        o.start(now); o.stop(now + 0.2);

      } else if (type === 'comebackBoost') {
        const notes = [330, 440, 550, 660];
        notes.forEach((freq, i) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.connect(g); g.connect(dest);
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, now + i * 0.06);
          g.gain.setValueAtTime(0.15, now + i * 0.06);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.15);
          o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.15);
        });
      }
    } catch(e) {}
  }
};

document.getElementById('soundToggle').addEventListener('click', e => {
  e.stopPropagation();
  SFX.toggleMute();
});

/* ── COUNTRIES ──────────────────────────────────────────────── */
// Flags loaded from local folder: flags/<code>.png
const COUNTRIES = [
  // ── ORIGINAL 25 ──────────────────────────────────────────────
  { name:'India',        code:'in', color:'#FF9933' },
  { name:'USA',          code:'us', color:'#B22234' },
  { name:'UK',           code:'gb', color:'#012169' },
  { name:'Japan',        code:'jp', color:'#BC002D' },
  { name:'Germany',      code:'de', color:'#333333' },
  { name:'France',       code:'fr', color:'#002395' },
  { name:'Brazil',       code:'br', color:'#009C3B' },
  { name:'Canada',       code:'ca', color:'#FF0000' },
  { name:'Australia',    code:'au', color:'#00008B' },
  { name:'China',        code:'cn', color:'#DE2910' },
  { name:'Russia',       code:'ru', color:'#003DA5' },
  { name:'South Korea',  code:'kr', color:'#003478' },
  { name:'Italy',        code:'it', color:'#009246' },
  { name:'Spain',        code:'es', color:'#AA151B' },
  { name:'Mexico',       code:'mx', color:'#006847' },
  { name:'Argentina',    code:'ar', color:'#74ACDF' },
  { name:'South Africa', code:'za', color:'#007A4D' },
  { name:'Turkey',       code:'tr', color:'#E30A17' },
  { name:'Saudi Arabia', code:'sa', color:'#006C35' },
  { name:'Egypt',        code:'eg', color:'#CE1126' },
  { name:'Nigeria',      code:'ng', color:'#008751' },
  { name:'Indonesia',    code:'id', color:'#CE1126' },
  { name:'Pakistan',     code:'pk', color:'#01411C' },
  { name:'Netherlands',  code:'nl', color:'#AE1C28' },
  { name:'Sweden',       code:'se', color:'#006AA7' },
 
  // ── NEW: MIDDLE EAST ──────────────────────────────────────────
  { name:'United Arab Emirates', code:'ae', color:'#00732f' },
  { name:'Iran',                 code:'ir', color:'#239f40' },
  { name:'Iraq',                 code:'iq', color:'#ce1126' },
  { name:'Israel',               code:'il', color:'#0038b8' },
 
  // ── NEW: WESTERN EUROPE ───────────────────────────────────────
  { name:'Switzerland', code:'ch', color:'#d52b1e' },
  { name:'Norway',      code:'no', color:'#ba0c2f' },
  { name:'Denmark',     code:'dk', color:'#c60c30' },
  { name:'Finland',     code:'fi', color:'#003580' },
  { name:'Poland',      code:'pl', color:'#dc143c' },
  { name:'Belgium',     code:'be', color:'#000000' },
  { name:'Austria',     code:'at', color:'#ed2939' },
  { name:'Ireland',     code:'ie', color:'#169b62' },
  { name:'Portugal',    code:'pt', color:'#006600' },
  { name:'Greece',      code:'gr', color:'#0d5eaf' },
  { name:'Iceland',     code:'is', color:'#003897' },
 
  // ── NEW: CENTRAL / EASTERN EUROPE ────────────────────────────
  { name:'Czech Republic', code:'cz', color:'#11457e' },
  { name:'Hungary',        code:'hu', color:'#436f4d' },
  { name:'Romania',        code:'ro', color:'#002b7f' },
  { name:'Slovakia',       code:'sk', color:'#0b4ea2' },
  { name:'Bulgaria',       code:'bg', color:'#00966e' },
  { name:'Croatia',        code:'hr', color:'#ff0000' },
  { name:'Slovenia',       code:'si', color:'#005da4' },
  { name:'Lithuania',      code:'lt', color:'#fdb913' },
  { name:'Latvia',         code:'lv', color:'#9e1b32' },
  { name:'Estonia',        code:'ee', color:'#0072ce' },
 
  // ── NEW: OCEANIA ──────────────────────────────────────────────
  { name:'New Zealand',  code:'nz', color:'#00247d' },
 
  // ── NEW: SOUTH / SOUTHEAST ASIA ──────────────────────────────
  { name:'Philippines', code:'ph', color:'#0038a8' },
  { name:'Thailand',    code:'th', color:'#a51931' },
  { name:'Vietnam',     code:'vn', color:'#da251d' },
  { name:'Malaysia',    code:'my', color:'#010066' },
  { name:'Singapore',   code:'sg', color:'#ed2939' },
  { name:'Bangladesh',  code:'bd', color:'#006a4e' },
  { name:'Sri Lanka',   code:'lk', color:'#ffb700' },
  { name:'Nepal',       code:'np', color:'#003893' },
  { name:'Afghanistan', code:'af', color:'#000000' },
];

/* ── FLAG PATH HELPER ───────────────────────────────────────── */
// All flags are stored locally in the "flags" folder
// File naming: flags/<iso_code>.png  e.g. flags/in.png, flags/us.png
function getFlagPath(code) {
  return 'flags/' + code + '.png';
}

/* ── FLAG IMAGE CACHE ───────────────────────────────────────── */
const flagImageCache = {};
function getFlagImage(code) {
  if (!flagImageCache[code]) {
    const img = new Image();
    img.src = getFlagPath(code);
    flagImageCache[code] = img;
  }
  return flagImageCache[code];
}
// Preload all flag images at startup
COUNTRIES.forEach(c => getFlagImage(c.code));

/* ── DROPDOWN MENU ──────────────────────────────────────────── */
let selectedCountry = COUNTRIES[0];
const trigger     = document.getElementById('countryTrigger');
const dropMenu    = document.getElementById('countryDropdownMenu');
const dropList    = document.getElementById('dropdownList');
const dropSearch  = document.getElementById('countrySearch');
const dropNoRes   = document.getElementById('dropdownNoResults');
const triggerFlag = document.getElementById('triggerFlag');
const triggerName = document.getElementById('triggerName');

function setTriggerDisplay(c) {
  triggerFlag.src = getFlagPath(c.code);
  triggerFlag.alt = c.name;
  triggerName.textContent = c.name;
}

function buildDropdownList(filter) {
  const fl = (filter || '').toLowerCase();
  const list = fl ? COUNTRIES.filter(c => c.name.toLowerCase().includes(fl)) : COUNTRIES;
  dropList.innerHTML = '';
  if (!list.length) { dropNoRes.style.display = 'block'; return; }
  dropNoRes.style.display = 'none';
  list.forEach(c => {
    const item = document.createElement('div');
    item.className = 'dropdown-item' + (c === selectedCountry ? ' selected' : '');
    item.innerHTML =
      '<img class="item-flag" src="' + getFlagPath(c.code) + '" alt="' + c.name + '">' +
      '<span>' + c.name + '</span>' +
      '<span class="item-check">✔</span>';
    item.addEventListener('click', () => {
      selectedCountry = c;
      setTriggerDisplay(c);
      document.querySelectorAll('.dropdown-item').forEach(el => el.classList.remove('selected'));
      item.classList.add('selected');
      closeDropdown();
    });
    dropList.appendChild(item);
  });
}

function openDropdown() {
  dropMenu.classList.add('open');
  trigger.classList.add('open');
  dropSearch.value = '';
  buildDropdownList('');
  setTimeout(() => {
    const sel = dropList.querySelector('.selected');
    if (sel) sel.scrollIntoView({ block: 'nearest' });
  }, 50);
}

function closeDropdown() {
  dropMenu.classList.remove('open');
  trigger.classList.remove('open');
}

setTriggerDisplay(selectedCountry);
buildDropdownList('');
trigger.addEventListener('click', e => {
  e.stopPropagation();
  dropMenu.classList.contains('open') ? closeDropdown() : openDropdown();
});
dropSearch.addEventListener('input', e => buildDropdownList(e.target.value));
document.addEventListener('click', e => {
  if (!document.getElementById('countryDropdownWrap').contains(e.target)) closeDropdown();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDropdown(); });

/* ── TUTORIAL ───────────────────────────────────────────────── */
const TUTORIAL_KEY = 'cball_tut_v2';
document.getElementById('playBtn').addEventListener('click', () => {
  if (!localStorage.getItem(TUTORIAL_KEY)) {
    document.getElementById('menu').style.display = 'none';
    document.getElementById('tutorial').style.display = 'flex';
  } else {
    startGame();
  }
});
document.getElementById('tutSkipBtn').addEventListener('click', () => {
  localStorage.setItem(TUTORIAL_KEY, '1');
  document.getElementById('tutorial').style.display = 'none';
  startGame();
});

/* ── MENU PARTICLES ─────────────────────────────────────────── */
(function() {
  const cont = document.getElementById('menuParticles');
  const count = 15; // Reduced from 30 for low-end device performance
  let cssText = '';
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    const s = Math.random() * 6 + 2;
    const tx = (Math.random() * 80 - 40).toFixed(0);
    const dur = (Math.random() * 8 + 6).toFixed(1);
    const del = (Math.random() * -10).toFixed(1);
    Object.assign(el.style, {
      position: 'absolute', width: s + 'px', height: s + 'px', borderRadius: '50%',
      background: 'rgba(0,245,255,' + (Math.random() * 0.4 + 0.1) + ')',
      left: Math.random() * 100 + '%', top: Math.random() * 100 + '%',
      animation: 'fp' + i + ' ' + dur + 's ' + del + 's linear infinite',
    });
    cont.appendChild(el);
    cssText += '@keyframes fp' + i + '{0%,100%{transform:translate(0,0) scale(1);opacity:.6}50%{transform:translate(' + tx + 'px,-60px) scale(1.3);opacity:1}}';
  }
  // Single <style> injection instead of 30 separate ones
  const st = document.createElement('style');
  st.textContent = cssText;
  document.head.appendChild(st);
})();

/* ══════════════════════════════════════════════════════════════
   GAME ENGINE
══════════════════════════════════════════════════════════════ */
const MAP_W = 3000, MAP_H = 3000;
const FOOD_COUNT = 500;
const BOOST_DRAIN = 0.18, BOOST_REGEN = 0.04, BOOST_MIN_SCORE = 10;

let canvas, ctx, minimapCanvas, mmCtx;
let player, bots, foods;
let camera = { x: 0, y: 0 };
let mouse  = { x: 0, y: 0 };
let keys   = { shift: false, mobileBoost: false };
let boostEnergy = 1.0;
let running = false, animId = null;
let deathCount = 0;
let lastNearMiss = 0;
let socket = null;
let socketReady = false;
let mySocketId = null;
let leaderboardData = [];
let cachedBalls = new Map();
let pendingJoinProfile = null;
let playerRank = 99;

// ── PERFORMANCE GLOBALS ─────────────────────────────────────
let _frameCount = 0;
let _vpLeft = 0, _vpRight = 0, _vpTop = 0, _vpBottom = 0;
let _lastBoostSound = 0;
const _lightenCache = new Map();

const PB_KEY = 'cball_pb_v1';
let personalBest = parseInt(localStorage.getItem(PB_KEY) || '0');
let newHighScore = false;

function checkPersonalBest(score) {
  if (score > personalBest) {
    personalBest = score;
    localStorage.setItem(PB_KEY, personalBest);
    return true;
  }
  return false;
}

function triggerScreenShake() {
  document.body.classList.remove('shake');
  void document.body.offsetWidth;
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 350);
}

function spawnKillFloat(text, dominated) {
  const el = document.createElement('div');
  el.className = 'kill-float' + (dominated ? ' dominated' : '');
  el.textContent = text;
  el.style.left = (30 + Math.random() * 40) + 'vw';
  el.style.top  = (30 + Math.random() * 25) + 'vh';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

const dangerVignette = document.getElementById('dangerVignette');
let _vignetteActive = false;
let _heartbeatInterval = null;
let _lastHeartbeat = 0;

function setDangerVignette(on) {
  if (on === _vignetteActive) return;
  _vignetteActive = on;
  if (on) {
    dangerVignette.classList.add('active', 'pulse');
    if (!_heartbeatInterval) {
      _heartbeatInterval = setInterval(() => {
        if (!_vignetteActive) {
          clearInterval(_heartbeatInterval);
          _heartbeatInterval = null;
          return;
        }
        const now = Date.now();
        if (now - _lastHeartbeat > 600) {
          SFX.play('heartbeat');
          _lastHeartbeat = now;
        }
      }, 620);
    }
  } else {
    dangerVignette.classList.remove('active', 'pulse');
    if (_heartbeatInterval) {
      clearInterval(_heartbeatInterval);
      _heartbeatInterval = null;
    }
  }
}

const lbNotif = document.getElementById('lbNotif');
let _lbRank = 99;
let _lbNotifTimeout = null;

function showLbNotif(msg, cls) {
  const el = document.createElement('div');
  el.className = 'lb-notif-msg ' + cls;
  el.textContent = msg;
  lbNotif.innerHTML = '';
  lbNotif.appendChild(el);
  clearTimeout(_lbNotifTimeout);
  _lbNotifTimeout = setTimeout(() => { lbNotif.innerHTML = ''; }, 3200);
}

function checkLeaderboardRank(rank) {
  if (rank < _lbRank) {
    if (rank <= 3 && _lbRank > 3) showLbNotif('TOP 3 PLAYER', 'top3');
    else if (rank <= 10 && _lbRank > 10) showLbNotif('You entered Top 10!', 'top10');
  }
  _lbRank = rank;
}

const eventFeed = document.getElementById('eventFeed');
let _lastFeedTime = 0;

function showFeedMsg(html) {
  const now = Date.now();
  if (now - _lastFeedTime < 2500) return;
  _lastFeedTime = now;
  const el = document.createElement('div');
  el.className = 'feed-msg';
  el.innerHTML = html;
  eventFeed.appendChild(el);
  setTimeout(() => el.remove(), 4200);
  while (eventFeed.children.length > 3) eventFeed.removeChild(eventFeed.firstChild);
}

function showHighScoreNotif() {
  const el = document.createElement('div');
  el.id = 'highScoreNotif';
  el.innerHTML = '<div class="hs-label">NEW HIGH SCORE!</div>';
  document.body.appendChild(el);
  document.querySelector('.score-val').classList.add('glow');
  setTimeout(() => { el.remove(); }, 2600);
}

let _comebackActive = false;
let _comebackEnd = 0;

function activateComebackBoost() {
  _comebackActive = true;
  _comebackEnd = Date.now() + 3000;
  SFX.play('comebackBoost');
  const el = document.createElement('div');
  el.id = 'comebackBadge';
  el.innerHTML = '<div class="cb-label">SPEED BOOST!</div>';
  document.body.appendChild(el);
  setTimeout(() => { el.remove(); _comebackActive = false; }, 3100);
}

let sessionKills = 0;
let sessionStart = 0;
let killerName = '';

function startGame() {
  const nameVal = document.getElementById('playerNameInput').value.trim() || 'Player';
  ['menu', 'tutorial', 'gameOver'].forEach(id => document.getElementById(id).style.display = 'none');
  document.getElementById('gameCanvas').style.display = 'block';
  document.getElementById('hud').style.display = 'block';
  document.getElementById('hudName').textContent = nameVal;

  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  minimapCanvas = document.getElementById('minimapCanvas');
  mmCtx = minimapCanvas.getContext('2d');
  resizeCanvas();

  player = null;
  bots = [];
  foods = [];
  leaderboardData = [];
  playerRank = 99;
  cachedBalls = new Map();
  pendingJoinProfile = { name: nameVal, code: selectedCountry.code, color: selectedCountry.color };

  mouse.x = canvas.width / 2;
  mouse.y = canvas.height / 2;
  boostEnergy = 1.0;
  running = true;
  camera.x = MAP_W / 2;
  camera.y = MAP_H / 2;

  sessionKills = 0;
  sessionStart = Date.now();
  killerName = '';
  newHighScore = false;
  _lbRank = 99;
  lbNotif.innerHTML = '';
  eventFeed.innerHTML = '';
  setDangerVignette(false);
  document.querySelector('.score-val')?.classList.remove('glow');

  if (deathCount > 0) activateComebackBoost();

  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  joystickWrap.style.display = isTouch ? 'block' : 'none';
  document.getElementById('mobileBoostBtn').style.display = isTouch ? 'flex' : 'none';
  setTimeout(initJoySize, 60);

  connectToServer();
  CG.gameplayStart();
  if (animId) cancelAnimationFrame(animId);
  gameLoop();
}

class Ball {
  constructor({ x, y, score, name, code, color, isPlayer }) {
    this.x = x;
    this.y = y;
    this.targetX = x;     // server-authoritative target (interpolated toward each frame)
    this.targetY = y;
    this.score = score;
    this.targetScore = score;
    this.name = name;
    this.flag = code;
    this.color = color;
    this.isPlayer = isPlayer;
    this.dead = false;
    this.flagImg = getFlagImage(code);
    this._eatAnim = 0;
  }

  get radius() { return Math.sqrt(this.score) * 3.5 + 8; }

  update() {
    if (this._eatAnim > 0) this._eatAnim -= 0.08;
    // Smoothly interpolate toward server position each frame
    // isPlayer gets a snappier factor (0.25) so controls feel instant
    const lf = this.isPlayer ? 0.25 : 0.18;
    this.x += (this.targetX - this.x) * lf;
    this.y += (this.targetY - this.y) * lf;
    // Smoothly grow/shrink radius too
    this.score += (this.targetScore - this.score) * 0.15;
  }

  draw() {
    // Viewport culling – skip entirely if off-screen
    const R = this.radius;
    if (this.x + R < _vpLeft || this.x - R > _vpRight ||
        this.y + R < _vpTop  || this.y - R > _vpBottom) return;

    const drawR = R + (this._eatAnim > 0 ? Math.sin(this._eatAnim * Math.PI) * 3 : 0);
    ctx.save();
    ctx.shadowColor = this.isPlayer ? '#00f5ff' : this.color;
    ctx.shadowBlur  = this.isPlayer ? 14 : 8;  // Reduced from 26/15 – major GPU win
    ctx.beginPath();
    ctx.arc(this.x, this.y, drawR, 0, Math.PI * 2);
    const gr = ctx.createRadialGradient(this.x - drawR * 0.3, this.y - drawR * 0.3, drawR * 0.1, this.x, this.y, drawR);
    gr.addColorStop(0, lighten(this.color, 60));
    gr.addColorStop(1, this.color);
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.strokeStyle = this.isPlayer ? '#00f5ff' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = this.isPlayer ? 3 : 1.5;
    ctx.stroke();
    ctx.restore();

    if (this.flagImg && this.flagImg.complete && this.flagImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, drawR - 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(this.flagImg, this.x - drawR, this.y - drawR, drawR * 2, drawR * 2);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, drawR, 0, Math.PI * 2);
      ctx.strokeStyle = this.isPlayer ? '#00f5ff' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = this.isPlayer ? 3 : 1.5;
      ctx.stroke();
      ctx.restore();
    }

    if (drawR > 14) {
      const ns = Math.max(9, Math.min(drawR * 0.35, 16));
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = 'bold ' + ns + 'px Rajdhani,sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillText(this.name, this.x + 1, this.y + drawR * 0.55 + 1);
      ctx.fillStyle = '#fff';
      ctx.fillText(this.name, this.x, this.y + drawR * 0.55);
      ctx.restore();
    }
  }
}

const FOOD_COLORS = ['#ff006e', '#00f5ff', '#39ff14', '#ffff00', '#ff6b35', '#be4bdb', '#f72585'];
class Food {
  constructor() {
    this.x = randInt(10, MAP_W - 10);
    this.y = randInt(10, MAP_H - 10);
    this.r = randInt(4, 8);
    this.color = FOOD_COLORS[randInt(0, FOOD_COLORS.length)];
    this.score = 1 + Math.floor(this.r / 4);
    this.pulse = Math.random() * Math.PI * 2;
  }

  draw() {
    // Culling – skip off-screen food (500 items × shadow was the #1 GPU bottleneck)
    if (this.x < _vpLeft || this.x > _vpRight || this.y < _vpTop || this.y > _vpBottom) return;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}

function triggerKillFlash() {
  const el = document.getElementById('killFlash');
  el.classList.add('active');
  setTimeout(() => el.classList.remove('active'), 120);
}

function updateLeaderboard() {
  checkLeaderboardRank(playerRank || 99);
  document.getElementById('leaderboardList').innerHTML = leaderboardData.map((b, i) =>
    '<div class="lb-entry ' + (b.isPlayer ? 'is-player' : '') + '">' +
    '<span class="lb-rank">#' + (i + 1) + '</span>' +
    '<img class="lb-flag-img" src="' + getFlagPath(b.flag) + '" alt="' + b.name + '">' +
    '<span class="lb-name">' + b.name + '</span>' +
    '<span class="lb-score">' + Math.floor(b.score) + '</span>' +
    '</div>'
  ).join('');
  document.getElementById('hudScore').textContent = player ? Math.floor(player.score) : '0';
  document.getElementById('boostFill').style.width = (boostEnergy * 100) + '%';
}

function drawMinimap() {
  const mW = minimapCanvas.width, mH = minimapCanvas.height;
  const sx = mW / MAP_W, sy = mH / MAP_H;
  mmCtx.clearRect(0, 0, mW, mH);
  mmCtx.fillStyle = 'rgba(0,0,0,0.6)';
  mmCtx.fillRect(0, 0, mW, mH);
  foods.forEach(f => {
    mmCtx.beginPath();
    mmCtx.arc(f.x * sx, f.y * sy, 1, 0, Math.PI * 2);
    mmCtx.fillStyle = f.color;
    mmCtx.fill();
  });
  bots.forEach(b => {
    mmCtx.beginPath();
    mmCtx.arc(b.x * sx, b.y * sy, 3, 0, Math.PI * 2);
    mmCtx.fillStyle = b.color;
    mmCtx.fill();
  });
  if (!player) return;
  mmCtx.beginPath();
  mmCtx.arc(player.x * sx, player.y * sy, 4, 0, Math.PI * 2);
  mmCtx.fillStyle = '#00f5ff';
  mmCtx.fill();
  mmCtx.strokeStyle = '#fff';
  mmCtx.lineWidth = 1;
  mmCtx.stroke();
  const vx = (camera.x - canvas.width / 2) * sx, vy = (camera.y - canvas.height / 2) * sy;
  mmCtx.strokeStyle = 'rgba(0,245,255,0.5)';
  mmCtx.lineWidth = 1;
  mmCtx.strokeRect(vx, vy, canvas.width * sx, canvas.height * sy);
}

function updateCamera() {
  if (!player) return;
  camera.x += (player.x - camera.x) * 0.1;
  camera.y += (player.y - camera.y) * 0.1;
}

function drawBackground() {
  const ox = -(camera.x - canvas.width / 2) % 60, oy = -(camera.y - canvas.height / 2) % 60;
  // Batch all grid lines into a single path – huge CPU win vs individual stroke() calls
  ctx.strokeStyle = 'rgba(0,245,255,0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ox; x < canvas.width + 60; x += 60) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
  }
  for (let y = oy; y < canvas.height + 60; y += 60) {
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
  }
  ctx.stroke();
  const bx = -(camera.x - canvas.width / 2), by = -(camera.y - canvas.height / 2);
  ctx.strokeStyle = 'rgba(255,0,110,0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, MAP_W, MAP_H);
}

function gameLoop() {
  if (!running) return;
  animId = requestAnimationFrame(gameLoop);
  _frameCount++;

  // Update world-space viewport bounds for culling each frame
  _vpLeft   = camera.x - canvas.width  * 0.5 - 60;
  _vpRight  = camera.x + canvas.width  * 0.5 + 60;
  _vpTop    = camera.y - canvas.height * 0.5 - 60;
  _vpBottom = camera.y + canvas.height * 0.5 + 60;

  sendInputToServer();
  ctx.fillStyle = '#050a0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(canvas.width / 2 - camera.x, canvas.height / 2 - camera.y);
  drawBackground();
  // Disable shadow before food pass – food shadow was the #1 GPU cost
  ctx.shadowBlur = 0;
  // Draw food inline since foods are now plain server objects (no draw() method)
  for (const f of foods) {
    if (f.x < _vpLeft || f.x > _vpRight || f.y < _vpTop || f.y > _vpBottom) continue;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fillStyle = f.color;
    ctx.fill();
  }
  bots.forEach(b => { b.update(); b.draw(); });
  if (player) { player.update(); player.draw(); }
  ctx.restore();
  updateCamera();

  // Throttle heavy DOM updates: leaderboard every 3rd frame, minimap every 4th
  if (_frameCount % 3 === 0) updateLeaderboard();
  if (_frameCount % 4 === 0) drawMinimap();

  const anyNearThreat = player && bots.some(b =>
    b.radius > player.radius * 1.05 && dist2(player, b) < (player.radius + b.radius * 1.6) ** 2
  );
  if (!anyNearThreat && _vignetteActive) setDangerVignette(false);

  if (player && !newHighScore && player.score > personalBest + 5) {
    newHighScore = checkPersonalBest(Math.floor(player.score));
    if (newHighScore) showHighScoreNotif();
  }
}

async function endGame(reason) {
  running = false;
  SFX.play('death');
  CG.gameplayStop();
  setDangerVignette(false);
  deathCount++;

  const finalScore = reason?.finalScore ?? Math.floor(player ? player.score : 0);
  const survived = Math.floor((Date.now() - sessionStart) / 1000);
  const survivedStr = survived >= 60 ? Math.floor(survived / 60) + 'm ' + (survived % 60) + 's' : survived + 's';
  checkPersonalBest(finalScore);

  const rank = reason?.rank || playerRank || 99;
  let msg = '';
  if (rank <= 3) msg = 'So close to the top!';
  else if (rank <= 6) msg = 'Almost had it... Try again!';
  else if (finalScore < 50) msg = 'You will do better next time!';
  else msg = 'Keep going - you are improving!';

  killerName = reason?.killerName || killerName;
  document.getElementById('finalScore').textContent = finalScore;
  document.getElementById('goKills').textContent = sessionKills;
  document.getElementById('goTime').textContent = survivedStr;
  document.getElementById('goBest').textContent = personalBest;
  document.getElementById('goMessage').textContent = msg;
  document.getElementById('goKiller').innerHTML = killerName
    ? 'Eliminated by <strong>' + killerName + '</strong>'
    : '';

  if (deathCount % 3 === 0) await CG.showAd('midgame');
  document.getElementById('gameOver').style.display = 'flex';
  document.getElementById('hud').style.display = 'none';
}

document.getElementById('restartBtn').addEventListener('click', () => {
  document.getElementById('gameOver').style.display = 'none';
  startGame();
});

document.getElementById('menuBtn').addEventListener('click', () => {
  running = false;
  CG.gameplayStop();
  if (socket) socket.emit('leaveGame');
  document.getElementById('gameOver').style.display = 'none';
  document.getElementById('gameCanvas').style.display = 'none';
  document.getElementById('hud').style.display = 'none';
  joystickWrap.style.display = 'none';
  document.getElementById('mobileBoostBtn').style.display = 'none';
  document.getElementById('menu').style.display = 'flex';
});

window.addEventListener('keydown', e => {
  if (e.key === 'Shift') keys.shift = true;
  if (['ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
});
window.addEventListener('keyup', e => { if (e.key === 'Shift') keys.shift = false; });
window.addEventListener('wheel', e => e.preventDefault(), { passive: false });
window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });

const joystickWrap = document.getElementById('joystickWrap');
const joystickKnob = document.getElementById('joystickKnob');
let joyActive = false, joyId = null, joyOx = 0, joyOy = 0, JOY_R = 55;

function initJoySize() {
  const r = joystickWrap.getBoundingClientRect();
  JOY_R = r.width / 2 || 55;
}

joystickWrap.addEventListener('touchstart', e => {
  e.preventDefault();
  e.stopPropagation();
  const t = e.changedTouches[0];
  const r = joystickWrap.getBoundingClientRect();
  JOY_R = r.width / 2 || 55;
  joyOx = r.left + r.width / 2;
  joyOy = r.top + r.height / 2;
  joyActive = true;
  joyId = t.identifier;
}, { passive: false });

window.addEventListener('touchmove', e => {
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (joyActive && t.identifier === joyId) {
      let dx = t.clientX - joyOx, dy = t.clientY - joyOy;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > JOY_R) {
        dx = dx / len * JOY_R;
        dy = dy / len * JOY_R;
      }
      joystickKnob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      if (canvas) {
        mouse.x = canvas.width / 2 + dx * 7;
        mouse.y = canvas.height / 2 + dy * 7;
      }
    }
  }
}, { passive: false });

function onJoyEnd(e) {
  for (let i = 0; i < e.changedTouches.length; i++) {
    if (e.changedTouches[i].identifier === joyId) {
      joyActive = false;
      joyId = null;
      joystickKnob.style.transform = 'translate(-50%, -50%)';
      if (canvas) {
        mouse.x = canvas.width / 2;
        mouse.y = canvas.height / 2;
      }
    }
  }
}
window.addEventListener('touchend', onJoyEnd);
window.addEventListener('touchcancel', onJoyEnd);

const mboost = document.getElementById('mobileBoostBtn');
mboost.addEventListener('touchstart', e => { e.preventDefault(); keys.mobileBoost = true; mboost.classList.add('active'); }, { passive: false });
mboost.addEventListener('touchend', e => { e.preventDefault(); keys.mobileBoost = false; mboost.classList.remove('active'); }, { passive: false });
mboost.addEventListener('touchcancel', () => { keys.mobileBoost = false; mboost.classList.remove('active'); });

function resizeCanvas() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const mm = document.querySelector('.hud-minimap');
  if (mm && minimapCanvas) {
    minimapCanvas.width = mm.offsetWidth;
    minimapCanvas.height = mm.offsetHeight;
  }
}
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => { setTimeout(resizeCanvas, 200); });

function randInt(min, max) { return Math.floor(Math.random() * (max - min)) + min; }
function dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }
function lighten(hex, amt) {
  const key = hex + amt;
  if (_lightenCache.has(key)) return _lightenCache.get(key);
  let r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  const result = 'rgb(' + Math.min(255, r + amt) + ',' + Math.min(255, g + amt) + ',' + Math.min(255, b + amt) + ')';
  _lightenCache.set(key, result);
  return result;
}

function connectToServer() {
  if (!socket) {
    // The server owns movement/collisions; the client only sends input and renders snapshots.
    socket = io();

    socket.on('connect', () => {
      socketReady = true;
      mySocketId = socket.id;
      if (pendingJoinProfile) socket.emit('joinGame', pendingJoinProfile);
    });

    socket.on('disconnect', () => {
      socketReady = false;
      mySocketId = null;
    });

    socket.on('joined', payload => {
      mySocketId = payload.id;
    });

    socket.on('state', state => {
      applyServerState(state);
    });

    socket.on('feed', payload => {
      showFeedMsg(payload.html);
    });

    socket.on('kill', payload => {
      sessionKills++;
      SFX.play('kill');
      SFX.play('eatBig');
      SFX.play('fanfare');
      triggerKillFlash();
      triggerScreenShake();
      const dominated = payload.victimScore > (player ? player.score * 0.7 : 0);
      spawnKillFloat(dominated ? 'DOMINATED!' : '+1 KILL', dominated);
      CG.happytime();
    });

    socket.on('gameOver', payload => {
      killerName = payload.killerName || '';
      endGame(payload);
    });
  }

  if (socket.connected && pendingJoinProfile) {
    socket.emit('joinGame', pendingJoinProfile);
  }
}

function applyServerState(state) {
  // Rebuild the visible world from the latest authoritative snapshot.
  // Use raw server food data directly — no need to allocate Food instances every tick
  // Food.draw() only reads x, y, r, color which plain objects already have
  foods = state.foods;

  const nextCache = new Map();
  const nextBots = [];
  let nextPlayer = null;

  state.players.forEach(remotePlayer => {
    let ball = cachedBalls.get(remotePlayer.id);
    const isLocalPlayer = remotePlayer.id === mySocketId;

    if (!ball) {
      ball = new Ball({
        x: remotePlayer.x,
        y: remotePlayer.y,
        score: remotePlayer.score,
        name: remotePlayer.name,
        code: remotePlayer.flag,
        color: remotePlayer.color,
        isPlayer: isLocalPlayer
      });
    }

    // Trigger eat animation when server confirms score increased
    if (remotePlayer.score > ball.targetScore) {
      ball._eatAnim = 1;
      if (isLocalPlayer) SFX.play('eat');
    }

    // Set interpolation targets — do NOT set x/y directly (that causes the snap/glitch)
    ball.targetX = remotePlayer.x;
    ball.targetY = remotePlayer.y;
    ball.targetScore = remotePlayer.score;
    ball.name = remotePlayer.name;
    ball.flag = remotePlayer.flag;
    ball.color = remotePlayer.color;
    ball.isPlayer = isLocalPlayer;
    ball.dead = false;
    ball.flagImg = getFlagImage(remotePlayer.flag);

    if (isLocalPlayer) {
      nextPlayer = ball;
      boostEnergy = remotePlayer.boostEnergy;
    } else {
      nextBots.push(ball);
    }

    nextCache.set(remotePlayer.id, ball);
  });

  cachedBalls = nextCache;
  player = nextPlayer;
  bots = nextBots;

  leaderboardData = state.leaderboard.map(entry => ({
    id: entry.id,
    name: entry.name,
    score: entry.score,
    flag: entry.flag,
    isPlayer: entry.id === mySocketId
  }));

  const orderedPlayers = state.players.slice().sort((a, b) => b.score - a.score);
  const rankIndex = orderedPlayers.findIndex(entry => entry.id === mySocketId);
  playerRank = rankIndex >= 0 ? rankIndex + 1 : 99;

  if (player) {
    const danger = bots.some(ball =>
      ball.radius > player.radius * 1.05 && dist2(player, ball) < (player.radius + ball.radius * 1.6) ** 2
    );

    if (danger) {
      setDangerVignette(true);
      const now = Date.now();
      if (now - lastNearMiss > 1500) {
        SFX.play('nearMiss');
        lastNearMiss = now;
      }
    }
  }
}

function sendInputToServer() {
  if (!socketReady || !running || !player || !canvas) return;

  const worldX = mouse.x + camera.x - canvas.width / 2;
  const worldY = mouse.y + camera.y - canvas.height / 2;
  const dx = worldX - player.x;
  const dy = worldY - player.y;
  const distance = Math.hypot(dx, dy);

  // Proper debounce timer instead of unreliable Date.now() % 250 modulo hack
  const _now = Date.now();
  if ((keys.shift || keys.mobileBoost) && _now - _lastBoostSound > 250) {
    SFX.play('boost');
    _lastBoostSound = _now;
  }

  socket.emit('playerInput', {
    dx: distance > 5 ? dx / distance : 0,
    dy: distance > 5 ? dy / distance : 0,
    boost: keys.shift || keys.mobileBoost
  });
}
