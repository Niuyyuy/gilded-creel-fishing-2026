// Canvas painting for The Gilded Creel. All art is drawn here at runtime.
import { clamp, lerp, SPECIES, RARITY_COLOR, fmtClock, ZONE_LABEL, zoneOfX } from './world.js';

export const W = 1280, H = 720;
export const WATER_Y = 302;
export const DOCK_Y = 472;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
export { rr };

export function text(c, str, x, y, size, color, align, weight) {
  c.font = (weight || 700) + ' ' + size + 'px Georgia, "Times New Roman", serif';
  c.textAlign = align || 'left'; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(str, x, y);
}
export function uiText(c, str, x, y, size, color, align, weight) {
  c.font = (weight || 700) + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
  c.textAlign = align || 'left'; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(str, x, y);
}

// Sky palette keyed by hour: dawn gold -> midday blue -> dusk ember.
function skyStops(hour) {
  const keys = [
    [6, ['#2e3a67', '#7a5a8c', '#e88a5a', '#ffc978']],
    [8, ['#4a7ab5', '#8fb8d8', '#f2c48d', '#ffe3ae']],
    [12, ['#3d7fc4', '#7db6e0', '#bfe0ee', '#eaf6f2']],
    [16, ['#4a74b0', '#8aa8cc', '#e8b07e', '#ffd9a0']],
    [19, ['#33254e', '#7a3a5e', '#e0653a', '#ffb347']],
  ];
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (hour >= keys[i][0] && hour <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
  }
  const t = clamp((hour - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
  return a[1].map((col, i) => mix(col, b[1][i], t));
}
function mix(h1, h2, t) {
  const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const A = p(h1), B = p(h2);
  return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')';
}

export function drawSky(c, st, t) {
  const cols = skyStops(st.hour);
  const g = c.createLinearGradient(0, 0, 0, WATER_Y + 40);
  g.addColorStop(0, cols[0]); g.addColorStop(0.45, cols[1]);
  g.addColorStop(0.8, cols[2]); g.addColorStop(1, cols[3]);
  c.fillStyle = g; c.fillRect(0, 0, W, WATER_Y + 2);
  // sun travels an arc; low and huge at dawn/dusk
  const dayT = clamp((st.hour - 6) / 13, 0, 1);
  const sunX = lerp(240, 1040, dayT);
  const sunY = WATER_Y - 26 - Math.sin(dayT * Math.PI) * 185;
  const glow = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,236,180,0.95)');
  glow.addColorStop(0.25, 'rgba(255,196,110,0.45)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  c.fillStyle = glow; c.fillRect(sunX - 200, sunY - 200, 400, 400);
  c.fillStyle = '#fff3c4';
  c.beginPath(); c.arc(sunX, sunY, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffe08a';
  c.beginPath(); c.arc(sunX, sunY, 27, 0, Math.PI * 2); c.fill();
  st._sunX = sunX;
  // drifting clouds
  c.fillStyle = 'rgba(255,244,230,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 260)) - 130;
    const cy = 66 + (i % 3) * 44 + Math.sin(t * 0.3 + i) * 3;
    cloud(c, cx, cy, 0.8 + (i % 3) * 0.35);
  }
  // birds
  c.strokeStyle = 'rgba(40,36,60,0.8)'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 311 + t * 17) % (W + 120)) - 60;
    const by = 92 + i * 19 + Math.sin(t * 1.4 + i * 2) * 5;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    c.beginPath();
    c.moveTo(bx - 11, by - flap); c.quadraticCurveTo(bx - 4, by + 3, bx, by);
    c.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
    c.stroke();
  }
  drawMountains(c, st.hour);
}

function cloud(c, x, y, s) {
  c.beginPath();
  c.ellipse(x, y, 58 * s, 17 * s, 0, 0, Math.PI * 2);
  c.ellipse(x - 34 * s, y + 5 * s, 38 * s, 13 * s, 0, 0, Math.PI * 2);
  c.ellipse(x + 36 * s, y + 4 * s, 42 * s, 14 * s, 0, 0, Math.PI * 2);
  c.ellipse(x + 2 * s, y - 11 * s, 36 * s, 15 * s, 0, 0, Math.PI * 2);
  c.fill();
}

function ridge(c, baseY, amp, seedOff, color, snow) {
  c.fillStyle = color; c.beginPath(); c.moveTo(0, WATER_Y + 2);
  const pts = [];
  for (let x = 0; x <= W; x += 64) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp
      - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.28;
    pts.push([x, y]); c.lineTo(x, y);
  }
  c.lineTo(W, WATER_Y + 2); c.closePath(); c.fill();
  if (snow) {
    c.fillStyle = 'rgba(255,250,240,0.92)';
    for (const [x, y] of pts) {
      if (y < baseY - amp * 0.72) {
        c.beginPath();
        c.moveTo(x - 26, y + 26); c.lineTo(x, y - 2); c.lineTo(x + 26, y + 26);
        c.lineTo(x + 9, y + 18); c.lineTo(x, y + 26); c.lineTo(x - 10, y + 17);
        c.closePath(); c.fill();
      }
    }
  }
}

function pine(c, x, y, s, color) {
  c.fillStyle = '#4a3421'; c.fillRect(x - 2 * s, y - 10 * s, 4 * s, 11 * s);
  c.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const wdt = (17 - i * 4.5) * s, top = y - (14 + i * 13) * s;
    c.beginPath();
    c.moveTo(x - wdt, top + 15 * s); c.lineTo(x, top); c.lineTo(x + wdt, top + 15 * s);
    c.closePath(); c.fill();
  }
}

function drawMountains(c, hour) {
  const dusk = hour > 17.2 || hour < 7 ? 0.35 : 0;
  ridge(c, 252, 138, 1.7, dusk ? '#4a4470' : '#5d76a8', true);
  ridge(c, 282, 96, 4.2, dusk ? '#3a3a5e' : '#47648c', false);
  // pine shore
  c.fillStyle = dusk ? '#24382e' : '#2e5240';
  c.beginPath(); c.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= W; x += 80) c.lineTo(x, WATER_Y - 14 - Math.sin(x * 0.006 + 2) * 9);
  c.lineTo(W, WATER_Y + 2); c.closePath(); c.fill();
  for (let i = 0; i < 46; i++) {
    const x = (i * 97) % W + Math.sin(i * 7.3) * 14;
    const y = WATER_Y - 8 - Math.abs(Math.sin(x * 0.006 + 2)) * 10;
    pine(c, x, y + 4, 0.75 + ((i * 37) % 10) / 14, i % 3 ? '#1f4433' : '#2a5a40');
  }
}

export function drawWater(c, st, t) {
  const hour = st.hour;
  const deep = hour > 17.2 ? ['#274b63', '#12283c'] : hour < 7.5 ? ['#2e6b7e', '#173d52'] : ['#2f88a8', '#17506e'];
  const g = c.createLinearGradient(0, WATER_Y, 0, 648);
  g.addColorStop(0, deep[0]); g.addColorStop(0.35, deep[0]); g.addColorStop(1, deep[1]);
  c.fillStyle = g; c.fillRect(0, WATER_Y, W, 648 - WATER_Y);
  // sun glitter path
  const sx = st._sunX || 640;
  for (let i = 0; i < 70; i++) {
    const yy = WATER_Y + 8 + ((i * 53) % 300);
    const spread = 26 + (yy - WATER_Y) * 0.55;
    const xx = sx + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.7 + i * 2.1) * 9;
    const wdt = 12 + ((i * 29) % 30) * (0.6 + (yy - WATER_Y) / 340);
    c.fillStyle = 'rgba(255,214,130,' + (0.16 + 0.3 * Math.abs(Math.sin(t * 2.2 + i))) + ')';
    c.fillRect(xx - wdt / 2, yy, wdt, 2.6);
  }
  // twinkling sparkle crosses scattered over the surface
  c.strokeStyle = 'rgba(255,244,200,0.85)'; c.lineWidth = 1.7; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const tw = Math.sin(t * 2.6 + i * 2.39);
    if (tw < 0.55) continue;
    const xx = 420 + ((i * 197) % 820) + Math.sin(t + i) * 6;
    const yy = WATER_Y + 14 + ((i * 89) % 280);
    const r = 3 + tw * 4;
    c.globalAlpha = (tw - 0.55) * 1.6;
    c.beginPath();
    c.moveTo(xx - r, yy); c.lineTo(xx + r, yy);
    c.moveTo(xx, yy - r * 0.7); c.lineTo(xx, yy + r * 0.7);
    c.stroke();
  }
  c.globalAlpha = 1;
  // gentle wavelets
  c.strokeStyle = 'rgba(210,240,248,0.28)'; c.lineWidth = 1.8;
  for (let i = 0; i < 34; i++) {
    const yy = WATER_Y + 16 + ((i * 71) % 318);
    const xx = ((i * 173 + t * (9 + (i % 5) * 3)) % (W + 90)) - 45;
    const wdt = 22 + (i % 4) * 13;
    c.beginPath(); c.moveTo(xx, yy);
    c.quadraticCurveTo(xx + wdt / 2, yy - 3.2, xx + wdt, yy); c.stroke();
  }
  drawUnderwater(c, st, t);
  // soft mountain reflections, broken by the ripple
  c.fillStyle = 'rgba(30,58,84,0.20)';
  for (let i = 0; i < 22; i++) {
    const yy = WATER_Y + 6 + i * 7;
    const wdt = 90 + ((i * 67) % 210);
    const xx = ((i * 211) % (W - 160)) + Math.sin(t * 1.6 + i * 2.2) * 8;
    c.fillRect(xx, yy, wdt, 3);
  }
  // surface sheen line
  c.fillStyle = 'rgba(255,240,200,0.5)'; c.fillRect(0, WATER_Y, W, 2);
}

function drawUnderwater(c, st, t) {
  // rocks on the lake bed
  c.fillStyle = 'rgba(20,44,54,0.85)';
  const rocks = [[430, 636, 90], [640, 644, 120], [880, 638, 100], [1120, 642, 130], [520, 646, 70]];
  for (const [x, y, wdt] of rocks) {
    c.beginPath(); c.ellipse(x, y, wdt / 2, 17, 0, Math.PI, 0); c.fill();
  }
  // swaying weeds, denser in the reed bed
  for (let i = 0; i < 30; i++) {
    const x = 400 + ((i * 83) % 850);
    const inReeds = x > 620 && x < 920;
    const hgt = (inReeds ? 92 : 52) + ((i * 41) % 44);
    const sway = Math.sin(t * 1.1 + i * 1.3) * 9;
    c.strokeStyle = inReeds ? 'rgba(64,140,92,0.75)' : 'rgba(46,110,86,0.6)';
    c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, 646);
    c.quadraticCurveTo(x + sway * 0.4, 646 - hgt * 0.6, x + sway, 646 - hgt);
    c.stroke();
  }
  // reed stems breaking the surface in the middle band
  for (let i = 0; i < 16; i++) {
    const x = 636 + i * 18 + Math.sin(i * 5.1) * 6;
    const sway = Math.sin(t * 0.9 + i) * 4;
    c.strokeStyle = 'rgba(74,124,70,0.9)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, WATER_Y + 26);
    c.quadraticCurveTo(x + sway, WATER_Y - 8, x + sway * 1.6, WATER_Y - 34 - (i % 4) * 7);
    c.stroke();
    c.fillStyle = '#7a5a34';
    c.beginPath(); c.ellipse(x + sway * 1.6, WATER_Y - 38 - (i % 4) * 7, 3.4, 9, sway * 0.03, 0, Math.PI * 2); c.fill();
  }
  // ambient fish silhouettes cruising below
  for (const f of st.ambient) {
    drawFishShape(c, f.x, f.y, f.size, f.dir, 'rgba(16,52,66,0.55)', 'rgba(16,52,66,0.55)', t * 6 + f.phase, null, true);
  }
  // bubbles
  c.strokeStyle = 'rgba(220,245,250,0.5)'; c.lineWidth = 1.4;
  for (let i = 0; i < 14; i++) {
    const bx = 460 + ((i * 127) % 760);
    const by = 640 - ((t * (16 + i * 2) + i * 61) % 300);
    c.beginPath(); c.arc(bx + Math.sin(t * 2 + i) * 4, by, 2 + (i % 3), 0, Math.PI * 2); c.stroke();
  }
}

// A fish drawn facing `dir` (+1 right, -1 left). size = body length in px.
export function drawFishShape(c, x, y, size, dir, body, fin, wiggle, pattern, silhouette) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const wag = Math.sin(wiggle) * size * 0.09;
  // tail
  c.fillStyle = fin;
  c.beginPath();
  c.moveTo(-size * 0.42, 0);
  c.quadraticCurveTo(-size * 0.72, -size * 0.3 + wag, -size * 0.78, -size * 0.34 + wag);
  c.quadraticCurveTo(-size * 0.62, 0 + wag * 0.5, -size * 0.78, size * 0.34 + wag);
  c.quadraticCurveTo(-size * 0.72, size * 0.3 + wag, -size * 0.42, 0);
  c.fill();
  // body
  const g = c.createLinearGradient(0, -size * 0.26, 0, size * 0.26);
  g.addColorStop(0, body); g.addColorStop(1, silhouette ? body : shade(body, 34));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-size * 0.46, 0);
  c.quadraticCurveTo(-size * 0.1, -size * 0.3, size * 0.34, -size * 0.16);
  c.quadraticCurveTo(size * 0.52, -size * 0.05, size * 0.52, 0);
  c.quadraticCurveTo(size * 0.52, size * 0.08, size * 0.3, size * 0.18);
  c.quadraticCurveTo(-size * 0.12, size * 0.3, -size * 0.46, 0);
  c.fill();
  if (!silhouette) {
    // dorsal + pectoral fins
    c.fillStyle = fin;
    c.beginPath();
    c.moveTo(-size * 0.12, -size * 0.24);
    c.quadraticCurveTo(size * 0.06, -size * 0.44, size * 0.2, -size * 0.2);
    c.quadraticCurveTo(size * 0.02, -size * 0.16, -size * 0.12, -size * 0.24);
    c.fill();
    c.beginPath();
    c.ellipse(size * 0.12, size * 0.14, size * 0.13, size * 0.06, 0.7 + Math.sin(wiggle) * 0.25, 0, Math.PI * 2);
    c.fill();
    drawPattern(c, size, fin, pattern);
    // gill + eye + mouth
    c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = Math.max(1.6, size * 0.02);
    c.beginPath(); c.arc(size * 0.3, 0, size * 0.15, -1.15, 1.15); c.stroke();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(size * 0.38, -size * 0.06, size * 0.055, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#18222a';
    c.beginPath(); c.arc(size * 0.4, -size * 0.06, size * 0.03, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.4)';
    c.beginPath(); c.arc(size * 0.5, size * 0.03, size * 0.045, 0.4, 2.4); c.stroke();
  }
  c.restore();
}

function drawPattern(c, size, fin, pattern) {
  c.save();
  c.beginPath();
  c.moveTo(-size * 0.46, 0);
  c.quadraticCurveTo(-size * 0.1, -size * 0.3, size * 0.34, -size * 0.16);
  c.quadraticCurveTo(size * 0.52, 0, size * 0.3, size * 0.18);
  c.quadraticCurveTo(-size * 0.12, size * 0.3, -size * 0.46, 0);
  c.clip();
  if (pattern === 'bars') {
    c.fillStyle = 'rgba(90,45,10,0.4)';
    for (let i = 0; i < 4; i++) c.fillRect(-size * 0.34 + i * size * 0.19, -size * 0.3, size * 0.07, size * 0.6);
  } else if (pattern === 'stripe') {
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(-size * 0.5, -size * 0.045, size, size * 0.09);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.fillRect(-size * 0.5, -size * 0.16, size, size * 0.05);
  } else if (pattern === 'spots') {
    c.fillStyle = 'rgba(60,30,20,0.45)';
    for (let i = 0; i < 14; i++) {
      const px = -size * 0.4 + ((i * 37) % 80) / 100 * size;
      const py = -size * 0.18 + ((i * 53) % 36) / 100 * size;
      c.beginPath(); c.arc(px, py, size * 0.028, 0, Math.PI * 2); c.fill();
    }
  } else if (pattern === 'scales' || pattern === 'plates') {
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1.6;
    for (let rI = 0; rI < 3; rI++) for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.arc(-size * 0.36 + i * size * 0.15 + (rI % 2) * 6, -size * 0.13 + rI * size * 0.13, size * 0.075, 0.2, Math.PI - 0.2);
      c.stroke();
    }
  } else if (pattern === 'patch') {
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath(); c.ellipse(-size * 0.18, -size * 0.08, size * 0.17, size * 0.12, 0.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(size * 0.18, size * 0.1, size * 0.12, size * 0.08, -0.3, 0, Math.PI * 2); c.fill();
  } else if (pattern === 'glow') {
    c.fillStyle = 'rgba(170,210,255,0.9)';
    for (let i = 0; i < 7; i++) {
      c.beginPath(); c.arc(-size * 0.38 + i * size * 0.13, size * 0.05, size * 0.026, 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();
}

export function shade(hex, amt) {
  if (!hex.startsWith('#')) return hex;
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

// Faint cast-zone markers on the water while aiming: shallows by the dock,
// the reed bed mid-lake, deep water far out. The aimed zone lights up gold.
export function drawZoneMarkers(c, st, t) {
  const zones = [
    { id: 'shallows', x: 414, label: 'Shallows' },
    { id: 'reeds', x: 770, label: 'Reed bed' },
    { id: 'deep', x: 1062, label: 'Deep water' },
  ];
  c.strokeStyle = 'rgba(255,240,200,0.35)'; c.lineWidth = 2; c.setLineDash([6, 9]);
  for (const bx of [620, 920]) {
    c.beginPath(); c.moveTo(bx, WATER_Y + 12); c.lineTo(bx - 46, 612); c.stroke();
  }
  c.setLineDash([]);
  const active = zoneOfX(st.aimX);
  for (const z of zones) {
    const on = z.id === active;
    const wdt = z.label.length * 9.4 + 30;
    c.fillStyle = on ? 'rgba(201,138,46,0.92)' : 'rgba(18,40,54,0.55)';
    rr(c, z.x - wdt / 2, WATER_Y + 58, wdt, 27, 13); c.fill();
    if (on) { c.strokeStyle = '#ffd54a'; c.lineWidth = 2; rr(c, z.x - wdt / 2, WATER_Y + 58, wdt, 27, 13); c.stroke(); }
    uiText(c, (on ? '◎ ' : '') + z.label, z.x, WATER_Y + 72, 15.5,
      on ? '#ffffff' : 'rgba(220,238,244,0.9)', 'center', 800);
  }
}

// Expanding ripple rings where something breaks or disturbs the surface.
export function rippleRings(c, x, y, t, power) {
  const p = power || 1;
  c.strokeStyle = 'rgba(230,248,252,0.8)'; c.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    const r = (14 + ((t * 26 + i * 19) % 57)) * p;
    c.globalAlpha = Math.max(0, 0.7 * (1 - r / (74 * p)));
    c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); c.stroke();
  }
  c.globalAlpha = 1;
}

export function drawDock(c, st, t) {
  // posts into the water
  c.fillStyle = '#5a3d24';
  for (const px of [56, 168, 292, 372]) {
    c.fillRect(px, DOCK_Y + 8, 17, 150);
    c.fillStyle = 'rgba(20,50,60,0.45)'; c.fillRect(px, WATER_Y + 92, 17, 80);
    c.fillStyle = '#5a3d24';
  }
  // deck planks with perspective
  const deck = c.createLinearGradient(0, DOCK_Y - 8, 0, DOCK_Y + 34);
  deck.addColorStop(0, '#9a6b40'); deck.addColorStop(1, '#6e4a2a');
  c.fillStyle = deck;
  c.beginPath();
  c.moveTo(18, DOCK_Y + 26); c.lineTo(398, DOCK_Y + 26);
  c.lineTo(368, DOCK_Y - 12); c.lineTo(52, DOCK_Y - 12);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,36,18,0.55)'; c.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const x0 = 52 + i * 31.6, x1 = 18 + i * 38;
    c.beginPath(); c.moveTo(x0, DOCK_Y - 12); c.lineTo(x1, DOCK_Y + 26); c.stroke();
  }
  c.beginPath(); c.moveTo(34, DOCK_Y + 7); c.lineTo(383, DOCK_Y + 7); c.stroke();
  // reflection shimmer under dock
  c.fillStyle = 'rgba(90,58,32,0.28)';
  for (let i = 0; i < 9; i++) {
    c.fillRect(40 + i * 40 + Math.sin(t * 2 + i) * 5, DOCK_Y + 40 + (i % 3) * 15, 30, 3);
  }
  drawCrate(c, 66, DOCK_Y - 52, 54);
  drawCrate(c, 82, DOCK_Y - 96, 42);
  drawBucket(c, st, t);
  drawLantern(c, 352, DOCK_Y - 14, t, st.hour);
  // coiled rope + tackle box
  c.strokeStyle = '#c9a86a'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(310, DOCK_Y + 12, 21, 7, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(310, DOCK_Y + 9, 14, 5, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#3f6b4f'; rr(c, 128, DOCK_Y - 34, 52, 24, 4); c.fill();
  c.fillStyle = '#2c4f39'; rr(c, 128, DOCK_Y - 34, 52, 8, 4); c.fill();
  c.strokeStyle = '#d8c690'; c.lineWidth = 3;
  c.beginPath(); c.arc(154, DOCK_Y - 34, 10, Math.PI, 0); c.stroke();
}

function drawCrate(c, x, y, s) {
  c.fillStyle = '#8a5f36'; c.fillRect(x, y, s, s * 0.8);
  c.strokeStyle = '#5f3f20'; c.lineWidth = 3; c.strokeRect(x + 2, y + 2, s - 4, s * 0.8 - 4);
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x + s, y + s * 0.8);
  c.moveTo(x + s, y); c.lineTo(x, y + s * 0.8);
  c.stroke();
}

function drawBucket(c, st, t) {
  const x = 252, y = DOCK_Y - 40;
  c.fillStyle = '#7d8a90';
  c.beginPath();
  c.moveTo(x - 24, y); c.lineTo(x + 24, y); c.lineTo(x + 18, y + 38); c.lineTo(x - 18, y + 38);
  c.closePath(); c.fill();
  c.fillStyle = '#5f6d73'; c.fillRect(x - 25, y - 4, 50, 7);
  c.fillStyle = '#3d7a96';
  c.beginPath(); c.ellipse(x, y + 1, 22, 5, 0, 0, Math.PI * 2); c.fill();
  // tails of the day's catch poking out, one per few fish
  const tails = Math.min(4, Math.ceil(st.caught / 2));
  for (let i = 0; i < tails; i++) {
    const tx = x - 14 + i * 10, wag = Math.sin(t * 5 + i * 2) * 3;
    c.fillStyle = ['#e8a33d', '#7fae4c', '#c96f4a', '#5d7d84'][i];
    c.beginPath();
    c.moveTo(tx, y + 2); c.lineTo(tx - 6 + wag, y - 15); c.lineTo(tx + 2, y - 9);
    c.lineTo(tx + 7 + wag, y - 16); c.closePath(); c.fill();
  }
  if (st.caught > 0) {
    c.fillStyle = 'rgba(24,32,38,0.85)'; rr(c, x - 26, y + 42, 52, 20, 9); c.fill();
    uiText(c, '× ' + st.caught, x, y + 52, 15, '#ffe9a3', 'center', 800);
  }
}

function drawLantern(c, x, y, t, hour) {
  c.strokeStyle = '#4a3421'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x, y + 4); c.lineTo(x, y - 86); c.stroke();
  c.beginPath(); c.moveTo(x, y - 86); c.quadraticCurveTo(x + 22, y - 92, x + 24, y - 74); c.stroke();
  const lit = hour < 8 || hour > 16.6;
  if (lit) {
    const flick = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
    const g = c.createRadialGradient(x + 24, y - 58, 4, x + 24, y - 58, 86 * flick);
    g.addColorStop(0, 'rgba(255,205,110,0.75)'); g.addColorStop(1, 'rgba(255,180,80,0)');
    c.fillStyle = g; c.fillRect(x - 66, y - 148, 180, 180);
  }
  c.fillStyle = '#2c2c34'; rr(c, x + 13, y - 76, 22, 34, 4); c.fill();
  c.fillStyle = lit ? '#ffd98a' : '#b9c4c8'; rr(c, x + 17, y - 71, 14, 24, 3); c.fill();
  if (lit) { c.fillStyle = '#fff3c4'; c.beginPath(); c.ellipse(x + 24, y - 58, 4, 7, 0, 0, Math.PI * 2); c.fill(); }
}

// Angler holding the rod. bend 0..1 flexes the rod toward the fish.
// Returns the rod tip position so the line can be drawn to it.
export function drawAngler(c, st, t) {
  const ax = 196, feet = DOCK_Y - 10;
  const lean = st.bend * 7 + (st.phase === 'charging' ? -4 : 0);
  const hipX = ax + lean * 0.4, hipY = feet - 62;
  const shoX = ax + 8 + lean, shoY = feet - 116;
  // shadow
  c.fillStyle = 'rgba(40,24,10,0.35)';
  c.beginPath(); c.ellipse(ax + 6, feet + 6, 42, 8, 0, 0, Math.PI * 2); c.fill();
  // legs in waders + boots
  c.strokeStyle = '#3e5a4a'; c.lineWidth = 15; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hipX - 4, hipY); c.lineTo(ax - 16, feet - 26); c.lineTo(ax - 18, feet - 4); c.stroke();
  c.beginPath(); c.moveTo(hipX + 6, hipY); c.lineTo(ax + 20, feet - 28); c.lineTo(ax + 26, feet - 4); c.stroke();
  c.fillStyle = '#2c2c30';
  rr(c, ax - 30, feet - 9, 26, 10, 4); c.fill();
  rr(c, ax + 14, feet - 9, 28, 10, 4); c.fill();
  // coat torso
  const coat = c.createLinearGradient(shoX - 20, shoY, shoX + 24, hipY);
  coat.addColorStop(0, '#c2543a'); coat.addColorStop(1, '#96402c');
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(shoX - 19, shoY + 4);
  c.quadraticCurveTo(shoX + 2, shoY - 8, shoX + 20, shoY + 6);
  c.lineTo(hipX + 17, hipY + 10); c.lineTo(hipX - 16, hipY + 10);
  c.closePath(); c.fill();
  c.fillStyle = '#f2d492'; c.fillRect(shoX - 2, shoY + 8, 5, 46); // zipper placket
  c.fillStyle = '#6e4a2a'; c.fillRect(hipX - 17, hipY + 2, 35, 8); // belt
  // head, beard, hat
  const hx = shoX + 4, hy = shoY - 24;
  c.fillStyle = '#e8b088'; c.beginPath(); c.arc(hx, hy, 16, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e6e0d4';
  c.beginPath(); c.arc(hx + 7, hy + 10, 11, 0.15, Math.PI * 0.95); c.fill();
  c.fillStyle = '#18222a'; c.beginPath(); c.arc(hx + 9, hy - 2, 2.4, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#d9a441';
  c.beginPath(); c.ellipse(hx, hy - 12, 27, 7, -0.06, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(hx - 1, hy - 13, 15, Math.PI, 0); c.fill();
  c.fillStyle = '#8a5a1e'; c.fillRect(hx - 16, hy - 16, 30, 5);
  // rod: butt in hands, tip flexes with bend
  const handX = shoX + 30, handY = shoY + 34;
  const tipBaseX = handX + 238, tipBaseY = handY - 168;
  const tipX = tipBaseX + st.bend * 58, tipY = tipBaseY + st.bend * 96;
  const ctrlX = handX + 128, ctrlY = handY - 108 + st.bend * 30;
  // arms to the grip
  c.strokeStyle = '#a84a34'; c.lineWidth = 12;
  c.beginPath(); c.moveTo(shoX + 12, shoY + 14); c.quadraticCurveTo(shoX + 34, shoY + 30, handX + 16, handY + 4); c.stroke();
  c.beginPath(); c.moveTo(shoX + 6, shoY + 20); c.quadraticCurveTo(shoX + 24, shoY + 44, handX - 6, handY + 12); c.stroke();
  c.fillStyle = '#e8b088';
  c.beginPath(); c.arc(handX + 16, handY + 4, 7, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(handX - 6, handY + 12, 7, 0, Math.PI * 2); c.fill();
  // rod blank, tapering, with guides and a reel
  const rodCols = ['#8a5f36', '#7a4a2e', '#33506e', '#b8860b', '#5e2e6e'];
  c.strokeStyle = rodCols[st.gear.rod] || rodCols[0];
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5, t1 = (i + 1) / 5;
    const p0 = quad(handX - 26, handY + 16, ctrlX, ctrlY, tipX, tipY, t0);
    const p1 = quad(handX - 26, handY + 16, ctrlX, ctrlY, tipX, tipY, t1);
    c.lineWidth = 6.5 - i * 1.15;
    c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
  }
  c.fillStyle = '#2c2c34';
  c.beginPath(); c.arc(handX + 2, handY + 18, 10, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c9a86a';
  c.beginPath(); c.arc(handX + 2, handY + 18, 5.5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#2c2c34'; c.lineWidth = 3;
  const crankA = st.reelAngle || 0;
  c.beginPath(); c.moveTo(handX + 2, handY + 18);
  c.lineTo(handX + 2 + Math.cos(crankA) * 15, handY + 18 + Math.sin(crankA) * 15); c.stroke();
  return { tipX, tipY, handX, handY };
}

export function quad(x0, y0, cx, cy, x1, y1, t) {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * cx + t * t * x1,
          u * u * y0 + 2 * u * t * cy + t * t * y1];
}

export function drawLine(c, tipX, tipY, fx, fy, taut, t) {
  const sag = (1 - taut) * 64 + Math.sin(t * 2) * (1 - taut) * 4;
  const path = () => {
    c.beginPath(); c.moveTo(tipX, tipY);
    c.quadraticCurveTo((tipX + fx) / 2, Math.max(tipY, fy) + sag - 30, fx, fy);
  };
  c.strokeStyle = 'rgba(28,42,54,0.4)';
  c.lineWidth = taut > 0.55 ? 4.2 : 3.4;
  path(); c.stroke();
  c.strokeStyle = taut > 0.55 ? 'rgba(255,250,235,0.95)' : 'rgba(240,246,250,0.85)';
  c.lineWidth = taut > 0.55 ? 2.4 : 1.8;
  path(); c.stroke();
}

export function drawBobber(c, x, y, t, bite) {
  const bob = Math.sin(t * 3.2) * 2.4 - (bite ? 7 : 0);
  c.strokeStyle = 'rgba(230,248,252,0.55)'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const r = 12 + ((t * 22 + i * 15) % 44);
    c.globalAlpha = 0.55 * (1 - r / 58);
    c.beginPath(); c.ellipse(x, y + 3, r, r * 0.3, 0, 0, Math.PI * 2); c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = '#e8e2d4';
  c.beginPath(); c.arc(x, y + bob, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#d23b2e';
  c.beginPath(); c.arc(x, y + bob, 8, Math.PI, Math.PI * 2); c.fill();
  c.fillRect(x - 1.6, y + bob - 17, 3.2, 10);
  c.fillStyle = '#ffd54a'; c.beginPath(); c.arc(x, y + bob - 18, 3.6, 0, Math.PI * 2); c.fill();
}

export function splash(c, x, y, t, power) {
  const p = power || 1;
  c.strokeStyle = 'rgba(235,250,252,0.8)'; c.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    const r = (16 + i * 17) * p + Math.sin(t * 6 + i) * 3;
    c.globalAlpha = 0.75 - i * 0.2;
    c.beginPath(); c.ellipse(x, y, r, r * 0.28, 0, 0, Math.PI * 2); c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(240,252,255,0.95)';
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * (0.12 + ((i * 37) % 76) / 100);
    const dist = (26 + ((i * 53) % 58)) * p * (0.75 + 0.25 * Math.sin(t * 9 + i * 2.4));
    const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist * 0.9 + dist * dist * 0.004;
    c.beginPath(); c.arc(x + dx, y + dy, 2 + (i % 3), 0, Math.PI * 2); c.fill();
  }
}

export function panel(c, x, y, w, h, title) {
  c.fillStyle = 'rgba(10,18,26,0.45)'; rr(c, x + 5, y + 7, w, h, 16); c.fill();
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#fdf6e0'); g.addColorStop(1, '#f3e3bc');
  c.fillStyle = g; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = '#8a5f36'; c.lineWidth = 3; rr(c, x, y, w, h, 16); c.stroke();
  if (title) {
    c.fillStyle = '#5a3d24'; rr(c, x, y, w, 46, 16); c.fill();
    c.fillRect(x, y + 30, w, 16);
    text(c, title, x + w / 2, y + 24, 25, '#ffe9a3', 'center', 700);
  }
}

export function coinIcon(c, x, y, r) {
  c.fillStyle = '#f2b824'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#b97e0e'; c.lineWidth = 2; c.stroke();
  uiText(c, '¢', x, y + 1, r * 1.25, '#7a5206', 'center', 900);
}

export { SPECIES, RARITY_COLOR, fmtClock, ZONE_LABEL, zoneOfX };
