// Lanternfall Duels — entry point. Wires the engine, the Warden's AI and
// the renderer together, runs the title / help / victory / defeat screens,
// and animates combat events one beat at a time so every hit can be read.

import { newDuel, playCard, combatPhase, checkEnd } from "./engine.js";
import { wardenTurn } from "./ai.js";
import { render, floatNumber, lunge, toast } from "./render.js";
import { sfx, setSound, soundOn } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || (Math.random() * 1e9) | 0;
let state = newDuel(seed);
let busy = false;

const ui = {
  selected: -1,
  message: "Play a card, then end your turn. Empty lanes let attacks through to the hero.",
  onCardClick,
  onLaneClick,
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const overlay = document.getElementById("overlay");
const overlayCard = document.getElementById("overlay-card");

function showOverlay(html) {
  overlayCard.innerHTML = html;
  overlay.classList.add("show");
}
function hideOverlay() { overlay.classList.remove("show"); }

const LEGEND = `
  <div class="suit-legend">
    <span class="legend-chip" style="background:linear-gradient(90deg,#c94f1e,#ff7a45)">▲ EMBER — burns</span>
    <span class="legend-chip" style="background:linear-gradient(90deg,#1d7f8c,#3fc1c9)">● TIDE — wards</span>
    <span class="legend-chip" style="background:linear-gradient(90deg,#3d8a26,#7ed957)">✚ THORN — grows</span>
    <span class="legend-chip" style="background:linear-gradient(90deg,#7b4bc4,#c792ff)">★ STAR — any lane</span>
  </div>`;

function titleScreen() {
  showOverlay(`
    <h1>🏮 LANTERNFALL<br>DUELS</h1>
    <p class="tagline">The Gloam Warden is snuffing out the lanterns, lane by lane.
    You hold three lanes, a hand of beasts and spells, and twenty life.
    Kindling a beast in its matching lane makes it hit harder — but an
    uncovered lane lets the Warden's beasts straight through to you.</p>
    ${LEGEND}
    <div class="rules-grid">
      <div class="rule-box"><b>1 · Play cards</b>Click a card, then a lane. The gold circle is its lantern cost; orange is attack, red is health.</div>
      <div class="rule-box"><b>2 · End turn</b>Your beasts strike the beast opposite — or the Warden's life if that lane is empty. Survivors strike back.</div>
      <div class="rule-box"><b>3 · Read the intent</b>The Warden telegraphs the lane it means to break. Cover it, trade up, or race it to zero life.</div>
    </div>
    <button class="big-btn" id="btn-start" type="button">Light the lanterns ▸</button>
    <p class="tagline" style="margin-top:14px;font-size:13.5px">Keyboard: 1–8 select a card · Q/W/E choose a lane · Space ends the turn</p>`);
  document.getElementById("btn-start").addEventListener("click", () => { hideOverlay(); sfx.kindled(); });
}

function helpScreen() {
  showOverlay(`
    <h2>How to play</h2>
    <p class="tagline">Reduce the Gloam Warden from 20 life to 0 before it does the same to you.</p>
    ${LEGEND}
    <div class="rules-grid">
      <div class="rule-box"><b>Kindling</b>A beast in its suit's lane (▲ Ember, ● Tide, ✚ Thorn; ★ Star anywhere) gains +1 attack, shown on the card.</div>
      <div class="rule-box"><b>Combat</b>End your turn and your beasts attack left to right. A defending beast that survives hits back. Empty lane = hero takes the hit.</div>
      <div class="rule-box"><b>Lanterns</b>You gain a lantern each round (up to 8) and draw a card. Unspent lanterns do not carry over — spend them.</div>
    </div>
    <button class="big-btn" id="btn-close-help" type="button">Back to the duel</button>`);
  document.getElementById("btn-close-help").addEventListener("click", hideOverlay);
}

function endScreen() {
  const won = state.winner === "player";
  showOverlay(`
    <h2>${won ? "🏮 VICTORY" : "🌑 DEFEAT"}</h2>
    <p class="tagline">${won
      ? "The Warden's last lantern goes out, and the road home is lit all the way. The gloam retreats — for tonight."
      : "Your final lantern gutters, sighs, and dies. The Warden collects the dark, lane by lane. Light them again?"}</p>
    <div class="end-stats">
      <div><b>${state.round}</b>rounds</div>
      <div><b>${state.stats.played}</b>cards played</div>
      <div><b>${state.stats.slain}</b>beasts slain</div>
      <div><b>${state.stats.damageDealt}</b>damage to the Warden</div>
      <div><b>${Math.max(0, state.player.life)} – ${Math.max(0, state.foe.life)}</b>final life</div>
    </div>
    <button class="big-btn" id="btn-again" type="button">${won ? "Defend the lanterns again" : "Relight and retry"} ▸</button>`);
  document.getElementById("btn-again").addEventListener("click", () => restart());
  if (won) sfx.win(); else sfx.lose();
}

async function animateEvents(events) {
  for (const ev of events) {
    if (ev.text) ui.message = ev.text;
    if (ev.type === "attack") { lunge(ev.side, ev.lane); sfx.hit(); await wait(340); }
    else if (ev.type === "beast-hit") { floatNumber(ev.side, ev.lane, `-${ev.amount}`, "#ff9d9d"); render(state, ui); await wait(300); }
    else if (ev.type === "hero-hit") { sfx.heroHit(); toast(ev.text); render(state, ui); await wait(420); }
    else if (ev.type === "death") { sfx.death(); render(state, ui); await wait(340); }
    else if (ev.type === "ward") { sfx.ward(); floatNumber(ev.side, ev.lane, "WARD", "#9be7ee"); await wait(300); }
    else if (ev.type === "play" || ev.type === "spell") { sfx.play(); render(state, ui); await wait(380); }
    else if (ev.type === "heal") { floatNumber(ev.side, 1, `+${ev.amount}`, "#9dffb0"); render(state, ui); await wait(280); }
    else { render(state, ui); await wait(160); }
  }
  render(state, ui);
}

async function afterAction(events) {
  busy = true;
  await animateEvents(events);
  busy = false;
  if (state.winner) endScreen();
}

function onCardClick(i) {
  if (busy || state.phase !== "player" || state.winner) return;
  const card = state.player.hand[i];
  if (!card) return;
  if (card.cost > state.player.energy) { toast(`Needs ${card.cost} lanterns — you have ${state.player.energy}.`); return; }
  if (card.kind === "spell") {
    ui.selected = -1;
    afterAction(playCard(state, "player", i));
    return;
  }
  ui.selected = ui.selected === i ? -1 : i;
  sfx.select();
  ui.message = ui.selected >= 0
    ? `${card.name}: click a lane. ${card.suit === "star" ? "Star kindles anywhere (+1 attack)." : `The ${card.suit} lane kindles it (+1 attack).`}`
    : "Play a card, then end your turn.";
  render(state, ui);
}

function onLaneClick(lane) {
  if (busy || ui.selected < 0 || state.phase !== "player") return;
  if (state.lanes[lane].player) { toast("That lane already holds one of your beasts."); return; }
  const card = state.player.hand[ui.selected];
  if (card) card.justPlayed = true;
  const events = playCard(state, "player", ui.selected, lane);
  ui.selected = -1;
  if (events.some((e) => e.text && e.text.includes("kindled"))) sfx.kindled();
  afterAction(events);
}

async function endTurn() {
  if (busy || state.phase !== "player" || state.winner) return;
  ui.selected = -1;
  busy = true;
  const mine = [];
  combatPhase(state, "player", mine);
  checkEnd(state, mine);
  await animateEvents(mine);
  if (!state.winner) {
    ui.message = "The Warden stirs in the gloam…";
    render(state, ui);
    await wait(520);
    await animateEvents(wardenTurn(state));
  }
  busy = false;
  if (!state.winner) {
    ui.message = `Round ${state.round}: ${state.player.energy} lanterns lit. Cover the lane the Warden means to break, or race it.`;
  }
  render(state, ui);
  if (state.winner) endScreen();
}

function restart(newSeed = (Math.random() * 1e9) | 0) {
  state = newDuel(newSeed);
  ui.selected = -1;
  ui.message = "A new duel. Play a card, then end your turn.";
  hideOverlay();
  render(state, ui);
}

document.getElementById("btn-end").addEventListener("click", endTurn);
document.getElementById("btn-restart").addEventListener("click", () => restart());
document.getElementById("btn-help").addEventListener("click", helpScreen);
document.getElementById("btn-sound").addEventListener("click", (e) => {
  setSound(!soundOn());
  e.target.textContent = `Sound: ${soundOn() ? "on" : "off"}`;
});
document.addEventListener("keydown", (e) => {
  if (overlay.classList.contains("show")) {
    if (e.key === "Enter" || e.key === " ") hideOverlay();
    return;
  }
  if (e.key >= "1" && e.key <= "8") onCardClick(Number(e.key) - 1);
  else if (["q", "w", "e"].includes(e.key.toLowerCase())) onLaneClick("qwe".indexOf(e.key.toLowerCase()));
  else if (e.key === " ") { e.preventDefault(); endTurn(); }
});

// Screenshot staging (?shot=…): real game states, arranged deterministically
// so the maker's screenshots show a title, a mid-duel table, victory, defeat.
function stageShot(kind) {
  state = newDuel(20261218);
  const byId = (pool, id) => pool.find((c) => c.id === id);
  const { CARD_POOL, FOE_POOL, makeCard } = stageShot.cards;
  const put = (side, lane, def, hp, kindled) => {
    const c = makeCard(def);
    if (hp) c.curHp = hp;
    c.kindled = kindled;
    state.lanes[lane][side] = c;
    return c;
  };
  if (kind === "title") { render(state, ui); titleScreen(); return; }
  state.round = 4;
  state.player.life = 14; state.foe.life = 11;
  state.player.energy = 4; state.player.maxEnergy = 6;
  state.player.spent = 7; state.foe.spent = 6;
  state.player.deck.length = 19; state.foe.deck.length = 14;
  put("foe", 0, byId(FOE_POOL, "shade-hound"), 2, true);
  put("foe", 1, byId(FOE_POOL, "drowned-knight"), 3, true);
  put("foe", 2, byId(FOE_POOL, "hollow-stag"), 3, true);
  put("player", 0, byId(CARD_POOL, "cinder-fox"), 1, true);
  put("player", 1, byId(CARD_POOL, "tide-turtle"), 4, true);
  state.player.hand = ["phoenix-moth", "lantern-blast", "star-owl", "seed-sprite", "second-dawn"]
    .map((id) => makeCard(byId(CARD_POOL, id)));
  ui.message = "Round 4: the Thorn lane is open — cover it, or the Hollow Stag hits you for 5.";
  if (kind === "victory" || kind === "defeat") {
    put("player", 2, byId(CARD_POOL, "elder-treant"), 6, true);
    state.stats = { played: 14, slain: 6, damageDealt: 20 };
    state.round = 7;
    if (kind === "victory") { state.foe.life = 0; state.player.life = 6; state.winner = "player"; }
    else { state.player.life = 0; state.foe.life = 4; state.winner = "foe"; state.stats.damageDealt = 16; }
    state.phase = "over";
    render(state, ui);
    endScreen();
    return;
  }
  render(state, ui);
}

import("./cards.js").then((cards) => {
  stageShot.cards = cards;
  const shot = params.get("shot");
  if (shot) stageShot(shot);
  else { render(state, ui); titleScreen(); }
});
