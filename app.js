/* Mata djuren — vem äter vad i gläntan?
   Ett djur i taget kommer hungrigt in i gläntan, och i korgen längst ner ligger tre saker.
   Barnet drar (eller trycker) maten till djuret. Rätt mat: djuret tuggar, låter och blir mätt —
   en stjärna. Fel mat: ett vänligt nej, saken tillbaka i korgen, och efter två försök lyser rätt
   sak svagt. Ingen förlust, ingen tidspress, inga minuspoäng.
   Tränar: kunskap om djur och deras mat (Lgr22: djur och växter i närmiljön), ordförråd
   (djur- och matnamn), orsak–verkan och finmotorik i ett drag.
   Figuren är Kotten (kotten.js). Allt ritas i canvas, inget CDN, ingen text att läsa. */
'use strict';

/* Skolappars kodsnutt: rapportera omgångar */
function skolStart() { try { window.skolappar?.event('round_start'); } catch (e) {} }
function skolKlar(pct) { try { window.skolappar?.event('round_done', Math.max(0, Math.min(100, Math.round(pct)))); } catch (e) {} }
function skolNiva(n) { try { window.skolappar?.event('level', Math.max(1, Math.min(50, Math.round(n)))); } catch (e) {} }

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

/* ---------------- färger ---------------- */
const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3',
  sky1: '#fdf4e6', sky2: '#f7e0be',
  grass: '#c6d9a5', grassD: '#a4bd7f', grassL: '#dbe8be',
  tree: '#93b16d', treeD: '#6f8f4f', trunk: '#a9793f',
  leaf: '#d98b45', leafD: '#b4642c', berry: '#c94b48',
  wood: '#c39a63', woodD: '#9a7038',
  star: '#f7c948', starD: '#dfa616',
  bud: '#f3ddb4'
};

/* ---------------- djur och mat ---------------- */
const MAT = {
  morot: { namn: 'Morot', farg: '#e8892f' },
  not: { namn: 'Nöt', farg: '#a9784a' },
  honung: { namn: 'Honung', farg: '#e0a72f' },
  apple: { namn: 'Äpple', farg: '#d8544c' },
  mask: { namn: 'Mask', farg: '#e08fa6' },
  fisk: { namn: 'Fisk', farg: '#5aa2cf' }
};

/* namn = bestämd form (rösten säger "haren", "björnen"), mun = munnens plats i enheter av
   djurets bredd räknat från fötterna (dx åt höger, dy uppåt som negativt) */
const DJUR = {
  hare: { namn: 'Haren', mat: 'morot', mun: [0.22, -0.72], fur: '#cbb59a', furD: '#a8916f', belly: '#f5ebdb' },
  ekorre: { namn: 'Ekorren', mat: 'not', mun: [0.19, -0.68], fur: '#cf8442', furD: '#a8632b', belly: '#f4dcbd' },
  igelkott: { namn: 'Igelkotten', mat: 'apple', mun: [0.34, -0.25], fur: '#93714f', furD: '#6d5138', belly: '#e0cbaa' },
  fagel: { namn: 'Fågeln', mat: 'mask', mun: [0.34, -0.78], fur: '#6ba7b0', furD: '#4a8189', belly: '#eaf4f1' },
  raven: { namn: 'Räven', mat: 'fisk', mun: [0.38, -0.60], fur: '#e08b4a', furD: '#c0662c', belly: '#f8ece0' },
  bjorn: { namn: 'Björnen', mat: 'honung', mun: [0.00, -0.76], fur: '#9c6c3e', furD: '#7a4f28', belly: '#e3cba6' }
};

/* sex rundor: ett djur och tre saker i korgen — rätt mat först */
const RUNDOR = [
  { d: 'hare', val: ['morot', 'fisk', 'not'] },
  { d: 'ekorre', val: ['not', 'morot', 'honung'] },
  { d: 'igelkott', val: ['apple', 'not', 'mask'] },
  { d: 'fagel', val: ['mask', 'apple', 'fisk'] },
  { d: 'raven', val: ['fisk', 'mask', 'apple'] },
  { d: 'bjorn', val: ['honung', 'fisk', 'not'] }
];
const ANTAL = RUNDOR.length;

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1;
const L = {};
const G = {
  screen: 'intro', phase: 'leta', runda: 0, stjarnor: 0,
  vald: null, drag: null, chips: [], feed: null, fel: 0,
  wrongId: null, wrongT: 0, bubble: null, happy: false,
  free: null, freeT: 0, pop: -9, t: 0, until: 0, skaka: 0
};

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function runda() { return RUNDOR[Math.min(G.runda, ANTAL - 1)]; }
function djurNu() { return DJUR[runda().d]; }

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.titleFs = clamp(Math.min(W * 0.058, 34), 19, 34);
  L.qFs = clamp(Math.min(W * 0.042, 25), 14, 25);
  L.starR = clamp(Math.min(W, H) * 0.013, 6, 11);
  L.titleY = Math.max(L.titleFs * 1.05, L.starR * 3.8 + 10, H * 0.046);
  L.qY = L.titleY + L.qFs * 1.95;
  L.floorY = H * (L.portrait ? 0.605 : 0.655);
  L.aw = Math.min(W * 0.38, H * (L.portrait ? 0.235 : 0.285));
  L.animalX = W * (L.portrait ? 0.53 : 0.55);
  L.kottenW = L.aw * 0.72;
  L.kottenX = Math.max(L.kottenW * 0.55 + 10, L.animalX - (L.aw * 0.50 + L.kottenW * 0.5 + L.aw * 0.24));
  L.charTop = L.floorY - L.aw * 1.60;
  L.capY = Math.max(L.qY + L.qFs * 1.5, L.charTop - L.aw * 0.26);
  L.btnY = H * (L.portrait ? 0.795 : 0.815);
  L.chipR = Math.min((W * 0.94) / (3 * 2.5), H * 0.098, 84);
  L.lblFs = clamp(L.chipR * 0.30, 12, 18);
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function elR(x, y, rx, ry, rot, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs, bold) {
  ctx.font = (bold === false ? '' : 'bold ') + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif';
}
function mw(str, fs, bold) { setFont(fs, bold); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align, bold) {
  setFont(fs, bold);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function starP(x, y, r, fill, stroke) {
  starPath(x, y, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, r * 0.16); ctx.stroke(); }
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.08, 'sine', 0.03),
  ratt: () => { [784, 1047, 1319].forEach((f, i) => tone(f, 0.15, 'triangle', 0.05, i * 0.06)); },
  fel: () => { tone(420, 0.13, 'sine', 0.03, 0, 320); tone(320, 0.15, 'sine', 0.024, 0.12, 240); },
  tugg: () => { [0, 0.13, 0.26, 0.39].forEach(d => tone(300, 0.07, 'square', 0.018, d, 210)); },
  win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.12)); }
};
/* varje djur har sitt eget läte — mest för att djuret ska kännas levande, inte för att testas */
const LATEN = {
  hare: () => { tone(1150, 0.10, 'sine', 0.045); tone(1450, 0.09, 'sine', 0.035, 0.11); },
  ekorre: () => { [0, 0.08, 0.16, 0.24].forEach(d => tone(1750, 0.05, 'square', 0.024, d)); },
  igelkott: () => { tone(300, 0.16, 'triangle', 0.03, 0, 180); tone(250, 0.18, 'triangle', 0.026, 0.2, 140); },
  fagel: () => { [2150, 2650, 2300].forEach((f, i) => tone(f, 0.09, 'sine', 0.03, i * 0.12)); },
  raven: () => { tone(700, 0.12, 'sawtooth', 0.026, 0, 420); tone(620, 0.13, 'sawtooth', 0.024, 0.15, 380); },
  bjorn: () => { tone(130, 0.45, 'sawtooth', 0.04, 0, 95); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}
function say(str, sec) { G.bubble = { text: str, t: sec || 1.8 }; }

/* ---------------- gläntan ---------------- */
function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.sky1); g.addColorStop(1, COL.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  /* solen hålls utanför Kottens 80×80-ruta uppe till vänster */
  const sx = Math.max(W * 0.12, 88 + Math.min(W, H) * 0.06), sy = H * 0.09, sr = Math.min(W, H) * 0.06;
  ctx.save(); ctx.globalAlpha = 0.45;
  el(sx, sy, sr * 1.5, sr * 1.5, '#fbe6b4');
  ctx.restore();
  el(sx, sy, sr, sr, '#f7d47a');
}

function drawTree(x, baseY, h, seed, hst) {
  const w = h * 0.52;
  ctx.fillStyle = COL.trunk;
  rr(x - w * 0.09, baseY - h * 0.44, w * 0.18, h * 0.44, w * 0.07); ctx.fill();
  const green = hst ? COL.treeD : COL.leafD;
  const light = hst ? COL.tree : COL.leaf;
  ctx.fillStyle = green;
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(seed + i) * w * 0.05, baseY - h * (0.30 + t * 0.24),
      w * (1 - t * 0.42) * 0.55, h * 0.44 * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = light;
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    ctx.beginPath();
    ctx.ellipse(x - w * 0.05 + Math.sin(seed + i) * w * 0.06, baseY - h * (0.34 + t * 0.24) - h * 0.05,
      w * (0.86 - t * 0.4) * 0.5, h * 0.4 * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround() {
  const fy = L.floorY + L.aw * 0.02;
  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(0, fy);
  ctx.quadraticCurveTo(W * 0.3, fy - H * 0.03, W * 0.55, fy);
  ctx.quadraticCurveTo(W * 0.8, fy + H * 0.028, W, fy - H * 0.012);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COL.grassL;
  ctx.beginPath();
  ctx.moveTo(0, fy + 4);
  ctx.quadraticCurveTo(W * 0.3, fy + 4 - H * 0.03, W * 0.55, fy + 4);
  ctx.quadraticCurveTo(W * 0.8, fy + 4 + H * 0.028, W, fy + 4 - H * 0.012);
  ctx.lineTo(W, fy + 13); ctx.lineTo(0, fy + 13); ctx.closePath();
  ctx.fill();
  const n = Math.round(W / 88);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.35 + Math.sin(i * 2.3) * 0.22) * (W / n);
    const y = fy + H * 0.03 + ((i * 37) % 11) / 11 * (H - fy) * 0.36;
    ctx.strokeStyle = COL.grassD; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + k * 5, y - 7, x + k * 9, y - 13);
      ctx.stroke();
    }
    /* lingon och ett och annat höstlöv i gräset */
    if (i % 3 === 1) {
      el(x + 12, y - 4, 3.4, 3.4, COL.berry);
      el(x + 12, y - 4, 1.2, 1.2, '#f6d9d8');
    } else if (i % 5 === 3) {
      elR(x + 20, y - 3, 7, 4, 0.5, COL.leaf);
    }
  }
}

/* ---------------- ansiktsdelar (delas av alla djur) ---------------- */
function ogon(x, y, gap, r, happy, t) {
  if (happy) {
    ctx.strokeStyle = COL.ink; ctx.lineWidth = Math.max(1.5, r * 0.40); ctx.lineCap = 'round';
    [-1, 1].forEach(s => {
      ctx.beginPath();
      ctx.arc(x + s * gap, y + r * 0.15, r * 0.95, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    });
    return;
  }
  [-1, 1].forEach(s => {
    el(x + s * gap, y, r * 0.62, r * 0.76, COL.ink);
    el(x + s * gap - r * 0.20, y - r * 0.26, r * 0.20, r * 0.20, '#fff');
  });
}
function munnen(x, y, r, chew, happy) {
  if (chew > 0.04) {
    const h = r * (0.20 + 0.62 * chew);
    ctx.beginPath();
    ctx.ellipse(x, y + h * 0.3, r * 0.46, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6b3d33'; ctx.fill();
    el(x, y + h * 0.78, r * 0.24, h * 0.32, '#ea8f86');
    return;
  }
  if (happy) {
    ctx.strokeStyle = COL.ink; ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y - r * 0.18, r * 0.48, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
    return;
  }
  /* hungrig: en liten öppen mun som väntar */
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.08, r * 0.28, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#6b3d33'; ctx.fill();
}
function nos(x, y, r) { el(x, y, r * 0.9, r * 0.7, '#7b4f38'); }

/* ---------------- djuren ---------------- */
/* Alla ritas med fötterna på (x, fy) och bredden w. opt = {chew, happy} */
function drawHare(x, fy, w, c, opt, t) {
  const u = w, che = opt.chew || 0;
  const y = fy + Math.sin(t * 2.3) * u * 0.008 + (opt.happy ? Math.abs(Math.sin(t * 4.5)) * u * 0.03 : 0);
  el(x, fy + u * 0.02, u * 0.34, u * 0.07, 'rgba(80,70,55,.16)');
  el(x - u * 0.22, y - u * 0.13, u * 0.17, u * 0.14, c.furD);
  el(x - u * 0.06, y - u * 0.12, u * 0.15, u * 0.13, c.fur);
  el(x + 0.17 * u, y - u * 0.10, u * 0.10, u * 0.09, c.furD);
  el(x - u * 0.30, y - u * 0.44, u * 0.11, u * 0.11, c.belly);
  el(x, y - u * 0.42, u * 0.30, u * 0.33, c.fur);
  el(x + u * 0.05, y - u * 0.36, u * 0.18, u * 0.21, c.belly);
  /* öron */
  [[-0.22, -0.16], [0.02, 0.10]].forEach(([dx, rot]) => {
    ctx.save();
    ctx.translate(x + u * (0.13 + dx * 0.6), y - u * 0.92);
    ctx.rotate(rot);
    el(0, -u * 0.20, u * 0.075, u * 0.24, c.fur);
    el(0, -u * 0.20, u * 0.040, u * 0.17, c.belly);
    ctx.restore();
  });
  el(x + u * 0.13, y - u * 0.80, u * 0.20, u * 0.195, c.fur);
  el(x + u * 0.20, y - u * 0.74, u * 0.10, u * 0.085, c.belly);
  nos(x + u * 0.24, y - u * 0.80, u * 0.035);
  ogon(x + u * 0.05, y - u * 0.87, u * 0.08, u * 0.045, opt.happy, t);
  munnen(x + u * 0.22, y - u * 0.71, u * 0.075, che, opt.happy);
  ctx.strokeStyle = 'rgba(63,58,52,.35)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  [[-0.02, -0.03], [0, 0], [-0.02, 0.03]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.moveTo(x + u * (0.25 + dx), y - u * 0.76 + u * dy);
    ctx.lineTo(x + u * (0.38 + dx), y - u * 0.78 + u * dy * 1.8); ctx.stroke();
  });
}

function drawEkorre(x, fy, w, c, opt, t) {
  const u = w, che = opt.chew || 0;
  const y = fy + Math.sin(t * 2.5) * u * 0.008 + (opt.happy ? Math.abs(Math.sin(t * 4.8)) * u * 0.035 : 0);
  el(x, fy + u * 0.02, u * 0.30, u * 0.07, 'rgba(80,70,55,.16)');
  /* svansen: en yvig båge bakom kroppen */
  for (let i = 0; i < 7; i++) {
    const p = i / 6;
    const tx = x - u * (0.30 - p * 0.06);
    const ty = y - u * (0.18 + p * 0.78);
    const r = u * (0.155 - p * 0.045);
    el(tx + Math.sin(p * 2.2) * u * 0.05, ty, r, r * 1.1, i % 2 ? c.furD : c.fur);
  }
  el(x - u * 0.14, y - u * 0.16, u * 0.16, u * 0.14, c.furD);
  el(x, y - u * 0.44, u * 0.24, u * 0.30, c.fur);
  el(x + u * 0.06, y - u * 0.40, u * 0.14, u * 0.19, c.belly);
  el(x + u * 0.06, y - u * 0.46, u * 0.07, u * 0.07, c.furD);
  el(x + u * 0.10, y - u * 0.76, u * 0.185, u * 0.175, c.fur);
  /* örontofsar */
  [[-0.10, -0.10], [0.12, 0.16]].forEach(([dx, rot]) => {
    ctx.save();
    ctx.translate(x + u * (0.10 + dx), y - u * 0.88);
    ctx.rotate(rot);
    el(0, -u * 0.09, u * 0.055, u * 0.115, c.furD);
    ctx.restore();
  });
  el(x + u * 0.18, y - u * 0.70, u * 0.085, u * 0.072, c.belly);
  nos(x + u * 0.21, y - u * 0.75, u * 0.030);
  ogon(x + u * 0.04, y - u * 0.81, u * 0.075, u * 0.042, opt.happy, t);
  munnen(x + u * 0.19, y - u * 0.67, u * 0.065, che, opt.happy);
}

function drawIgelkott(x, fy, w, c, opt, t) {
  const u = w, che = opt.chew || 0;
  const y = fy + Math.sin(t * 2.1) * u * 0.006;
  el(x, fy + u * 0.02, u * 0.34, u * 0.07, 'rgba(80,70,55,.16)');
  el(x - u * 0.16, y - u * 0.06, u * 0.11, u * 0.06, c.furD);
  el(x + u * 0.12, y - u * 0.06, u * 0.11, u * 0.06, c.furD);
  /* taggarna runt ryggen */
  const cx = x - u * 0.03, cy = y - u * 0.30, rx = u * 0.32, ry = u * 0.27;
  for (let i = 0; i <= 11; i++) {
    const a = Math.PI * 1.02 + (i / 11) * Math.PI * 0.96;
    const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
    const qx = cx + Math.cos(a) * (rx + u * 0.15), qy = cy + Math.sin(a) * (ry + u * 0.16);
    const tx = cx + Math.cos(a + 0.10) * rx * 0.99, ty = cy + Math.sin(a + 0.10) * ry * 0.99;
    const bx = cx + Math.cos(a - 0.10) * rx * 0.99, by = cy + Math.sin(a - 0.10) * ry * 0.99;
    tri([bx, by], [qx, qy], [tx, ty], i % 2 ? c.furD : '#7d6046');
  }
  el(cx, cy, rx, ry, c.fur);
  el(x + u * 0.26, y - u * 0.30, u * 0.13, u * 0.105, c.belly);
  el(x + u * 0.36, y - u * 0.30, u * 0.055, u * 0.05, '#5d4433');
  ogon(x + u * 0.20, y - u * 0.37, u * 0.075, u * 0.038, opt.happy, t);
  munnen(x + u * 0.27, y - u * 0.24, u * 0.055, che, opt.happy);
}

function drawFagel(x, fy, w, c, opt, t) {
  const u = w, che = opt.chew || 0;
  const y = fy + Math.sin(t * 3.0) * u * 0.010 + (opt.happy ? Math.abs(Math.sin(t * 5)) * u * 0.04 : 0);
  el(x, fy + u * 0.02, u * 0.26, u * 0.06, 'rgba(80,70,55,.16)');
  ctx.strokeStyle = '#d98c34'; ctx.lineWidth = Math.max(1.5, u * 0.028); ctx.lineCap = 'round';
  [-1, 1].forEach(s => {
    ctx.beginPath();
    ctx.moveTo(x + s * u * 0.05, y - u * 0.26);
    ctx.lineTo(x + s * u * 0.05, y - u * 0.05);
    ctx.stroke();
  });
  tri([x - u * 0.20, y - u * 0.62], [x - u * 0.46, y - u * 0.78], [x - u * 0.40, y - u * 0.46], c.furD);
  el(x, y - u * 0.52, u * 0.25, u * 0.27, c.fur);
  el(x + u * 0.04, y - u * 0.47, u * 0.15, u * 0.18, c.belly);
  elR(x - u * 0.07, y - u * 0.52, u * 0.14, u * 0.085, -0.35, c.furD);
  el(x + u * 0.14, y - u * 0.80, u * 0.175, u * 0.165, c.fur);
  /* näbben: öppnar sig när fågeln tuggar */
  const gap = u * (0.02 + che * 0.07);
  tri([x + u * 0.26, y - u * 0.84], [x + u * 0.45, y - u * 0.79 + gap], [x + u * 0.26, y - u * 0.78 + gap], '#f0a340');
  tri([x + u * 0.26, y - u * 0.78 - gap * 0.6], [x + u * 0.42, y - u * 0.77 - gap * 0.6], [x + u * 0.26, y - u * 0.72 - gap], '#dc8c2c');
  ogon(x + u * 0.09, y - u * 0.85, u * 0.07, u * 0.040, opt.happy, t);
}

function drawRav(x, fy, w, c, opt, t) {
  const u = w, che = opt.chew || 0;
  const y = fy + Math.sin(t * 2.4) * u * 0.008 + (opt.happy ? Math.abs(Math.sin(t * 4.6)) * u * 0.03 : 0);
  el(x, fy + u * 0.02, u * 0.38, u * 0.07, 'rgba(80,70,55,.16)');
  /* svans med vit spets */
  const tx = x - u * 0.40, ty = y - u * 0.42;
  elR(tx - u * 0.04, ty + u * 0.02, u * 0.20, u * 0.12, -0.55, c.furD);
  elR(tx - u * 0.24, ty - u * 0.08, u * 0.10, u * 0.09, -0.55, c.belly);
  ctx.strokeStyle = c.furD; ctx.lineWidth = Math.max(2, u * 0.07); ctx.lineCap = 'round';
  [[-0.22, 0.06], [-0.06, 0.06], [0.14, 0.05], [0.26, 0.04]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x + u * dx, y - u * 0.28);
    ctx.lineTo(x + u * (dx + dy * 0.3), y - u * 0.02);
    ctx.stroke();
  });
  el(x, y - u * 0.40, u * 0.34, u * 0.25, c.fur);
  el(x + u * 0.16, y - u * 0.42, u * 0.16, u * 0.18, c.belly);
  el(x + u * 0.20, y - u * 0.68, u * 0.19, u * 0.18, c.fur);
  /* öron */
  tri([x + u * 0.10, y - u * 0.80], [x + u * 0.06, y - u * 1.02], [x + u * 0.26, y - u * 0.86], c.furD);
  tri([x + u * 0.28, y - u * 0.78], [x + u * 0.34, y - u * 0.99], [x + u * 0.40, y - u * 0.78], c.furD);
  /* trynet */
  tri([x + u * 0.28, y - u * 0.74], [x + u * 0.52, y - u * 0.64], [x + u * 0.30, y - u * 0.56], c.belly);
  nos(x + u * 0.50, y - u * 0.66, u * 0.035);
  ogon(x + u * 0.18, y - u * 0.75, u * 0.075, u * 0.040, opt.happy, t);
  munnen(x + u * 0.36, y - u * 0.59, u * 0.055, che, opt.happy);
}

function drawBjorn(x, fy, w, c, opt, t) {
  const u = w, che = opt.chew || 0;
  const y = fy + Math.sin(t * 1.9) * u * 0.010 + (opt.happy ? Math.abs(Math.sin(t * 3.8)) * u * 0.03 : 0);
  el(x, fy + u * 0.02, u * 0.38, u * 0.08, 'rgba(80,70,55,.16)');
  el(x - u * 0.30, y - u * 0.14, u * 0.14, u * 0.10, c.furD);
  el(x + u * 0.30, y - u * 0.14, u * 0.14, u * 0.10, c.furD);
  el(x, y - u * 0.46, u * 0.34, u * 0.36, c.fur);
  el(x, y - u * 0.40, u * 0.22, u * 0.25, c.belly);
  el(x - u * 0.34, y - u * 0.56, u * 0.10, u * 0.16, c.furD);
  el(x + u * 0.34, y - u * 0.56, u * 0.10, u * 0.16, c.furD);
  el(x - u * 0.20, y - u * 1.00, u * 0.095, u * 0.095, c.furD);
  el(x + u * 0.20, y - u * 1.00, u * 0.095, u * 0.095, c.furD);
  el(x - u * 0.20, y - u * 1.00, u * 0.05, u * 0.05, '#c79a6d');
  el(x + u * 0.20, y - u * 1.00, u * 0.05, u * 0.05, '#c79a6d');
  el(x, y - u * 0.86, u * 0.25, u * 0.24, c.fur);
  el(x, y - u * 0.79, u * 0.135, u * 0.105, c.belly);
  nos(x, y - u * 0.855, u * 0.050);
  ogon(x, y - u * 0.94, u * 0.105, u * 0.042, opt.happy, t);
  munnen(x, y - u * 0.755, u * 0.085, che, opt.happy);
}

function drawDjur(id, x, fy, w, opt, t) {
  opt = opt || {};
  const c = DJUR[id];
  if (id === 'hare') drawHare(x, fy, w, c, opt, t);
  else if (id === 'ekorre') drawEkorre(x, fy, w, c, opt, t);
  else if (id === 'igelkott') drawIgelkott(x, fy, w, c, opt, t);
  else if (id === 'fagel') drawFagel(x, fy, w, c, opt, t);
  else if (id === 'raven') drawRav(x, fy, w, c, opt, t);
  else drawBjorn(x, fy, w, c, opt, t);
}

/* ---------------- maten (ritas i en 100×100-ruta kring mitten) ---------------- */
function drawMat(id, x, y, s) {
  ctx.save();
  ctx.translate(x - s / 2, y - s / 2);
  ctx.scale(s / 100, s / 100);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (id === 'morot') {
    tri([36, 26], [64, 26], [50, 88], '#e8892f');
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(43, 38); ctx.lineTo(55, 38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(45, 54); ctx.lineTo(55, 54); ctx.stroke();
    ctx.strokeStyle = '#5f9e46'; ctx.lineWidth = 7;
    [-1, 0, 1].forEach(k => {
      ctx.beginPath();
      ctx.moveTo(50, 28);
      ctx.quadraticCurveTo(50 + k * 12, 14, 50 + k * 22, 8);
      ctx.stroke();
    });
  } else if (id === 'not') {
    el(50, 54, 22, 26, '#cb9a5e');
    el(50, 36, 26, 14, '#8a6038');
    rr(46, 16, 8, 12, 3); ctx.fillStyle = '#7a5330'; ctx.fill();
    el(42, 44, 7, 5, 'rgba(255,255,255,.35)');
  } else if (id === 'honung') {
    rr(24, 26, 52, 16, 7); ctx.fillStyle = '#b87c33'; ctx.fill();
    rr(27, 40, 46, 42, 12); ctx.fillStyle = '#f0c04a'; ctx.fill();
    ctx.fillStyle = '#e0a72f';
    ctx.fillRect(30, 56, 40, 6);
    el(38, 48, 6, 4, 'rgba(255,255,255,.45)');
    el(50, 82, 9, 7, '#e8b03c');
  } else if (id === 'apple') {
    ctx.beginPath();
    ctx.moveTo(50, 30);
    ctx.bezierCurveTo(22, 30, 18, 80, 50, 86);
    ctx.bezierCurveTo(82, 80, 78, 30, 50, 30);
    ctx.closePath();
    ctx.fillStyle = '#d8544c'; ctx.fill();
    ctx.strokeStyle = '#a83b34'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#7a5330'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(50, 30); ctx.lineTo(55, 14); ctx.stroke();
    elR(66, 20, 13, 7, -0.4, '#5f9e46');
    el(36, 48, 7, 10, 'rgba(255,255,255,.45)');
  } else if (id === 'mask') {
    ctx.strokeStyle = '#e08fa6'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(18, 76);
    ctx.quadraticCurveTo(40, 88, 56, 66);
    ctx.quadraticCurveTo(70, 46, 80, 40);
    ctx.stroke();
    el(80, 40, 12, 11, '#e08fa6');
    el(76, 36, 2.6, 3.0, COL.ink);
    el(85, 36, 2.6, 3.0, COL.ink);
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(80, 41, 5, 0.2, Math.PI - 0.2); ctx.stroke();
  } else {
    el(44, 50, 26, 18, '#5aa2cf');
    tri([66, 50], [92, 30], [92, 70], '#5aa2cf');
    tri([36, 34], [50, 26], [52, 40], '#4a8cb8');
    el(74, 44, 6, 6, 'rgba(255,255,255,.35)');
    el(32, 44, 7, 7, '#fff');
    el(31, 44, 3.2, 3.6, COL.ink);
  }
  ctx.restore();
}

/* ---------------- skärmdelar ---------------- */
function drawStars() {
  const n = ANTAL, r = L.starR, gap = r * 2.4;
  const x0 = 76 + r;            // stjärnraden börjar utanför Kottens hörn
  const y = Math.max(r + 6, L.titleY * 0.5);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * gap;
    if (i < G.stjarnor) {
      const pop = (i === G.stjarnor - 1) ? 1 + Math.max(0, 0.5 - G.pop * 0.8) : 1;
      starP(x, y, r * pop, COL.star, COL.starD);
    } else {
      starPath(x, y, r * 0.9);
      ctx.strokeStyle = 'rgba(63,58,52,.22)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
}

function header() {
  text('Mata djuren', W / 2, L.titleY + L.titleFs * 0.5, L.titleFs, COL.ink);
  if (G.screen !== 'spel') return;
  let q = '';
  if (G.phase === 'leta') q = 'Vad äter ' + djurNu().namn.toLowerCase() + '?';
  else if (G.phase === 'ater') q = djurNu().namn + ' äter ' + MAT[djurNu().mat].namn.toLowerCase() + '!';
  if (!q) return;
  text(q, W / 2, L.qY, L.qFs, G.phase === 'ater' ? '#3f8a7a' : COL.dim, 'center', false);
}

function drawCaption() {
  if (G.screen !== 'spel') return;
  let str = '';
  if (G.phase === 'leta') str = djurNu().namn + ' är hungrig.';
  else if (G.phase === 'ater') str = 'Mums!';
  if (!str) return;
  const fs = clamp(L.aw * 0.105, 12, 19);
  const tw = Math.min(W - 24, mw(str, fs, false) + fs * 2.2);
  const h = fs * 2.0;
  rr(W / 2 - tw / 2, L.capY - h / 2, tw, h, h / 2);
  ctx.fillStyle = 'rgba(255,250,243,.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,58,52,.12)'; ctx.lineWidth = 2; ctx.stroke();
  text(str, W / 2, L.capY, fs, COL.dim, 'center', false);
}

function drawBubble() {
  if (!G.bubble || G.bubble.t <= 0) return;
  const b = G.bubble;
  const fs = clamp(Math.min(W, H) * 0.028, 12, 18);
  const tw = Math.min(W - 24, mw(b.text, fs) + fs * 2.4);
  const h = fs * 2.0;
  const x = clamp(L.animalX - tw / 2, 8, W - tw - 8);
  const y = Math.max(L.capY + h * 0.95, L.charTop - h * 0.7);
  ctx.save(); ctx.globalAlpha = clamp(b.t / 0.3, 0, 1);
  rr(x, y, tw, h, h / 2);
  ctx.fillStyle = 'rgba(255,250,243,.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,58,52,.15)'; ctx.lineWidth = 2; ctx.stroke();
  text(b.text, x + tw / 2, y + h / 2, fs, COL.ink);
  ctx.restore();
}

/* korgen med maten */
function drawKorg() {
  const r = L.chipR;
  const y = L.btnY;
  const gap = Math.min(W * 0.94 / 3, r * 2.85);
  const xs = [W / 2 - gap, W / 2, W / 2 + gap];
  ctx.fillStyle = 'rgba(195,154,99,.28)';
  rr(xs[0] - r * 0.90, y - r * 0.10, (xs[2] - xs[0]) + r * 1.80, r * 0.72, r * 0.30); ctx.fill();
  G.chips = [];
  const ids = runda().val;
  for (let i = 0; i < ids.length; i++) {
    const x = xs[i];
    const id = ids[i];
    const shaken = (G.wrongId === id && G.wrongT > 0) ? Math.sin(G.t * 60) * r * 0.10 : 0;
    const vald = G.vald === id;
    const lift = vald ? r * 0.30 + Math.sin(G.t * 3.4) * r * 0.06 : 0;
    const cy = y - lift;
    el(x + shaken, y + r * 0.10, r * 0.95, r * 0.30, 'rgba(80,70,55,.13)');
    el(x + shaken, cy, r * (vald ? 1.05 : 1), r * (vald ? 1.05 : 1), COL.cream);
    ctx.strokeStyle = vald ? '#3f8a7a' : MAT[id].farg;
    ctx.lineWidth = Math.max(3, r * (vald ? 0.11 : 0.075));
    ctx.beginPath(); ctx.arc(x + shaken, cy, r * (vald ? 1.05 : 1), 0, Math.PI * 2); ctx.stroke();
    /* ledtråd efter två fel: rätt sak lyser svagt */
    if (G.fel >= 2 && id === djurNu().mat && !vald) {
      const p = 0.5 + 0.5 * Math.sin(G.t * 5);
      ctx.strokeStyle = 'rgba(247,201,72,' + (0.35 + 0.5 * p) + ')';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x, cy, r * (1.16 + 0.06 * p), 0, Math.PI * 2); ctx.stroke();
    }
    drawMat(id, x + shaken, cy, r * (vald ? 1.5 : 1.35));
    text(MAT[id].namn, x + shaken, y + r + Math.max(15, r * 0.34), L.lblFs, COL.ink);
    G.chips.push({ id: id, x: x, y: y, r: r });
    G.hits.push({ id: id, kind: 'mat', x: x + shaken, y: y, r: Math.min(r * 1.06, gap * 0.48) });
  }
}

function drawVidare(cx, cy, r, typ, tint, tintD) {
  const pulse = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.12, r * 0.98, r * 0.32, 'rgba(80,70,55,.16)');
  el(cx, cy, r * 1.02 * pulse, r * 1.02 * pulse, tintD);
  el(cx, cy - r * 0.03, r * 0.94 * pulse, r * 0.94 * pulse, tint);
  ctx.fillStyle = '#fff';
  if (typ === 'play') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.22, cy - r * 0.34);
    ctx.lineTo(cx + r * 0.42, cy);
    ctx.lineTo(cx - r * 0.22, cy + r * 0.34);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.40, Math.PI * 0.35, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.14, cy - r * 0.56);
    ctx.lineTo(cx + r * 0.50, cy - r * 0.36);
    ctx.lineTo(cx + r * 0.20, cy - r * 0.08);
    ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
  }
}

/* Kotten pekar mot korgen när barnet tvekar */
function drawKotten(t, glad) {
  const fy = L.floorY + L.aw * 0.02;
  el(L.kottenX, fy + L.aw * 0.02, L.kottenW * 0.30, L.kottenW * 0.075, 'rgba(80,70,55,.16)');
  const bob = Math.sin(t * 2.6) * L.kottenW * 0.008;
  KOTTEN.drawAtFeet(ctx, L.kottenX, fy + bob, L.kottenW, { wave: glad ? 0.6 + Math.sin(t * 5) * 0.25 : 0.12 });
}

/* ---------------- skärmar ---------------- */
function drawIntro() {
  const fy = H * (L.portrait ? 0.66 : 0.70);
  const w = Math.min(W * 0.22, H * 0.15);
  const ids = ['hare', 'ekorre', 'fagel'];
  const xs = [W * 0.28, W * 0.52, W * 0.76];
  for (let i = 0; i < 3; i++) drawDjur(ids[i], xs[i], fy, w, { happy: false }, G.t + i * 0.4);
  /* raden är bred på smala skärmar – lägg den under solen och Kottens 80×80-ruta */
  const qs = 'Vem äter vad? Dra maten till det hungriga djuret.';
  const qy = mw(qs, L.qFs, false) > W - 176
    ? Math.max(L.qY, H * 0.09 + Math.min(W, H) * 0.06 + L.qFs * 0.9) : L.qY;
  text(qs, W / 2, qy, L.qFs, COL.dim, 'center', false);
  const r = clamp(Math.min(W * 0.13, H * 0.095), 42, 92);
  const by = Math.min(H * 0.875, H - r - 84);   /* "SPELA" under knappen ska synas och gå fri från röstkrediten */
  drawVidare(W / 2, by, r, 'play', '#7bcbb6', '#4fae94');
  text('SPELA', W / 2, by + r + 24, clamp(r * 0.30, 13, 20), COL.ink);
  G.hits.push({ id: 'start', kind: 'knapp', x: W / 2, y: by, r: r * 1.12 });
  if (G.stjarnor > 0) {
    text('Du har ' + G.stjarnor + ' av ' + ANTAL + ' stjärnor', W / 2, by - r - 20, clamp(H * 0.021, 11, 15), COL.dim, 'center', false);
  }
}

function drawSpel() {
  const d = djurNu();
  const che = G.phase === 'ater' ? (0.5 + 0.5 * Math.sin(G.t * 13)) : 0;
  const happy = G.phase === 'ater';
  const sh = (G.wrongT > 0 && G.wrongId) ? Math.sin(G.t * 26) * L.aw * 0.012 : 0;
  const bx = L.animalX + sh;
  drawDjur(runda().d, bx, L.floorY + L.aw * 0.02, L.aw, { chew: che, happy: happy }, G.t);
  /* målringen: visar var maten ska landa */
  if (G.phase === 'leta') {
    const p = 0.5 + 0.5 * Math.sin(G.t * 3.2);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,250,243,' + (0.30 + 0.30 * p) + ')';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(L.animalX, L.floorY + L.aw * 0.02, L.aw * 0.52, L.aw * 0.10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawKotten(G.t, happy || G.vald !== null);
  G.hits.push({
    id: 'djur', kind: 'djur', x: L.animalX,
    y: L.floorY + L.aw * 0.02 - L.aw * 0.55, r: L.aw * 0.70
  });
  drawKorg();
  drawStars();
}

function drawFlygandeMat() {
  if (G.feed) {
    const s = L.chipR * (1.5 - 0.5 * G.feed.p);
    drawMat(G.feed.id, G.feed.x, G.feed.y, s);
    return;
  }
  if (G.drag) {
    /* maten följer fingret, lyft en bit ovanför så att tummen inte skymmer */
    const s = L.chipR * 1.6;
    const x = G.drag.x, y = G.drag.y - L.chipR * 0.95;
    el(x, y + L.chipR * 0.62, L.chipR * 0.7, L.chipR * 0.22, 'rgba(80,70,55,.16)');
    drawMat(G.drag.id, x, y, s);
    if (overDjur(G.drag.x, G.drag.y)) {
      const p = 0.5 + 0.5 * Math.sin(G.t * 8);
      ctx.strokeStyle = 'rgba(63,138,122,' + (0.4 + 0.4 * p) + ')';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(L.animalX, L.floorY + L.aw * 0.02, L.aw * 0.60, L.aw * 0.12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawKlar() {
  text('Bra jobbat!', W / 2, L.titleY + L.titleFs * 0.5, L.titleFs * 1.15, COL.ink);
  text('Alla djuren är mätta.', W / 2, L.qY, L.qFs, '#3f8a7a', 'center', false);
  const sr = clamp(Math.min(W, H) * 0.030, 11, 22), gap = sr * 2.5;
  const x0 = W / 2 - ((ANTAL - 1) * gap) / 2;
  for (let i = 0; i < ANTAL; i++) {
    starP(x0 + i * gap, L.qY + L.qFs * 1.9 + Math.sin(G.t * 2.2 + i * 0.55) * sr * 0.18, sr, COL.star, COL.starD);
  }
  text('Tryck på ett djur för att mata det igen', W / 2, L.qY + L.qFs * 3.6, clamp(Math.min(W, H) * 0.028, 11, 17), COL.dim, 'center', false);
  /* fri lek: alla sex djuren */
  const ids = RUNDOR.map(r => r.d);
  const cols = L.portrait ? 3 : 6;
  const rows = Math.ceil(ids.length / cols);
  const fw = Math.min(W / (cols * 1.5), H * (L.portrait ? 0.155 : 0.22));
  const gapX = Math.min(W * 0.92 / cols, fw * 1.75);
  const topY = H * (L.portrait ? 0.46 : 0.46);
  const rowH = rows > 1 ? H * 0.26 : 0;
  for (let i = 0; i < ids.length; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    const px = W / 2 + (col - (cols - 1) / 2) * gapX;
    const py = topY + row * rowH;
    const eating = G.free === ids[i] && G.freeT > 0;
    const che = eating ? (0.5 + 0.5 * Math.sin(G.t * 13)) : 0;
    drawDjur(ids[i], px, py, fw, { chew: che, happy: !eating }, G.t + i * 0.5);
    if (eating) {
      const s = fw * 0.34;
      drawMat(DJUR[ids[i]].mat, px + fw * 0.30, py - fw * 0.95, s * (1 + 0.2 * Math.sin(G.t * 9)));
    }
    G.hits.push({ id: 'fri:' + ids[i], kind: 'fri', x: px, y: py - fw * 0.55, r: Math.min(fw * 0.78, gapX * 0.46) });
  }
  const br = clamp(Math.min(W * 0.10, H * 0.070), 32, 60), by = Math.min(H * 0.905, H - br - 76);
  drawVidare(W / 2, by, br, 'again', '#7bcbb6', '#4fae94');
  text('SPELA IGEN', W / 2, by + br + 18, clamp(br * 0.27, 11, 17), COL.ink);
  G.hits.push({ id: 'start', kind: 'knapp', x: W / 2, y: by, r: br * 1.15 });
}

/* ---------------- ritning ---------------- */
function draw() {
  try {
    G.hits = [];
    G.chips = [];
    drawSky();
    const baseY = L.floorY + L.aw * 0.06;
    const th = Math.min(H * 0.30, W * 0.20);
    drawTree(W * 0.10, baseY, th, 1.2, false);
    drawTree(W * 0.28, baseY, th * 0.70, 2.4, false);
    drawTree(W * 0.88, baseY, th * 0.94, 3.1, true);
    drawTree(W * 0.99, baseY, th * 0.68, 4.2, true);
    drawGround();

    if (G.screen === 'intro') { header(); drawIntro(); }
    else if (G.screen === 'klar') drawKlar();
    else { header(); drawSpel(); drawCaption(); }
    drawFlygandeMat();
    drawBubble();
  } catch (e) {
    window.__errs = window.__errs || [];
    if (window.__errs.length < 40) window.__errs.push(String((e && e.stack) || e));
  }
}

/* ---------------- spellogik ---------------- */
function fraga() { return 'Vad äter ' + djurNu().namn.toLowerCase() + '?'; }

function startSpel() {
  audio(); SND.tryck();
  G.screen = 'spel'; G.runda = 0; G.stjarnor = 0; G.free = null; G.freeT = 0;
  startRunda();
}

function startRunda() {
  skolStart();
  G.phase = 'leta'; G.vald = null; G.drag = null; G.feed = null;
  G.fel = 0; G.wrongId = null; G.wrongT = 0; G.bubble = null; G.until = 0;
  speak(djurNu().namn + ' är hungrig. ' + fraga(), true);
}

function munPos(id) {
  const d = DJUR[id];
  return { x: L.animalX + d.mun[0] * L.aw, y: L.floorY + L.aw * 0.02 + d.mun[1] * L.aw };
}

function chipPos(id) {
  for (let i = 0; i < G.chips.length; i++) if (G.chips[i].id === id) return G.chips[i];
  return { id: id, x: W / 2, y: L.btnY, r: L.chipR };
}

function mata(id) {
  if (G.phase !== 'leta') return;
  audio();
  const d = djurNu();
  if (id === d.mat) {
    const c = chipPos(id);
    G.vald = null; G.drag = null;
    G.feed = { id: id, x0: c.x, y0: c.y, x: c.x, y: c.y, p: 0 };
    G.phase = 'flyger';
    G.stjarnor = Math.min(ANTAL, G.stjarnor + 1);
    skolKlar(100);
    G.pop = 0;
    SND.ratt();
    speak(d.namn + ' äter ' + MAT[d.mat].namn.toLowerCase() + '!', true);
  } else {
    G.fel++;
    G.wrongId = id; G.wrongT = 1.1; G.vald = null; G.drag = null;
    SND.fel();
    speak('Nja, prova en annan!', true);
    say('Prova en annan!', 1.9);
  }
}

function nastaRunda() {
  G.runda++;
  if (G.runda >= ANTAL) {
    G.screen = 'klar'; G.phase = 'klar'; G.feed = null; G.free = null; G.freeT = 0;
    SND.win();
    speak('Bra jobbat! Alla djuren är mätta.', true);
  } else {
    startRunda();
  }
}

function update(dt) {
  G.t += dt;
  if (G.wrongT > 0) G.wrongT = Math.max(0, G.wrongT - dt);
  if (G.pop > -5) G.pop += dt;
  if (G.freeT > 0) G.freeT = Math.max(0, G.freeT - dt);
  if (G.bubble && G.bubble.t > 0) G.bubble.t -= dt;
  if (G.phase === 'flyger' && G.feed) {
    G.feed.p = Math.min(1, G.feed.p + dt / 0.5);
    const p = G.feed.p, m = munPos(runda().d);
    const cxp = (G.feed.x0 + m.x) / 2, cyp = Math.min(G.feed.y0, m.y) - H * 0.06;
    const ip = 1 - p;
    G.feed.x = ip * ip * G.feed.x0 + 2 * ip * p * cxp + p * p * m.x;
    G.feed.y = ip * ip * G.feed.y0 + 2 * ip * p * cyp + p * p * m.y;
    if (p >= 1) {
      G.phase = 'ater';
      G.until = G.t + 1.5;
      G.feed = null;
      SND.tugg();
      const late = LATEN[runda().d];
      if (late) setTimeout(late, 120);
    }
  }
  if (G.screen === 'spel' && G.until && G.t > G.until) {
    G.until = 0;
    nastaRunda();
  }
  if (Math.abs(window.innerWidth - W) > 2 || Math.abs(window.innerHeight - H) > 2) resize();
}

/* ---------------- pek ---------------- */
function hit(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    const dx = x - h.x, dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}

function overDjur(x, y) {
  const dx = x - L.animalX, dy = y - (L.floorY + L.aw * 0.02 - L.aw * 0.55);
  return dx * dx + dy * dy <= (L.aw * 0.85) * (L.aw * 0.85);
}

function onDown(x, y) {
  audio(); SND.tryck();
  if (!G.hits.length) return;
  const h = hit(x, y);
  if (!h) {
    if (G.screen === 'spel' && G.phase === 'leta') speak(fraga(), true);
    return;
  }
  if (h.id === 'start') { startSpel(); return; }
  if (h.kind === 'mat') {
    if (G.phase !== 'leta') return;
    if (G.vald === h.id) { mata(h.id); return; }
    G.vald = h.id;
    G.drag = { id: h.id, x: x, y: y, x0: x, y0: y, moved: false };
    return;
  }
  if (h.kind === 'djur') {
    if (G.phase === 'leta' && G.vald) { mata(G.vald); return; }
    /* inget valt: djuret svarar med sitt läte */
    const late = LATEN[runda().d];
    if (late) late();
    speak(djurNu().namn + ' vill ha mat.', true);
    return;
  }
  if (h.kind === 'fri') {
    const id = String(h.id).split(':')[1];
    G.free = id; G.freeT = 1.6;
    const late = LATEN[id];
    if (late) late();
    speak(DJUR[id].namn + ' äter ' + MAT[DJUR[id].mat].namn.toLowerCase() + '!', true);
    SND.ratt();
  }
}

function onUp(x, y) {
  if (!G.drag) return;
  const d = G.drag;
  G.drag = null;
  if (Math.abs(x - d.x0) < 16 && Math.abs(y - d.y0) < 16) return; /* ett tryck: maten ligger kvar som vald */
  if (overDjur(x, y)) mata(d.id);
  else if (G.vald === d.id) G.vald = null;
}

cv.addEventListener('pointerdown', e => { e.preventDefault(); onDown(e.clientX, e.clientY); }, { passive: false });
cv.addEventListener('pointermove', e => {
  if (G.drag) {
    G.drag.x = e.clientX; G.drag.y = e.clientY;
    if (Math.abs(e.clientX - G.drag.x0) > 12 || Math.abs(e.clientY - G.drag.y0) > 12) G.drag.moved = true;
  }
}, { passive: false });
['pointerup', 'pointercancel'].forEach(ev => {
  cv.addEventListener(ev, e => { e.preventDefault(); onUp(e.clientX, e.clientY); }, { passive: false });
  window.addEventListener(ev, e => { onUp(e.clientX, e.clientY); });
});
cv.addEventListener('contextmenu', e => e.preventDefault());

/* ---------------- loop ---------------- */
let last = 0;
function frame(ts) {
  const now = ts / 1000;
  let dt = last ? now - last : 0.016;
  last = now;
  dt = Math.min(dt, 0.05);
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__d = {
  state: () => ({
    screen: G.screen, phase: G.phase, runda: G.runda, djur: runda().d,
    ratt: djurNu().mat, val: runda().val.slice(), stjarnor: G.stjarnor,
    vald: G.vald, fel: G.fel, drag: G.drag ? G.drag.id : null
  }),
  hits: () => G.hits.map(h => ({ id: h.id, kind: h.kind, x: Math.round(h.x), y: Math.round(h.y), r: Math.round(h.r) })),
  chips: () => G.chips.map(c => ({ id: c.id, x: Math.round(c.x), y: Math.round(c.y), r: Math.round(c.r) })),
  start: startSpel,
  tapMat: (id) => mata(id),
  next: nastaRunda,
  free: (id) => { G.free = id; G.freeT = 1.6; const l = LATEN[id]; if (l) l(); },
  speak: speak,
  errs: () => window.__errs || []
};
