// The Lanternfall card pool. Four suits, each told apart by colour AND shape:
// Ember ▲ burns, Tide ● wards, Thorn ✚ grows, Star ★ bends the rules.
// A card played into its matching lane is "kindled" and gains +1 attack,
// which is the decision at the heart of every hand: match the lane, or cover
// the lane the Warden is about to break through.

export const SUITS = {
  ember: { name: "EMBER", shape: "▲", lane: 0 },
  tide: { name: "TIDE", shape: "●", lane: 1 },
  thorn: { name: "THORN", shape: "✚", lane: 2 },
  star: { name: "STAR", shape: "★", lane: -1 },
};

export const LANE_SUITS = ["ember", "tide", "thorn"];

// kind: "beast" fights in a lane; "spell" resolves at once.
// text is what the player reads; effect names are resolved in engine.js.
export const CARD_POOL = [
  { id: "cinder-fox", name: "Cinder Fox", suit: "ember", kind: "beast", cost: 1, atk: 2, hp: 1, art: "🦊",
    text: "Kindled: +1 attack in the Ember lane." },
  { id: "ash-golem", name: "Ash Golem", suit: "ember", kind: "beast", cost: 3, atk: 3, hp: 4, art: "🗿",
    text: "Slow, warm, and very hard to move." },
  { id: "spark-imp", name: "Spark Imp", suit: "ember", kind: "beast", cost: 2, atk: 3, hp: 2, art: "👺",
    text: "On play: singe the Warden for 1." , effect: "singe" },
  { id: "phoenix-moth", name: "Phoenix Moth", suit: "ember", kind: "beast", cost: 4, atk: 4, hp: 3, art: "🦋",
    text: "On death: burst for 2 to the Warden.", effect: "deathburst" },
  { id: "tide-turtle", name: "Tide Turtle", suit: "tide", kind: "beast", cost: 2, atk: 1, hp: 5, art: "🐢",
    text: "Ward: ignores the first hit it takes.", effect: "ward" },
  { id: "mist-heron", name: "Mist Heron", suit: "tide", kind: "beast", cost: 2, atk: 2, hp: 3, art: "🦩",
    text: "On play: draw a card.", effect: "draw" },
  { id: "deep-leviathan", name: "Deep Leviathan", suit: "tide", kind: "beast", cost: 5, atk: 5, hp: 6, art: "🐙",
    text: "The tide lane was made for this." },
  { id: "bramble-bear", name: "Bramble Bear", suit: "thorn", kind: "beast", cost: 3, atk: 3, hp: 4, art: "🐻",
    text: "Grows +1/+1 at the start of your turn.", effect: "grow" },
  { id: "seed-sprite", name: "Seed Sprite", suit: "thorn", kind: "beast", cost: 1, atk: 1, hp: 2, art: "🌱",
    text: "On play: mend your hero for 2.", effect: "mend" },
  { id: "elder-treant", name: "Elder Treant", suit: "thorn", kind: "beast", cost: 5, atk: 4, hp: 8, art: "🌳",
    text: "Eight health of patient forest." },
  { id: "star-owl", name: "Star Owl", suit: "star", kind: "beast", cost: 3, atk: 3, hp: 3, art: "🦉",
    text: "Kindled in ANY lane. It knows the sky.", effect: "anylane" },
  { id: "comet-cat", name: "Comet Cat", suit: "star", kind: "beast", cost: 2, atk: 2, hp: 2, art: "🐈",
    text: "Kindled in ANY lane. Nine lives, one comet.", effect: "anylane" },
  { id: "lantern-blast", name: "Lantern Blast", suit: "ember", kind: "spell", cost: 2, art: "🏮",
    text: "Deal 3 to the strongest enemy beast (or the Warden).", effect: "blast" },
  { id: "second-dawn", name: "Second Dawn", suit: "star", kind: "spell", cost: 1, art: "🌅",
    text: "Light 2 extra lanterns this turn.", effect: "energy" },
  { id: "tide-surge", name: "Tide Surge", suit: "tide", kind: "spell", cost: 3, art: "🌊",
    text: "Your beasts all gain +1/+1 and Ward.", effect: "surge" },
  { id: "thorn-volley", name: "Thorn Volley", suit: "thorn", kind: "spell", cost: 2, art: "🏹",
    text: "Deal 1 to every enemy beast.", effect: "volley" },
];

// The Warden's pool leans heavier and meaner; its intent line telegraphs
// which lane it means to break, so the player can counter-play.
export const FOE_POOL = [
  { id: "gloom-rat", name: "Gloom Rat", suit: "thorn", kind: "beast", cost: 1, atk: 2, hp: 1, art: "🐀",
    text: "It gnaws lanterns for fun." },
  { id: "shade-hound", name: "Shade Hound", suit: "ember", kind: "beast", cost: 2, atk: 3, hp: 2, art: "🐺",
    text: "You hear it before the dark does." },
  { id: "drowned-knight", name: "Drowned Knight", suit: "tide", kind: "beast", cost: 3, atk: 3, hp: 4, art: "♞",
    text: "Ward: ignores the first hit it takes.", effect: "ward" },
  { id: "hollow-stag", name: "Hollow Stag", suit: "thorn", kind: "beast", cost: 3, atk: 4, hp: 3, art: "🦌",
    text: "Antlers full of unlit candles." },
  { id: "cinder-wraith", name: "Cinder Wraith", suit: "ember", kind: "beast", cost: 4, atk: 4, hp: 4, art: "👻",
    text: "On death: burst for 2 to you.", effect: "deathburst" },
  { id: "abyss-eel", name: "Abyss Eel", suit: "tide", kind: "beast", cost: 2, atk: 2, hp: 3, art: "🐍",
    text: "On play: the Warden draws a card.", effect: "draw" },
  { id: "night-colossus", name: "Night Colossus", suit: "star", kind: "beast", cost: 5, atk: 6, hp: 6, art: "🦖",
    text: "Kindled in ANY lane. The dark, walking.", effect: "anylane" },
  { id: "gloom-bat", name: "Gloom Bat", suit: "star", kind: "beast", cost: 1, atk: 1, hp: 2, art: "🦇",
    text: "Kindled in ANY lane.", effect: "anylane" },
];

let uid = 0;
export function makeCard(def) {
  uid += 1;
  return { ...def, uid, curHp: def.hp ?? 0, bonusAtk: 0, warded: def.effect === "ward", kindled: false };
}

export function buildDeck(pool, rng, copies = 2) {
  const deck = [];
  for (const def of pool) for (let i = 0; i < copies; i++) deck.push(makeCard(def));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// A beast is kindled when its suit matches the lane (Star matches anywhere).
export function isKindled(card, laneIndex) {
  return card.suit === "star" || SUITS[card.suit].lane === laneIndex;
}

export function attackOf(card) {
  return (card.atk ?? 0) + card.bonusAtk + (card.kindled ? 1 : 0);
}
