// The Gilded Creel — lake data: species, tackle, weather, seeded chance.
// Everything here is invented for this game: names, weights, prices.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smooth(t) { return t * t * (3 - 2 * t); }

// zone: where in the lake the species prefers to feed.
// shallows = near the dock, reeds = middle band, deep = far water.
export const SPECIES = [
  { id: 'sunperch', name: 'Amber Sunperch', rarity: 'Common', zone: 'shallows',
    minKg: 0.2, maxKg: 1.1, coinsPerKg: 14, fight: 0.35,
    body: '#e8a33d', belly: '#f7dc9a', fin: '#b96a1e', pattern: 'bars', blurb: 'Warm as toast, bold as brass.' },
  { id: 'reedling', name: 'Reedling', rarity: 'Common', zone: 'reeds',
    minKg: 0.15, maxKg: 0.8, coinsPerKg: 16, fight: 0.3,
    body: '#7fae4c', belly: '#d9e8a8', fin: '#4d7a2e', pattern: 'stripe', blurb: 'Hides where the stems sway.' },
  { id: 'pebble', name: 'Pebble Dace', rarity: 'Common', zone: 'shallows',
    minKg: 0.1, maxKg: 0.6, coinsPerKg: 12, fight: 0.25,
    body: '#9aa5a8', belly: '#e6ecec', fin: '#5f6d70', pattern: 'spots', blurb: 'Small, quick, forever curious.' },
  { id: 'lantern', name: 'Lantern Trout', rarity: 'Uncommon', zone: 'reeds',
    minKg: 0.6, maxKg: 2.4, coinsPerKg: 30, fight: 0.55,
    body: '#c96f4a', belly: '#f2c99b', fin: '#8a3f24', pattern: 'spots', blurb: 'Its flank glows at first light.' },
  { id: 'mist', name: 'Mist Pike', rarity: 'Uncommon', zone: 'deep',
    minKg: 0.9, maxKg: 3.6, coinsPerKg: 34, fight: 0.7,
    body: '#5d7d84', belly: '#c3d4d2', fin: '#33545c', pattern: 'stripe', blurb: 'A grey shadow with teeth.' },
  { id: 'velvet', name: 'Velvet Carp', rarity: 'Rare', zone: 'reeds',
    minKg: 1.4, maxKg: 5.2, coinsPerKg: 48, fight: 0.8,
    body: '#8a5a8e', belly: '#d9b8d4', fin: '#5b3460', pattern: 'scales', blurb: 'Slow, grand, and very strong.' },
  { id: 'storm', name: 'Storm Sturgeon', rarity: 'Rare', zone: 'deep',
    minKg: 2.2, maxKg: 7.5, coinsPerKg: 62, fight: 0.95,
    body: '#44506e', belly: '#aebad0', fin: '#28324c', pattern: 'plates', blurb: 'It pulls like weather arriving.' },
  { id: 'gilded', name: 'Gilded Koi', rarity: 'Legendary', zone: 'deep',
    minKg: 1.0, maxKg: 4.2, coinsPerKg: 140, fight: 1.05,
    body: '#f2b824', belly: '#ffe9a3', fin: '#d17c12', pattern: 'patch', blurb: 'The lake keeps one bright secret.' },
  { id: 'moon', name: 'Moonfin Eel', rarity: 'Epic', zone: 'deep',
    minKg: 0.8, maxKg: 3.0, coinsPerKg: 95, fight: 0.9,
    body: '#3d4a7a', belly: '#b9c6ee', fin: '#232c52', pattern: 'glow', blurb: 'Only bites as the light fails.' },
  { id: 'ember', name: 'Ember Char', rarity: 'Epic', zone: 'shallows',
    minKg: 0.7, maxKg: 2.8, coinsPerKg: 88, fight: 0.85,
    body: '#b03a2e', belly: '#f0a868', fin: '#6e1f18', pattern: 'spots', blurb: 'A coal that learned to swim.' },
];

export const JUNK = [
  { id: 'boot', name: 'Old Boot', rarity: 'Junk', coins: 1, blurb: 'Someone hopped home once.' },
  { id: 'tin', name: 'Rusted Tin', rarity: 'Junk', coins: 2, blurb: 'Still smells of peaches.' },
  { id: 'locket', name: 'Brass Locket', rarity: 'Treasure', coins: 45, blurb: 'Inside: a tiny painted sunrise.' },
  { id: 'coinpurse', name: 'Sunken Coin Purse', rarity: 'Treasure', coins: 70, blurb: 'Heavy, green, and lucky.' },
];

export const RARITY_COLOR = {
  Common: '#b8c4c0', Uncommon: '#7fd08a', Rare: '#6db3f2',
  Epic: '#c792ea', Legendary: '#ffd54a', Junk: '#9a8f7a', Treasure: '#ffd54a',
};

export const SHOP = [
  { id: 'rod', name: 'Rod', icon: 'rod', max: 4,
    desc: ['Willow switch', 'Split-cane rod', 'Carbon rod', 'Gilded rod', 'Master rod'],
    effect: 'Reels faster, calmer',
    prices: [40, 90, 180, 320] },
  { id: 'lure', name: 'Lure', icon: 'lure', max: 4,
    desc: ['Bread ball', 'Worm cluster', 'Amber spinner', 'Moon spoon', 'Gilded fly'],
    effect: 'Quicker bites, rarer fish',
    prices: [35, 80, 160, 300] },
  { id: 'line', name: 'Line', icon: 'line', max: 4,
    desc: ['Twine', 'Braided line', 'Silk-steel line', 'Storm line', 'Unbreaking line'],
    effect: 'Wider safe zone',
    prices: [30, 70, 150, 280] },
];

export const WEATHERS = [
  { id: 'clear', name: 'Clear morning', biteMul: 1.0, tint: null },
  { id: 'breeze', name: 'Afternoon breeze', biteMul: 0.9, tint: null },
  { id: 'mist', name: 'Misty dawn', biteMul: 1.15, tint: 'rgba(220,232,235,0.18)' },
  { id: 'golden', name: 'Golden dusk', biteMul: 1.25, tint: 'rgba(255,180,80,0.12)' },
];

// The label (and bite rate) follows the clock, dawn to dusk.
export function weatherForHour(hour) {
  if (hour < 8.5) return WEATHERS[2];
  if (hour < 13) return WEATHERS[0];
  if (hour < 17) return WEATHERS[1];
  return WEATHERS[3];
}

export function zoneOfX(x) {
  if (x < 620) return 'shallows';
  if (x < 920) return 'reeds';
  return 'deep';
}
export const ZONE_LABEL = { shallows: 'Shallows', reeds: 'Reed bed', deep: 'Deep water' };

// Pick what bites: zone preference, lure level and time of day all matter.
export function pickCatch(rng, zone, lureLevel, hour) {
  const junkRoll = rng();
  if (junkRoll < 0.06) {
    const j = JUNK[Math.floor(rng() * (rng() < 0.25 ? JUNK.length : 2))];
    return { junk: true, species: null, name: j.name, rarity: j.rarity,
             kg: 0.4, coins: j.coins, fight: 0.15, blurb: j.blurb, id: j.id };
  }
  const weights = SPECIES.map((sp) => {
    let w = sp.rarity === 'Common' ? 30 : sp.rarity === 'Uncommon' ? 17
      : sp.rarity === 'Rare' ? 8 : sp.rarity === 'Epic' ? 3.2 : 1.1;
    if (sp.zone === zone) w *= 2.6; else w *= 0.35;
    if (sp.rarity !== 'Common') w *= 1 + lureLevel * 0.45;
    if (sp.id === 'moon' && hour < 16.5) w *= 0.15;
    if (sp.id === 'ember' && (hour < 7.5 || hour > 17.5)) w *= 1.8;
    if (sp.id === 'gilded') w *= 0.6 + lureLevel * 0.35;
    return w;
  });
  let total = 0; for (const w of weights) total += w;
  let r = rng() * total, idx = 0;
  while (idx < weights.length - 1 && r > weights[idx]) { r -= weights[idx]; idx++; }
  const sp = SPECIES[idx];
  const t = Math.pow(rng(), 1.35);
  const kg = Math.round((sp.minKg + (sp.maxKg - sp.minKg) * t) * 100) / 100;
  const coins = Math.max(3, Math.round(kg * sp.coinsPerKg * (0.9 + rng() * 0.3)));
  return { junk: false, species: sp, name: sp.name, rarity: sp.rarity,
           kg, coins, fight: sp.fight * (0.7 + t * 0.7), blurb: sp.blurb, id: sp.id };
}

export function dayTier(caught, kg, coins) {
  const score = caught * 10 + kg * 6 + coins * 0.35;
  if (score >= 320) return { stars: 5, title: 'Legend of the Lake' };
  if (score >= 220) return { stars: 4, title: 'Master Angler' };
  if (score >= 140) return { stars: 3, title: 'Fine Fisher' };
  if (score >= 70) return { stars: 2, title: 'Promising Angler' };
  return { stars: 1, title: 'Quiet Day on the Water' };
}

// One quest per day, chosen by the day's seed. Bonus pays out at dusk.
export const QUESTS = [
  { kind: 'count', label: 'Land 12 fish', target: 12, bonus: 90 },
  { kind: 'kg', label: 'Fill a 15 kg creel', target: 15, bonus: 90 },
  { kind: 'species', label: 'Log 5 different species', target: 5, bonus: 80 },
  { kind: 'rare', label: 'Land a Rare-or-better fish', target: 1, bonus: 80 },
];

export function questProgress(quest, st) {
  let cur = 0;
  if (quest.kind === 'count') cur = st.caught;
  else if (quest.kind === 'kg') cur = Math.round(st.totalKg * 10) / 10;
  else if (quest.kind === 'species') {
    cur = SPECIES.filter((sp) => st.log[sp.id] && st.log[sp.id].count > 0).length;
  } else if (quest.kind === 'rare') {
    for (const sp of SPECIES) {
      if (['Rare', 'Epic', 'Legendary'].includes(sp.rarity) && st.log[sp.id]) {
        cur += st.log[sp.id].count;
      }
    }
  }
  return { cur: Math.min(cur, quest.target), target: quest.target, done: cur >= quest.target };
}

// Rough value of a species at a typical weight, for log/shop flavour text.
export function typicalCoins(sp) {
  return Math.round(((sp.minKg + sp.maxKg) / 2) * sp.coinsPerKg);
}

export function fmtClock(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
