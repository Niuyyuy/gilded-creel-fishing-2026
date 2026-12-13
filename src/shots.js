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
  st.caught = 7; st.totalKg = 10.58; st.coins = 186; st.earned = 241;
  st.best = { name: 'Velvet Carp', kg: 3.05 };
  st.gear = { rod: 1, lure: 1, line: 1 };
  st.casts = 11;
}

export function stageShot(st, name) {
  st.frozen = true; st.frozenT = 4.2;
  seedLog(st);
  const lantern = SPECIES.find((s) => s.id === 'lantern');
  const velvet = SPECIES.find((s) => s.id === 'velvet');
  const storm = SPECIES.find((s) => s.id === 'storm');

  if (name === 'cover') {
    st.hour = 7.4; st.phase = 'landed'; st.phaseT = 0.45; st.bend = 0.72;
    st.catchInfo = { species: lantern, name: lantern.name, rarity: lantern.rarity,
      kg: 1.94, coins: 62, fight: 0.7, junk: false, id: 'lantern', blurb: lantern.blurb };
    st.fish = { x: 838, y: 252, size: 168, dir: -1, leap: 1, angle: -0.5 };
    st.banner = { title: 'Lantern Trout', sub: 'Uncommon  ·  1.94 kg  ·  +62 coins',
      blurb: lantern.blurb, color: '#7fd08a' };
    st.message = 'Caught! Caught: 7 in the creel — and this Lantern Trout makes the day.';
  } else if (name === 'play') {
    st.hour = 10.6; st.phase = 'fight'; st.bend = 0.66;
    st.tension = 0.58; st.distance = 47; st.stamina = 0.62;
    st.surging = false; st.surgeWarn = 1; st.holding = true;
    st.catchInfo = { species: storm, name: storm.name, rarity: storm.rarity,
      kg: 4.6, coins: 285, fight: 0.95, junk: false, id: 'storm', blurb: storm.blurb };
    st.fish = { x: 872, y: 468, size: 158, dir: 1, leap: 0 };
    st.bobber = { x: 872, y: 420, tx: 872, ty: 420, landed: true };
    st.message = 'Hold to reel — keep tension in the green. It is about to surge!';
  } else if (name === 'log') {
    st.hour = 15.8; st.phase = 'aim'; st.panel = 'logshop'; st.bend = 0.3;
    st.fish = { x: 374, y: 240, size: 112, dir: -1, leap: 1, angle: -0.42 };
    st.catchInfo = { species: velvet, name: velvet.name, rarity: velvet.rarity,
      kg: 3.05, coins: 146, fight: 0.8, junk: false, id: 'velvet', blurb: velvet.blurb };
    st.message = 'Log book and tackle shop — what the day is worth.';
  } else if (name === 'dusk') {
    st.hour = 18.7; st.phase = 'dayend'; st.bend = 0.62;
    st.caught = 12; st.totalKg = 21.4; st.coins = 342; st.earned = 517;
    st.log.velvet = { count: 2, kg: 6.9, best: 3.85 };
    st.log.storm = { count: 1, kg: 4.6, best: 4.6 };
    st.log.gilded = { count: 1, kg: 2.3, best: 2.3 };
    st.best = { name: 'Storm Sturgeon', kg: 4.6 };
    st.fish = { x: 1082, y: 262, size: 150, dir: -1, leap: 1, angle: -0.48 };
    st.catchInfo = { species: SPECIES.find((s) => s.id === 'gilded'),
      name: 'Gilded Koi', rarity: 'Legendary', kg: 2.3, coins: 322,
      fight: 1.05, junk: false, id: 'gilded', blurb: 'The lake keeps one bright secret.' };
    st.message = 'Dusk. Time to count the creel.';
  }
}
