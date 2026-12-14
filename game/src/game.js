// The Gilded Creel — a dawn-to-dusk fishing day on a mountain lake.
// Aim, cast, wait for the bite, hook, then win the reeling fight.
import { makeRng, clamp, lerp, pickCatch, SHOP, SPECIES, RARITY_COLOR,
         zoneOfX, ZONE_LABEL, dayTier, fmtClock, WEATHERS, weatherForHour,
         QUESTS, questProgress } from './world.js';
import { W, H, WATER_Y, drawSky, drawWater, drawDock, drawAngler, drawLine,
         drawBobber, drawFishShape, splash, panel, coinIcon, text, uiText, rr,
         drawZoneMarkers, rippleRings } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '7', 10) || 7;

export function freshState(rngSeed) {
  return {
    rng: makeRng(rngSeed), phase: 'aim', panel: null, paused: false,
    hour: 6.2, coins: 25, caught: 0, totalKg: 0, earned: 0, casts: 0,
    best: null, log: {}, gear: { rod: 0, lure: 0, line: 0 },
    weather: WEATHERS[0], aimX: 800, power: 0, powerDir: 1,
    bobber: null, fish: null, catchInfo: null, banner: null, toast: null,
    tension: 0.3, distance: 0, stamina: 1, surging: false, surgeWarn: 0,
    bend: 0.08, reelAngle: 0, waitT: 0, biteT: 0, phaseT: 0, holding: false,
    ambient: [], particles: [], keys: {}, mouseX: 800, mouseY: 420,
    frozen: false, frozenT: 0, message: 'Aim with mouse or ← →, hold to charge the cast.',
    quest: { ...QUESTS[Math.abs(rngSeed) % QUESTS.length], done: false, paid: false },
    streak: 0, bestStreak: 0, perfectHook: false, hookBonus: 0,
  };
}

let st = freshState(seed);
for (let i = 0; i < 7; i++) {
  st.ambient.push({ x: 440 + st.rng() * 760, y: 400 + st.rng() * 210,
    size: 44 + st.rng() * 52, dir: st.rng() < 0.5 ? 1 : -1,
    speed: 9 + st.rng() * 16, phase: st.rng() * 9 });
}

if (shot) stageShot(st, shot);

function resetDay() {
  const keepAmbient = st.ambient;
  st = freshState((Math.random() * 1e9) | 0);
  st.ambient = keepAmbient;
  st.toast = { text: 'A new dawn. The lake is yours.', until: performance.now() / 1000 + 3 };
}

// ---------- flow ----------
function startCharge() {
  if (st.phase !== 'aim' || st.panel || st.paused) return;
  st.phase = 'charging'; st.power = 0; st.powerDir = 1; st.phaseT = 0;
}
function releaseCast() {
  if (st.phase !== 'charging') return;
  const reach = 0.35 + st.power * 0.65;
  const targetX = clamp(430 + (st.aimX - 430) * reach + st.power * 130, 430, 1205);
  const targetY = WATER_Y + 34 + (targetX - 430) / 775 * 190;
  st.bobber = { x: 470, y: 300, tx: targetX, ty: targetY, t: 0, landed: false };
  st.phase = 'flying'; st.phaseT = 0; st.casts++;
  st.hour = Math.min(19, st.hour + 0.32);
  sfx.cast();
}
function landBobber() {
  st.bobber.landed = true; st.phase = 'waiting'; st.phaseT = 0;
  const zone = zoneOfX(st.bobber.tx);
  const lureMul = 1 - st.gear.lure * 0.13;
  st.waitT = (2.2 + st.rng() * 4.2) * lureMul / st.weather.biteMul;
  st.fish = { x: st.bobber.tx + (st.rng() < 0.5 ? -260 : 260), y: st.bobber.ty + 66,
              size: 74, dir: 1, approaching: true };
  st.message = 'Bobber down in the ' + ZONE_LABEL[zone].toLowerCase() + '. Watch it…';
  sfx.plip();
}
function startBite() {
  st.phase = 'bite'; st.biteT = 0; st.phaseT = 0;
  st.catchInfo = pickCatch(st.rng, zoneOfX(st.bobber.tx), st.gear.lure, st.hour);
  sfx.bite();
}
function hookFish() {
  if (st.phase !== 'bite') return;
  // Strike inside the gold window for a perfect hook: streak + coin bonus.
  st.perfectHook = st.biteT <= 0.35;
  if (st.perfectHook) {
    st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak);
    st.hookBonus = 6 + st.streak * 3;
  } else { st.streak = 0; st.hookBonus = 0; }
  st.phase = 'fight'; st.phaseT = 0;
  st.distance = clamp((st.bobber.tx - 400) / 8, 26, 96);
  st.tension = 0.42; st.stamina = 1; st.surging = false; st.surgeWarn = 0;
  st.nextSurge = 1.6 + st.rng() * 2.2;
  const sp = st.catchInfo.species;
  st.fish = { x: st.bobber.tx, y: st.bobber.ty + 52,
              size: 62 + st.catchInfo.kg * 13, dir: -1, leap: 0 };
  st.message = st.perfectHook
    ? '⚡ PERFECT HOOK ×' + st.streak + '! Hold to reel — stay in the green.'
    : 'Hooked! Hold to reel — keep tension in the green.';
  sfx.hook(); sfx.splash();
  if (st.perfectHook) sfx.perfect();
}
function missBite() {
  st.phase = 'aim'; st.bobber = null; st.fish = null; st.bend = 0.08;
  st.streak = 0; st.perfectHook = false; st.hookBonus = 0;
  st.message = 'It spat the hook. Cast again.';
  st.toast = { text: 'Too slow — the fish is gone.', until: now() + 2.4 };
  sfx.escape(); maybeDayEnd();
}
function landFish() {
  const ci = st.catchInfo;
  st.phase = 'landed'; st.phaseT = 0;
  const bonus = st.perfectHook ? st.hookBonus : 0;
  st.caught++; st.totalKg += ci.kg;
  st.coins += ci.coins + bonus; st.earned += ci.coins + bonus;
  if (!ci.junk && (!st.best || ci.kg > st.best.kg)) st.best = { name: ci.name, kg: ci.kg };
  const entry = st.log[ci.id] || { count: 0, kg: 0, best: 0 };
  entry.count++; entry.kg += ci.kg; entry.best = Math.max(entry.best, ci.kg);
  st.log[ci.id] = entry;
  st.banner = { title: ci.name, rarity: ci.rarity,
    sub: (ci.junk ? ci.rarity + '  ·  +' + ci.coins + ' coins'
      : ci.rarity + '  ·  ' + ci.kg.toFixed(2) + ' kg  ·  +' + ci.coins + ' coins')
      + (bonus ? '  ·  ⚡+' + bonus + ' hook bonus' : ''),
    blurb: ci.blurb, color: RARITY_COLOR[ci.rarity] };
  st.message = st.perfectHook
    ? 'Perfect hook pays off — ' + ci.name + ' makes ' + st.caught + ' in the creel.'
    : ci.name + ' in the creel — ' + st.caught + ' caught today.';
  checkQuest();
  st.fish = { x: 560, y: 330, size: 66 + ci.kg * 13, dir: -1, leap: 1 };
  burst(560, 380, ci.rarity === 'Legendary' || ci.rarity === 'Treasure' ? 46 : 24);
  if (ci.rarity === 'Legendary' || ci.rarity === 'Epic' || ci.rarity === 'Treasure') sfx.rare();
  else sfx.landed();
  sfx.splash();
}
function loseFish(why) {
  st.phase = 'aim'; st.bobber = null; st.fish = null; st.bend = 0.08; st.banner = null;
  st.streak = 0; st.perfectHook = false; st.hookBonus = 0;
  st.message = why;
  st.toast = { text: why, until: now() + 2.6 };
  if (why.includes('snapped')) sfx.snap(); else sfx.escape();
  maybeDayEnd();
}
function checkQuest() {
  if (!st.quest.done && questProgress(st.quest, st).done) {
    st.quest.done = true;
    st.toast = { text: '🎯 Quest complete! +' + st.quest.bonus + '¢ pays at dusk.',
      until: now() + 3.2 };
    sfx.quest();
  }
}
function maybeDayEnd() {
  if (st.hour >= 18.95 && st.phase === 'aim') {
    st.phase = 'dayend'; st.hour = 19; sfx.dusk();
    if (st.quest.done && !st.quest.paid) {
      st.quest.paid = true;
      st.coins += st.quest.bonus; st.earned += st.quest.bonus;
    }
  }
}
function burst(x, y, n) {
  for (let i = 0; i < n; i++) {
    st.particles.push({ x, y, vx: (st.rng() - 0.5) * 260, vy: -60 - st.rng() * 230,
      life: 0.9 + st.rng() * 0.7, gold: st.rng() < 0.5 });
  }
}
function now() { return performance.now() / 1000; }

// ---------- update ----------
let lastTs = 0, reelTickT = 0;
function update(dt, t) {
  for (const f of st.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 410) f.dir = 1;
    f.y += Math.sin(t * 0.8 + f.phase) * 6 * dt;
  }
  st.particles = st.particles.filter((p) => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    return p.life > 0;
  });
  // weather label + bite rate always follow the clock (even frozen shots)
  st.weather = weatherForHour(st.hour);
  if (st.paused || st.frozen) return;
  st.phaseT += dt;
  if (st.keys.ArrowLeft) st.aimX = clamp(st.aimX - 420 * dt, 450, 1190);
  if (st.keys.ArrowRight) st.aimX = clamp(st.aimX + 420 * dt, 450, 1190);

  if (st.phase === 'charging') {
    st.power += st.powerDir * dt * 1.15;
    if (st.power >= 1) { st.power = 1; st.powerDir = -1; }
    if (st.power <= 0) { st.power = 0; st.powerDir = 1; }
    st.bend = 0.1 + st.power * 0.22;
  } else if (st.phase === 'flying' && st.bobber) {
    st.bobber.t += dt / 0.85;
    const k = Math.min(1, st.bobber.t);
    st.bobber.x = lerp(470, st.bobber.tx, k);
    st.bobber.y = lerp(300, st.bobber.ty, k) - Math.sin(k * Math.PI) * 190;
    st.bend = lerp(st.bend, 0.12, dt * 5);
    if (k >= 1) landBobber();
  } else if (st.phase === 'waiting') {
    st.bend = 0.12 + Math.sin(t * 2) * 0.015;
    if (st.fish) {
      const dx = st.bobber.tx - st.fish.x;
      st.fish.dir = dx >= 0 ? 1 : -1;
      st.fish.x += clamp(dx, -70 * dt, 70 * dt);
      st.fish.y = st.bobber.ty + 62 + Math.sin(t * 2.4) * 7;
    }
    if (st.phaseT > st.waitT - 0.9 && st.phaseT < st.waitT && Math.random() < dt * 2) sfx.nibble();
    if (st.phaseT >= st.waitT) startBite();
  } else if (st.phase === 'bite') {
    st.biteT += dt;
    st.bend = 0.34 + Math.sin(t * 26) * 0.05;
    if (st.fish) st.fish.y = st.bobber.ty + 44 + Math.sin(t * 18) * 5;
    if (st.biteT > 1.05) missBite();
  } else if (st.phase === 'fight') {
    updateFight(dt, t);
  } else if (st.phase === 'landed') {
    st.bend = lerp(st.bend, 0.55, dt * 4);
    if (st.fish) st.fish.y = 330 + Math.sin(Math.min(1, st.phaseT / 0.9) * Math.PI) * -46;
    if (st.phaseT > 3.4) {
      st.phase = 'aim'; st.bobber = null; st.fish = null; st.banner = null; st.bend = 0.08;
      st.message = 'Aim with mouse or ← →, hold to charge the cast.';
      maybeDayEnd();
    }
  } else if (st.phase === 'aim') {
    st.bend = lerp(st.bend, 0.08, dt * 5);
  }
}

function updateFight(dt, t) {
  const ci = st.catchInfo;
  const rod = st.gear.rod, line = st.gear.line;
  st.nextSurge -= dt;
  if (!st.surging && st.nextSurge < 0.75 && st.nextSurge > 0) st.surgeWarn = 1;
  if (!st.surging && st.nextSurge <= 0) {
    st.surging = true; st.surgeT = 0.8 + st.rng() * 0.9; st.surgeWarn = 0;
    sfx.splash();
  }
  if (st.surging) {
    st.surgeT -= dt;
    if (st.surgeT <= 0) { st.surging = false; st.nextSurge = 1.8 + st.rng() * 2.6 - ci.fight; }
  }
  const surgePull = st.surging ? 0.34 * ci.fight : 0.05 * ci.fight;
  if (st.holding) {
    st.tension += dt * (0.30 + surgePull * 1.5 - rod * 0.028);
    st.distance -= dt * (7.5 + rod * 1.7) * (st.surging ? 0.25 : 1);
    st.stamina -= dt * 0.055 * (1 + rod * 0.15);
    st.reelAngle += dt * 14;
    reelTickT -= dt;
    if (reelTickT <= 0) { sfx.reelTick(); reelTickT = 0.09; }
  } else {
    st.tension -= dt * 0.34;
    st.distance += dt * (st.surging ? 6.5 * ci.fight : 1.1);
    st.stamina -= dt * 0.012;
  }
  st.tension = clamp(st.tension, 0, 1.08);
  st.distance = clamp(st.distance, 0, 130);
  st.stamina = clamp(st.stamina, 0, 1);
  st.bend = 0.25 + st.tension * 0.75;
  const fx = 400 + st.distance * 8.2;
  st.fish.x = fx + Math.sin(t * 3.1) * 16;
  st.fish.y = 470 + Math.sin(t * 4.3) * 34 - (st.surging ? Math.abs(Math.sin(t * 5)) * 60 : 0);
  st.fish.dir = -1; // head toward the angler: line ends at the mouth
  if (st.tension >= 1) return loseFish('The line snapped! Ease off during a surge.');
  if (st.distance >= 128) return loseFish('It ran to deep water and shook free.');
  if (st.distance <= 4 || st.stamina <= 0) return landFish();
}

// ---------- drawing ----------
function draw(t) {
  drawSky(ctx, st, t);
  drawWater(ctx, st, t);
  drawDock(ctx, st, t);
  const rod = drawAngler(ctx, st, t);
  drawSceneFishAndLine(rod, t);
  if (st.weather.tint) { ctx.fillStyle = st.weather.tint; ctx.fillRect(0, 56, W, 592); }
  drawParticles();
  drawHud(t);
  drawQuestChip();
  drawBottomBar(t);
  if (st.banner && st.phase === 'landed') drawBanner();
  if (st.panel === 'log' || st.panel === 'shop' || st.panel === 'logshop') drawLogShop();
  if (st.panel === 'help') drawHelp();
  if (st.phase === 'dayend') drawDayEnd(t);
  if (st.paused) {
    ctx.fillStyle = 'rgba(10,16,24,0.55)'; ctx.fillRect(0, 0, W, H);
    text(ctx, 'Paused', W / 2, H / 2 - 16, 52, '#ffe9a3', 'center');
    uiText(ctx, 'Press P or Esc to keep fishing', W / 2, H / 2 + 34, 21, '#e8f2f2', 'center');
  }
  if (st.toast && now() < st.toast.until && !st.frozen) {
    ctx.fillStyle = 'rgba(20,28,36,0.88)'; rr(ctx, W / 2 - 260, 70, 520, 42, 21); ctx.fill();
    uiText(ctx, st.toast.text, W / 2, 92, 19, '#ffe9a3', 'center', 700);
  }
}

function drawSceneFishAndLine(rod, t) {
  const phase = st.phase;
  if (phase === 'aim' || phase === 'charging') {
    drawZoneMarkers(ctx, st, t);
    // aim marker + dotted cast arc preview
    const ax = st.aimX, ay = WATER_Y + 34 + (ax - 430) / 775 * 190;
    ctx.strokeStyle = 'rgba(255,233,163,0.9)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 8]);
    ctx.beginPath(); ctx.moveTo(rod.tipX, rod.tipY);
    ctx.quadraticCurveTo((rod.tipX + ax) / 2, Math.min(rod.tipY, ay) - 150, ax, ay);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(ax, ay, 26 + Math.sin(t * 4) * 4, 9, 0, 0, Math.PI * 2); ctx.stroke();
    // zone name lives on the water markers above; no duplicate label here
    drawLine(ctx, rod.tipX, rod.tipY, rod.tipX + 26, rod.tipY + 66, 0.1, t);
    drawBobber(ctx, rod.tipX + 26, rod.tipY + 70, t, false);
    if (phase === 'charging') drawPowerMeter();
  }
  if (phase === 'flying' && st.bobber) {
    drawLine(ctx, rod.tipX, rod.tipY, st.bobber.x, st.bobber.y, 0.35, t);
    drawBobber(ctx, st.bobber.x, st.bobber.y, t, false);
  }
  if ((phase === 'waiting' || phase === 'bite') && st.bobber) {
    drawLine(ctx, rod.tipX, rod.tipY, st.bobber.tx, st.bobber.ty, phase === 'bite' ? 0.75 : 0.25, t);
    if (st.fish) {
      const sp = st.catchInfo && st.catchInfo.species;
      if (sp && phase === 'bite') drawFishShape(ctx, st.fish.x, st.fish.y, 96, st.fish.dir, sp.body, sp.fin, t * 9, sp.pattern, false);
      else if (st.fish) drawFishShape(ctx, st.fish.x, st.fish.y, 88, st.fish.dir, 'rgba(18,54,68,0.7)', 'rgba(18,54,68,0.7)', t * 7, null, true);
    }
    drawBobber(ctx, st.bobber.tx, st.bobber.ty, t, phase === 'bite');
    if (phase === 'bite') {
      const bx = st.bobber.tx, by = st.bobber.ty - 74 + Math.sin(t * 14) * 4;
      ctx.fillStyle = '#d23b2e'; ctx.beginPath(); ctx.arc(bx, by, 25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 3.4; ctx.stroke();
      uiText(ctx, '!', bx, by + 2, 36, '#ffffff', 'center', 900);
      splash(ctx, st.bobber.tx, st.bobber.ty + 6, t, 0.8);
      if (st.biteT <= 0.35) {
        ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(bx, by, 34 - st.biteT * 18, 0, Math.PI * 2); ctx.stroke();
        uiText(ctx, '⚡ PERFECT WINDOW!', bx, by - 46, 24, '#ffd54a', 'center', 900);
      } else {
        uiText(ctx, 'CLICK / SPACE — HOOK IT!', bx, by - 46, 24, '#ffffff', 'center', 900);
      }
    }
  }
  if ((phase === 'fight' || phase === 'landed' || phase === 'dayend' || st.panel === 'logshop') && st.fish && st.catchInfo) {
    const sp = st.catchInfo.species;
    const f = st.fish;
    const angle = f.angle || (phase === 'fight' ? Math.sin(t * 4) * 0.16 : -0.4);
    // mouth is at the head end (+dir), rotated with the leaping body
    const lx = f.dir * f.size * 0.52;
    const mouthX = f.x + lx * Math.cos(angle);
    const mouthY = f.y + lx * Math.sin(angle);
    if (f.y < WATER_Y + 60) {
      // soft shadow/reflection on the surface under a leaping fish
      ctx.fillStyle = 'rgba(14,40,54,0.35)';
      ctx.beginPath();
      ctx.ellipse(f.x, WATER_Y + 22, f.size * 0.52, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLine(ctx, rod.tipX, rod.tipY, mouthX, mouthY, phase === 'fight' ? 0.65 + st.tension * 0.35 : 0.92, t);
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(angle);
    ctx.translate(-f.x, -f.y);
    if (sp) drawFishShape(ctx, f.x, f.y, f.size, f.dir, sp.body, sp.fin, t * 10, sp.pattern, false);
    else drawJunk(ctx, f.x, f.y, st.catchInfo.id, t);
    ctx.restore();
    if (f.y < WATER_Y + 46) {
      // splash rings where the tail left the water, behind the fish
      const tailX = f.x - lx * 1.25 * Math.cos(angle);
      splash(ctx, tailX, WATER_Y + 16, t, 1.25);
      rippleRings(ctx, tailX, WATER_Y + 18, t, 1.15);
    } else {
      splash(ctx, f.x, Math.min(f.y + 30, 620), t, 0.85);
      rippleRings(ctx, f.x, WATER_Y + 30, t, 0.95);
    }
    if (phase === 'fight' && st.surgeWarn) {
      uiText(ctx, '⚠ IT IS ABOUT TO SURGE — EASE OFF!', f.x, f.y - 96, 23, '#ffb347', 'center', 900);
    }
    if (phase === 'fight' && st.surging) {
      uiText(ctx, 'SURGE! LET GO OF THE REEL!', f.x, f.y - 96, 24, '#ff7a5c', 'center', 900);
    }
  }
}

function drawJunk(c, x, y, id, t) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 3) * 0.2);
  if (id === 'boot') {
    c.fillStyle = '#5a4632';
    c.fillRect(-14, -46, 30, 52); c.fillRect(-14, -2, 52, 18);
    c.fillStyle = '#3d2f20'; c.fillRect(-14, 12, 52, 8);
  } else if (id === 'locket' || id === 'coinpurse') {
    c.fillStyle = '#f2b824'; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#b97e0e'; c.lineWidth = 4; c.stroke();
    uiText(c, '✦', 0, 2, 30, '#7a5206', 'center', 900);
  } else {
    c.fillStyle = '#8a8f8c'; rr(c, -20, -30, 40, 58, 6); c.fill();
    c.fillStyle = '#b0563a'; c.fillRect(-20, -8, 40, 18);
  }
  c.restore();
}

function drawParticles() {
  for (const p of st.particles) {
    ctx.fillStyle = p.gold ? 'rgba(255,213,74,0.95)' : 'rgba(235,250,252,0.9)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.gold ? 3.4 : 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPowerMeter() {
  const x = 470, y = 596, w = 340, h = 24;
  ctx.fillStyle = 'rgba(16,26,34,0.85)'; rr(ctx, x - 8, y - 34, w + 16, 70, 12); ctx.fill();
  uiText(ctx, 'CAST POWER — release to throw', x + w / 2, y - 16, 16, '#ffe9a3', 'center', 800);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#7fd08a'); g.addColorStop(0.65, '#ffd54a'); g.addColorStop(1, '#ff7a5c');
  ctx.fillStyle = '#2c3a44'; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.fillStyle = g; rr(ctx, x, y, Math.max(10, w * st.power), h, 10); ctx.fill();
}

function drawQuestChip() {
  const q = st.quest, p = questProgress(q, st);
  const x = 20, y = 68, w = 330, h = 48;
  ctx.fillStyle = 'rgba(18,28,38,0.88)'; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = p.done ? '#57b368' : '#c9a86a'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  uiText(ctx, '🎯 QUEST OF THE DAY', x + 14, y + 15, 13, '#ffd54a', 'left', 900);
  uiText(ctx, '+' + q.bonus + '¢ at dusk', x + w - 14, y + 15, 13, '#bcd6de', 'right', 700);
  const prog = q.kind === 'kg' ? p.cur.toFixed(1) + '/' + p.target + ' kg'
    : p.cur + '/' + p.target;
  uiText(ctx, q.label + '  ·  ' + prog + (p.done ? '  ✓ done' : ''),
    x + 14, y + 35, 15.5, p.done ? '#7fd08a' : '#f2e8ce', 'left', 800);
}

function drawHud(t) {
  ctx.fillStyle = 'rgba(18,28,38,0.92)'; ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#c9a86a'; ctx.fillRect(0, 56, W, 3);
  text(ctx, 'The Gilded Creel', 22, 29, 27, '#ffe9a3', 'left');
  // clock + sun arc
  uiText(ctx, '☀ ' + fmtClock(st.hour), 330, 29, 24, '#ffffff', 'left', 800);
  ctx.strokeStyle = 'rgba(255,233,163,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(492, 42, 30, Math.PI, 0); ctx.stroke();
  const dayT = clamp((st.hour - 6) / 13, 0, 1);
  ctx.fillStyle = '#ffd54a';
  ctx.beginPath(); ctx.arc(492 - Math.cos(dayT * Math.PI) * 30, 42 - Math.sin(dayT * Math.PI) * 30, 6, 0, Math.PI * 2); ctx.fill();
  uiText(ctx, st.weather.name, 536, 29, 17, '#bcd6de', 'left', 600);
  // caught counter — big and labelled
  ctx.fillStyle = '#274b63'; rr(ctx, 700, 7, 212, 42, 12); ctx.fill();
  ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2; rr(ctx, 700, 7, 212, 42, 12); ctx.stroke();
  uiText(ctx, '🐟 CAUGHT: ' + st.caught, 806, 29, 26, '#ffffff', 'center', 900);
  uiText(ctx, 'Creel ' + st.totalKg.toFixed(1) + ' kg', 928, 29, 19, '#bcd6de', 'left', 700);
  coinIcon(ctx, 1062, 28, 13);
  uiText(ctx, String(st.coins), 1084, 29, 25, '#ffd54a', 'left', 900);
  uiText(ctx, (isMuted() ? '🔇 M' : '🔊 M') + '  ·  H help', 1258, 29, 16, '#8fb0bc', 'right', 600);
}

function drawBottomBar(t) {
  ctx.fillStyle = 'rgba(18,28,38,0.94)'; ctx.fillRect(0, 632, W, 88);
  ctx.fillStyle = '#c9a86a'; ctx.fillRect(0, 632, W, 3);
  uiText(ctx, st.message, 24, 656, st.phase === 'fight' ? 18 : 19, '#f2e8ce', 'left', 700);
  const rodName = SHOP[0].desc[st.gear.rod], lureName = SHOP[1].desc[st.gear.lure];
  uiText(ctx, 'Rod: ' + rodName + '   ·   Lure: ' + lureName + '   ·   Line Lv ' + (st.gear.line + 1)
    + (st.streak >= 2 ? '   ·   🔥 streak ×' + st.streak : ''),
    24, 684, 15, '#8fb0bc', 'left', 600);
  if (st.phase === 'fight') drawFightMeters();
  else {
    drawButton(892, 652, 112, 48, '📖 Log (L)', st.panel === 'log');
    drawButton(1016, 652, 112, 48, '🛒 Shop (B)', st.panel === 'shop');
    drawButton(1140, 652, 116, 48, '❓ Help (H)', st.panel === 'help');
  }
}
function drawButton(x, y, w, h, label, active) {
  ctx.fillStyle = active ? '#c98a2e' : '#274b63'; rr(ctx, x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 11); ctx.stroke();
  uiText(ctx, label, x + w / 2, y + h / 2 + 1, 18, '#ffffff', 'center', 800);
}

function drawFightMeters() {
  // tension meter with labelled zones, stacked above the reel state
  const x = 540, y = 660, w = 400, h = 20;
  const safeHi = 0.72 + st.gear.line * 0.045;
  uiText(ctx, 'LINE TENSION', x, 648, 14, '#ffe9a3', 'left', 800);
  ctx.fillStyle = '#2c3a44'; rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = '#3d7a96'; rr(ctx, x, y, w * 0.3, h, 9); ctx.fill();
  ctx.fillStyle = '#57b368'; ctx.fillRect(x + w * 0.3, y, w * (safeHi - 0.3), h);
  ctx.fillStyle = '#e0a83a'; ctx.fillRect(x + w * safeHi, y, w * (0.9 - safeHi), h);
  ctx.fillStyle = '#d23b2e'; rr(ctx, x + w * 0.9, y, w * 0.1, h, 9); ctx.fill();
  uiText(ctx, 'slack', x + w * 0.15, y + 10, 12.5, '#ffffff', 'center', 700);
  uiText(ctx, 'GREEN = SAFE', x + w * (0.3 + safeHi) / 2, y + 10, 13.5, '#ffffff', 'center', 900);
  uiText(ctx, 'SNAP!', x + w * 0.95, y + 10, 12.5, '#ffffff', 'center', 900);
  const nx = x + clamp(st.tension, 0, 1) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(nx, y - 2); ctx.lineTo(nx - 7, y - 11); ctx.lineTo(nx + 7, y - 11); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, y - 2, 4, h + 4);
  uiText(ctx, st.holding ? 'REELING…' : 'HOLD click / Space to reel', x, 698, 16,
    st.holding ? '#7fd08a' : '#ffe9a3', 'left', 800);
  // distance + stamina, each on its own row
  uiText(ctx, 'Distance ' + Math.max(0, Math.round(st.distance)) + ' m', 972, 648, 16, '#ffffff', 'left', 800);
  ctx.fillStyle = '#2c3a44'; rr(ctx, 972, 660, 284, 12, 6); ctx.fill();
  ctx.fillStyle = '#6db3f2'; rr(ctx, 972, 660, Math.max(6, 284 * clamp(1 - st.distance / 130, 0, 1)), 12, 6); ctx.fill();
  uiText(ctx, 'Fish stamina', 972, 694, 14, '#bcd6de', 'left', 700);
  ctx.fillStyle = '#2c3a44'; rr(ctx, 1078, 688, 178, 12, 6); ctx.fill();
  ctx.fillStyle = st.stamina > 0.35 ? '#ffd54a' : '#ff7a5c';
  rr(ctx, 1078, 688, Math.max(5, 178 * st.stamina), 12, 6); ctx.fill();
}

function drawBanner() {
  const b = st.banner;
  const stars = { Common: 1, Uncommon: 2, Rare: 3, Epic: 4, Legendary: 5,
    Junk: 1, Treasure: 4 }[b.rarity] || 1;
  const x = W / 2 - 272, y = 80, w = 544, h = 138;
  ctx.fillStyle = 'rgba(10,18,26,0.45)'; rr(ctx, x + 5, y + 6, w, h, 16); ctx.fill();
  panel(ctx, x, y, w, h, null);
  uiText(ctx, '★'.repeat(stars) + '☆'.repeat(5 - stars) + '  CAUGHT  ' +
    '★'.repeat(stars) + '☆'.repeat(5 - stars), W / 2, y + 22, 16, '#b8860b', 'center', 900);
  text(ctx, b.title, W / 2, y + 54, 39, '#3a2a16', 'center');
  uiText(ctx, b.sub, W / 2, y + 88, 19.5, '#6e4a2a', 'center', 800);
  if (b.blurb) {
    ctx.font = 'italic 600 17px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#8a6a44';
    ctx.fillText('“' + b.blurb + '”', W / 2, y + 116);
  }
}

function drawLogShop() {
  const both = st.panel === 'logshop';
  const x = both ? 468 : 330, y = 78, w = both ? 772 : 620, h = 540;
  panel(ctx, x, y, w, h, both ? '📖 Catch Log  ·  🛒 Tackle Shop' : st.panel === 'log' ? '📖 Catch Log' : '🛒 Tackle Shop');
  const logW = both ? 378 : w - 48;
  if (st.panel === 'log' || both) drawLogRows(x + 22, y + 62, logW);
  if (st.panel === 'shop' || both) drawShopRows(both ? x + 426 : x + 24, y + 62, both ? 324 : w - 48);
  // day totals strip
  ctx.fillStyle = '#5a3d24'; rr(ctx, x + 20, y + h - 58, w - 40, 42, 11); ctx.fill();
  uiText(ctx, 'Today: ' + st.caught + ' caught · ' + st.totalKg.toFixed(1) +
    ' kg creel · ' + st.earned + ' coins earned' +
    (st.best ? ' · Best: ' + st.best.name + ' ' + st.best.kg.toFixed(2) + ' kg' : ''),
    x + w / 2, y + h - 37, both ? 16 : 18, '#ffe9a3', 'center', 800);
}

function drawLogRows(x, y, w) {
  uiText(ctx, 'Species', x, y, 15, '#8a5f36', 'left', 800);
  uiText(ctx, 'Caught', x + w - 104, y, 15, '#8a5f36', 'center', 800);
  uiText(ctx, 'Best', x + w - 34, y, 15, '#8a5f36', 'center', 800);
  SPECIES.forEach((sp, i) => {
    const ry = y + 34 + i * 39;
    const entry = st.log[sp.id];
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(138,95,54,0.10)'; rr(ctx, x - 6, ry - 18, w + 12, 36, 8); ctx.fill(); }
    drawFishShape(ctx, x + 34, ry, 52, 1, entry ? sp.body : '#b9b2a2', entry ? sp.fin : '#9a9484', 2, entry ? sp.pattern : null, !entry);
    uiText(ctx, entry ? sp.name : '??? — not caught yet', x + 70, ry - 7, 15.5,
      entry ? '#3a2a16' : '#9a8f7a', 'left', 800);
    uiText(ctx, sp.rarity + ' · ' + ZONE_LABEL[sp.zone], x + 70, ry + 11, 12.5, RARITY_COLOR[sp.rarity] === '#b8c4c0' ? '#7a8a84' : shadeText(sp.rarity), 'left', 700);
    uiText(ctx, entry ? '× ' + entry.count : '× 0', x + w - 104, ry, 19, '#3a2a16', 'center', 900);
    uiText(ctx, entry ? entry.best.toFixed(2) + ' kg' : '—', x + w - 34, ry, 15.5, '#6e4a2a', 'center', 700);
  });
}
function shadeText(rarity) {
  return { Uncommon: '#3d8a4a', Rare: '#2e6fb0', Epic: '#7a4ab0', Legendary: '#b8860b' }[rarity] || '#7a8a84';
}

function drawShopRows(x, y, w) {
  coinIcon(ctx, x + 14, y, 12);
  uiText(ctx, 'You have ' + st.coins + ' coins', x + 34, y, 19, '#6e4a2a', 'left', 800);
  SHOP.forEach((item, i) => {
    const ry = y + 34 + i * 118;
    const lvl = st.gear[item.id];
    const maxed = lvl >= item.max;
    const price = maxed ? null : item.prices[lvl];
    ctx.fillStyle = 'rgba(255,252,240,0.75)'; rr(ctx, x, ry, w, 106, 13); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; rr(ctx, x, ry, w, 106, 13); ctx.stroke();
    uiText(ctx, (i + 1) + '. ' + item.name + ' — ' + item.desc[lvl], x + 14, ry + 20, 17.5, '#3a2a16', 'left', 900);
    uiText(ctx, item.effect, x + 14, ry + 42, 14, '#7a6a4e', 'left', 600);
    for (let p = 0; p < item.max; p++) {
      ctx.fillStyle = p < lvl ? '#57b368' : '#d8cbb0';
      rr(ctx, x + 14 + p * 32, ry + 54, 26, 11, 5); ctx.fill();
    }
    uiText(ctx, 'Lv ' + (lvl + 1) + '/' + (item.max + 1), x + 148, ry + 60, 14.5, '#6e4a2a', 'left', 800);
    if (maxed) {
      uiText(ctx, 'MAX ✓', x + w - 14, ry + 66, 20, '#3d8a4a', 'right', 900);
    } else {
      const afford = st.coins >= price;
      ctx.fillStyle = afford ? '#57b368' : '#c9bfa8'; rr(ctx, x + w - 110, ry + 48, 96, 38, 11); ctx.fill();
      uiText(ctx, 'Buy · ' + price + '¢', x + w - 62, ry + 68, 17.5, '#ffffff', 'center', 900);
      uiText(ctx, 'next: ' + item.desc[lvl + 1], x + 14, ry + 82, 13, '#7a6a4e', 'left', 600);
    }
  });
  uiText(ctx, 'Press 1 / 2 / 3 to buy · B or Esc to close', x + w / 2, y + 400, 14.5, '#8a7a5c', 'center', 700);
}

function drawHelp() {
  const x = 330, y = 104, w = 620, h = 486;
  panel(ctx, x, y, w, h, 'How to fish');
  const lines = [
    ['🎯 Aim', 'Mouse or ← → chooses where the bobber lands.'],
    ['🏹 Cast', 'Hold click / Space to charge power, release to throw.'],
    ['👀 Wait', 'Fish shadows circle the bobber. Nibbles tease you.'],
    ['❗ Hook', 'Red ! = strike fast! Gold window = ⚡ perfect hook, streak bonus.'],
    ['🎣 Reel', 'Hold to reel. Keep tension in the GREEN zone.'],
    ['🌊 Surge', 'Warning flash = fish is about to run. Let go, or snap!'],
    ['📖 Log & shop', 'L = catch log, B = tackle shop (keys 1-3 buy).'],
    ['🎯 Quest', 'One quest a day (top-left chip). Bonus coins pay at dusk.'],
    ['🌅 The day', '06:00–19:00. Every cast costs time. Fill the creel!'],
    ['⌨ Keys', 'P pause · M mute · H help · Esc close panels'],
  ];
  lines.forEach(([a, b], i) => {
    const ry = y + 80 + i * 41;
    uiText(ctx, a, x + 36, ry, 19, '#5a3d24', 'left', 900);
    uiText(ctx, b, x + 196, ry, 17.5, '#3a2a16', 'left', 600);
  });
}

function drawDayEnd(t) {
  const tier = dayTier(st.caught, st.totalKg, st.earned);
  const x = 356, y = 102, w = 568, h = 474;
  panel(ctx, x, y, w, h, '🌇 Dusk — the day is counted');
  uiText(ctx, '★'.repeat(tier.stars) + '☆'.repeat(5 - tier.stars), x + w / 2, y + 86, 38, '#e0a83a', 'center', 900);
  text(ctx, tier.title, x + w / 2, y + 126, 34, '#3a2a16', 'center');
  const rows = [
    ['Fish caught', String(st.caught)],
    ['Creel weight', st.totalKg.toFixed(1) + ' kg'],
    ['Coins earned', st.earned + ' ¢'],
    ['Best catch', st.best ? st.best.name + ' · ' + st.best.kg.toFixed(2) + ' kg' : '—'],
    ['Casts made', String(st.casts)],
    ['🎯 Quest of the day',
      st.quest.done ? '✓ done · +' + st.quest.bonus + ' ¢' : 'not done'],
  ];
  rows.forEach(([a, b], i) => {
    const ry = y + 170 + i * 39;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(138,95,54,0.10)'; rr(ctx, x + 40, ry - 17, w - 80, 35, 8); ctx.fill(); }
    uiText(ctx, a, x + 64, ry, 20, '#6e4a2a', 'left', 700);
    uiText(ctx, b, x + w - 64, ry, 21, '#3a2a16', 'right', 900);
  });
  ctx.fillStyle = '#57b368'; rr(ctx, x + w / 2 - 164, y + h - 68, 328, 50, 13); ctx.fill();
  uiText(ctx, '▶ Play again — new dawn', x + w / 2, y + h - 42, 20, '#ffffff', 'center', 900);
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function pressAction() {
  if (st.frozen) return;
  if (st.phase === 'dayend') { resetDay(); return; }
  if (st.panel) return;
  if (st.phase === 'aim') startCharge();
  else if (st.phase === 'bite') hookFish();
  else if (st.phase === 'fight') st.holding = true;
  else if (st.phase === 'landed' && st.phaseT > 0.7) st.phaseT = 99;
}
function releaseAction() {
  if (st.phase === 'charging') releaseCast();
  st.holding = false;
}
canvas.addEventListener('pointermove', (e) => {
  if (st.frozen) return; // staged screenshot scenes stay put
  const p = canvasPos(e); st.mouseX = p.x; st.mouseY = p.y;
  if (st.phase === 'aim' || st.phase === 'charging') st.aimX = clamp(p.x, 450, 1190);
});
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e);
  if (handleClick(p.x, p.y)) return;
  pressAction();
});
window.addEventListener('pointerup', releaseAction);

function handleClick(x, y) {
  if (st.frozen) return false;
  if (st.phase === 'dayend') {
    if (x > 476 && x < 804 && y > 508 && y < 558) { resetDay(); return true; }
    return false;
  }
  if (y > 652 && y < 700 && st.phase !== 'fight') {
    if (x > 892 && x < 1004) { togglePanel('log'); return true; }
    if (x > 1016 && x < 1128) { togglePanel('shop'); return true; }
    if (x > 1140 && x < 1256) { togglePanel('help'); return true; }
  }
  if ((st.panel === 'shop') && x > 330 && x < 950) {
    for (let i = 0; i < 3; i++) {
      const ry = 78 + 62 + 34 + i * 118;
      if (y > ry + 48 && y < ry + 86 && x > 816) { buy(SHOP[i].id); return true; }
    }
  }
  if (st.panel) { st.panel = null; return true; }
  return false;
}
function togglePanel(name) {
  st.panel = st.panel === name ? null : name;
  sfx.click();
}
function buy(id) {
  const item = SHOP.find((s) => s.id === id);
  const lvl = st.gear[id];
  if (lvl >= item.max) { sfx.denied(); return; }
  const price = item.prices[lvl];
  if (st.coins < price) {
    sfx.denied();
    st.toast = { text: 'Not enough coins for the ' + item.desc[lvl + 1] + '.', until: now() + 2.2 };
    return;
  }
  st.coins -= price; st.gear[id]++;
  sfx.buy(); sfx.coin();
  st.toast = { text: 'Bought: ' + item.desc[lvl + 1] + '!', until: now() + 2.2 };
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  st.keys[e.key] = true;
  const k = e.key.toLowerCase();
  if (e.key === ' ') { e.preventDefault(); pressAction(); }
  else if (k === 'l') togglePanel('log');
  else if (k === 'b') togglePanel('shop');
  else if (k === 'h') togglePanel('help');
  else if (k === 'm') setMuted(!isMuted());
  else if (k === 'p') st.paused = !st.paused;
  else if (e.key === 'Escape') { if (st.panel) st.panel = null; else st.paused = !st.paused; }
  else if (st.panel === 'shop' && ['1', '2', '3'].includes(k)) buy(SHOP[Number(k) - 1].id);
  else if (st.phase === 'dayend' && (e.key === 'Enter')) resetDay();
});
window.addEventListener('keyup', (e) => {
  st.keys[e.key] = false;
  if (e.key === ' ') releaseAction();
});

// ---------- main loop ----------
function frame(ts) {
  const t = st.frozen ? st.frozenT : ts / 1000;
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  update(dt, t);
  draw(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
