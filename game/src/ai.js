// The Gloam Warden's brain. It telegraphs an intent lane every round —
// the lane it means to break — then plays toward it, so the player always
// has a readable threat to counter. It prefers kindled lanes, trades up
// when a beast can kill yours and live, and pushes face when ahead.

import { isKindled, attackOf } from "./cards.js";
import { playCard, combatPhase, startTurn, checkEnd } from "./engine.js";

const LANE_NAMES = ["Ember ▲", "Tide ●", "Thorn ✚"];

export function wardenIntent(state) {
  // The lane where the Warden is strongest relative to your defence.
  let best = 0, bestScore = -Infinity;
  for (let i = 0; i < 3; i++) {
    const mine = state.lanes[i].foe, yours = state.lanes[i].player;
    let score = mine ? attackOf(mine) * 2 : 0;
    if (!yours) score += 3;                       // open lane: face damage
    if (yours && mine && attackOf(mine) >= yours.curHp) score += 2;
    if (yours && !mine) score -= attackOf(yours);
    if (score > bestScore) { bestScore = score; best = i; }
  }
  const foe = state.lanes[best].foe;
  const text = foe
    ? `Intent: break through the ${LANE_NAMES[best]} lane with ${foe.name}.`
    : `Intent: claim the ${LANE_NAMES[best]} lane. Cover it or pay in life.`;
  return { lane: best, text };
}

function laneValue(state, card, laneIndex) {
  let v = card.atk * 2 + card.hp;
  if (isKindled(card, laneIndex)) v += 3;
  const yours = state.lanes[laneIndex].player;
  if (!yours) v += 4;                                            // threatens face
  else if (card.atk + (isKindled(card, laneIndex) ? 1 : 0) >= yours.curHp) v += 3; // clean kill
  else if (attackOf(yours) >= card.hp) v -= 2;                   // dies for free
  return v;
}

// Plays the Warden's whole turn, returning animation events in order.
export function wardenTurn(state) {
  const events = [];
  state.phase = "foe";
  startTurn(state, "foe");
  const intent = wardenIntent(state);

  // Spend energy greedily on the best plays, intent lane first.
  let guard = 0;
  while (guard++ < 8) {
    let bestPlay = null;
    state.foe.hand.forEach((card, handIndex) => {
      if (card.cost > state.foe.energy) return;
      for (let lane = 0; lane < 3; lane++) {
        if (state.lanes[lane].foe) continue;
        let v = laneValue(state, card, lane) - card.cost;
        if (lane === intent.lane) v += 2;
        if (!bestPlay || v > bestPlay.v) bestPlay = { handIndex, lane, v };
      }
    });
    if (!bestPlay || bestPlay.v < 1) break;
    events.push(...playCard(state, "foe", bestPlay.handIndex, bestPlay.lane));
    if (state.winner) return events;
  }

  combatPhase(state, "foe", events);
  checkEnd(state, events);
  if (!state.winner) {
    state.round += 1;
    state.phase = "player";
    startTurn(state, "player");
    events.push({ type: "round", text: `Round ${state.round}. Your move, Keeper.` });
  }
  return events;
}
