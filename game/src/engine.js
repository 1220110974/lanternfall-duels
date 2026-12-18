// Duel engine: pure state transitions for Lanternfall Duels.
// Three lanes, one beast per side per lane. When you end your turn your
// beasts strike first; then the Warden plays and its beasts strike back.
// An empty opposing lane means the attack lands on the hero's life total.

import { CARD_POOL, FOE_POOL, buildDeck, isKindled, attackOf } from "./cards.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newDuel(seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry32(seed);
  const state = {
    seed, rng,
    round: 1,
    phase: "player", // player | foe | over
    player: { life: 20, energy: 3, maxEnergy: 3, hand: [], deck: buildDeck(CARD_POOL, rng), spent: 0 },
    foe: { life: 20, energy: 3, maxEnergy: 3, hand: [], deck: buildDeck(FOE_POOL, rng, 3), spent: 0 },
    lanes: [0, 1, 2].map(() => ({ player: null, foe: null })),
    log: [],
    stats: { played: 0, slain: 0, damageDealt: 0 },
    winner: null,
  };
  drawCards(state, "player", 5);
  drawCards(state, "foe", 5);
  return state;
}

export function drawCards(state, side, n) {
  const p = state[side];
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) { p.life -= 1; state.log.push(`${side === "player" ? "You" : "The Warden"} draw from an empty deck and lose 1 life.`); continue; }
    if (p.hand.length < 8) p.hand.push(p.deck.pop());
  }
}

function sideName(side) { return side === "player" ? "You" : "The Warden"; }
function other(side) { return side === "player" ? "foe" : "player"; }

// Play a hand card. Beasts need a free lane; spells resolve immediately.
// Returns a list of events the renderer animates: {type, side, lane, amount, text}
export function playCard(state, side, handIndex, laneIndex = -1) {
  const events = [];
  const p = state[side];
  const card = p.hand[handIndex];
  if (!card || card.cost > p.energy) return events;
  if (card.kind === "beast") {
    if (laneIndex < 0 || state.lanes[laneIndex][side]) return events;
  }
  p.hand.splice(handIndex, 1);
  p.energy -= card.cost;
  p.spent += 1;
  if (side === "player") state.stats.played += 1;

  if (card.kind === "beast") {
    card.kindled = isKindled(card, laneIndex);
    state.lanes[laneIndex][side] = card;
    events.push({ type: "play", side, lane: laneIndex, text: `${sideName(side)} play ${card.name}${card.kindled ? " — kindled! +1 attack" : ""}.` });
    if (card.effect === "singe") damageHero(state, other(side), 1, events, `${card.name} singes`);
    if (card.effect === "mend") { p.life = Math.min(24, p.life + 2); events.push({ type: "heal", side, amount: 2, text: `${card.name} mends ${sideName(side).toLowerCase()} for 2.` }); }
    if (card.effect === "draw") { drawCards(state, side, 1); events.push({ type: "draw", side, text: `${card.name} finds another card.` }); }
  } else {
    events.push({ type: "spell", side, text: `${sideName(side)} cast ${card.name}.` });
    resolveSpell(state, side, card, events);
  }
  checkEnd(state, events);
  return events;
}

function resolveSpell(state, side, card, events) {
  const foeSide = other(side);
  if (card.effect === "blast") {
    let bestLane = -1, bestHp = -1;
    state.lanes.forEach((lane, i) => {
      const b = lane[foeSide];
      if (b && b.curHp > bestHp) { bestHp = b.curHp; bestLane = i; }
    });
    if (bestLane >= 0) damageBeast(state, foeSide, bestLane, 3, events, "Lantern Blast");
    else damageHero(state, foeSide, 3, events, "Lantern Blast hits");
  } else if (card.effect === "energy") {
    state[side].energy += 2;
    events.push({ type: "energy", side, text: "Second Dawn lights 2 more lanterns." });
  } else if (card.effect === "surge") {
    state.lanes.forEach((lane) => {
      const b = lane[side];
      if (b) { b.bonusAtk += 1; b.curHp += 1; b.hp += 1; b.warded = true; }
    });
    events.push({ type: "surge", side, text: "Tide Surge: your beasts swell with the tide." });
  } else if (card.effect === "volley") {
    for (let i = 0; i < 3; i++) if (state.lanes[i][foeSide]) damageBeast(state, foeSide, i, 1, events, "Thorn Volley");
  }
}

export function damageHero(state, side, amount, events, cause) {
  state[side].life -= amount;
  if (side === "foe") state.stats.damageDealt += amount;
  events.push({ type: "hero-hit", side, amount, text: `${cause} ${side === "player" ? "you" : "the Warden"} for ${amount}.` });
}

export function damageBeast(state, side, laneIndex, amount, events, cause) {
  const beast = state.lanes[laneIndex][side];
  if (!beast) return;
  if (beast.warded) {
    beast.warded = false;
    events.push({ type: "ward", side, lane: laneIndex, text: `${beast.name}'s ward swallows the hit.` });
    return;
  }
  beast.curHp -= amount;
  events.push({ type: "beast-hit", side, lane: laneIndex, amount, text: `${cause} hits ${beast.name} for ${amount}.` });
  if (beast.curHp <= 0) killBeast(state, side, laneIndex, events);
}

function killBeast(state, side, laneIndex, events) {
  const beast = state.lanes[laneIndex][side];
  state.lanes[laneIndex][side] = null;
  if (side === "foe") state.stats.slain += 1;
  events.push({ type: "death", side, lane: laneIndex, text: `${beast.name} falls.` });
  if (beast.effect === "deathburst") damageHero(state, other(side), 2, events, `${beast.name} bursts on`);
}

// One side's beasts strike, lane by lane, left to right.
export function combatPhase(state, side, events) {
  const foeSide = other(side);
  for (let i = 0; i < 3; i++) {
    const attacker = state.lanes[i][side];
    if (!attacker || state.winner) continue;
    const dmg = attackOf(attacker);
    events.push({ type: "attack", side, lane: i, amount: dmg });
    const defender = state.lanes[i][foeSide];
    if (defender) {
      damageBeast(state, foeSide, i, dmg, events, attacker.name);
      // The defender strikes back if it survived.
      if (state.lanes[i][foeSide]) damageBeast(state, side, i, attackOf(defender), events, defender.name);
    } else {
      damageHero(state, foeSide, dmg, events, `${attacker.name} breaks through and hits`);
    }
    checkEnd(state, events);
  }
}

export function startTurn(state, side) {
  const p = state[side];
  p.maxEnergy = Math.min(8, 2 + state.round);
  p.energy = p.maxEnergy;
  drawCards(state, side, 1);
  // Bramble things grow while you sleep.
  state.lanes.forEach((lane) => {
    const b = lane[side];
    if (b && b.effect === "grow") { b.bonusAtk += 1; b.curHp += 1; b.hp += 1; }
  });
}

export function checkEnd(state, events) {
  if (state.winner) return;
  if (state.foe.life <= 0 && state.player.life > 0) state.winner = "player";
  else if (state.player.life <= 0 && state.foe.life > 0) state.winner = "foe";
  else if (state.player.life <= 0 && state.foe.life <= 0) state.winner = state.player.life >= state.foe.life ? "player" : "foe";
  if (state.winner) {
    state.phase = "over";
    events.push({ type: "end", side: state.winner, text: state.winner === "player" ? "The Warden's lanterns go out. You win!" : "Your last lantern gutters and dies." });
  }
}
