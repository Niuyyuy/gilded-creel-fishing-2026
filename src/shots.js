// Deterministic staged scenes for screenshots (?shot=cover|play|log|dusk).
// Each freezes a hand-arranged moment: no timing luck involved.
import { SPECIES } from './world.js';

function seedLog(st) {
  st.log = {
    sunperch: { count: 2, kg: 1.42, best: 0.86 },
    reedling: { count: 1, kg: 0.52, best: 0.52 },
    lantern: { count: 2, kg: 3.18, best: 1.94 },
    mist: { count: 1, kg: 2.41, best: 2.41 },
    velvet: { count: 1, kg: 3.05, best: 3.05 },
  };
  // coins = 25 start + 266 earned - 105 spent on first gear upgrades
  st.caught = 7; st.totalKg = 10.58; st.coins = 186; st.earned = 266;
  st.best = { name: 'Velvet Carp', kg: 3.05 };
  st.gear = { rod: 1, lure: 1, line: 1 };
  st.casts = 11;
  st.quest = { kind: 'rare', label: 'Land a Rare-or-better fish',
    target: 1, bonus: 80, done: true, paid: false };
  st.streak = 3; st.bestStreak = 3; st.perfectHook = true; st.hookBonus = 15;
}

export function stageShot(st, name) {
  st.frozen = true; st.frozenT = 4.2;
  seedLog(st);
  const lantern = SPECIES.find((s) => s.id === 'lantern');
  const storm = SPECIES.find((s) => s.id === 'storm');

  if (name === 'cover') {
    st.hour = 7.4; st.phase = 'landed'; st.phaseT = 0.45; st.bend = 0.72;
    st.catchInfo = { species: lantern, name: lantern.name, rarity: lantern.rarity,
      kg: 1.94, coins: 62, fight: 0.7, junk: false, id: 'lantern', blurb: lantern.blurb };
    st.fish = { x: 988, y: 300, size: 154, dir: -1, leap: 1, angle: -0.46 };
    st.banner = { title: 'Lantern Trout', rarity: 'Uncommon',
      sub: 'Uncommon  ·  1.94 kg  ·  +62 coins  ·  ⚡+15 hook bonus',
      blurb: lantern.blurb, color: '#7fd08a' };
    st.message = 'Perfect hook pays off — Lantern Trout makes 7 in the creel.';
  } else if (name === 'play') {
    st.hour = 10.6; st.phase = 'fight'; st.bend = 0.66;
    st.tension = 0.58; st.distance = 47; st.stamina = 0.62;
    st.surging = false; st.surgeWarn = 1; st.holding = true;
    st.catchInfo = { species: storm, name: storm.name, rarity: storm.rarity,
      kg: 4.6, coins: 285, fight: 0.95, junk: false, id: 'storm', blurb: storm.blurb };
    st.fish = { x: 872, y: 468, size: 158, dir: -1, leap: 0 };
    st.bobber = { x: 872, y: 420, tx: 872, ty: 420, landed: true };
    st.streak = 2; st.hookBonus = 12;
    st.message = '⚡ PERFECT HOOK ×2! Hold to reel — stay in the green.';
  } else if (name === 'log') {
    // No leaping fish here: the panel stays clean, aim marker sits in the
    // shallows strip left of it, zone pill visible.
    st.hour = 15.8; st.phase = 'aim'; st.panel = 'logshop'; st.bend = 0.1;
    st.aimX = 404; st.fish = null; st.catchInfo = null; st.streak = 0;
    st.message = 'Log book and tackle shop — what the day is worth.';
  } else if (name === 'dusk') {
    st.hour = 18.7; st.phase = 'dayend'; st.bend = 0.62;
    // log counts sum to 12 caught, kg sums to 21.4; 16 casts (4 got away);
    // coins = 25 start + 422 earned (incl. 80 quest bonus) - 105 gear
    st.caught = 12; st.totalKg = 21.4; st.coins = 342; st.earned = 422;
    st.casts = 16; st.quest.paid = true;
    st.log.sunperch = { count: 3, kg: 1.85, best: 0.86 };
    st.log.lantern = { count: 3, kg: 4.02, best: 1.94 };
    st.log.velvet = { count: 2, kg: 5.7, best: 3.85 };
    st.log.storm = { count: 1, kg: 4.6, best: 4.6 };
    st.log.gilded = { count: 1, kg: 2.3, best: 2.3 };
    st.best = { name: 'Storm Sturgeon', kg: 4.6 };
    st.fish = { x: 1104, y: 362, size: 146, dir: -1, leap: 1, angle: -0.44 };
    st.catchInfo = { species: SPECIES.find((s) => s.id === 'gilded'),
      name: 'Gilded Koi', rarity: 'Legendary', kg: 2.3, coins: 322,
      fight: 1.05, junk: false, id: 'gilded', blurb: 'The lake keeps one bright secret.' };
    st.message = 'Dusk. Quest bonus banked — time to count the creel.';
  }
}
