// Ashen Banner — boot, input, enemy turns, campaign flow, screenshot states.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, VIEW_H, VIEW_W } from './config.js';
import { createBattle, currentUnit, living, pushLog, unitById } from './state.js';
import { attackTargets, checkBattleEnd, finishActivation, key, performAction, reachableTiles, unitAt } from './rules.js';
import { planEnemyTurn } from './enemy-ai.js';
import { drawBoard } from './render-board.js';
import { drawBackdrop, drawBanner, drawButtons, drawEndOverlay, drawForecast, drawLog, drawTurnOrder, drawUnitCard } from './render-ui.js';
import { seedFromQuery } from './rng.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const params = new URLSearchParams(location.search);
const seed = seedFromQuery(params);
let state = createBattle(0, seed);
let statusEl = document.getElementById('status');

function announce() {
  const unit = currentUnit(state);
  statusEl.textContent = state.phase === 'over'
    ? `${state.result}. Score ${state.score}.`
    : `${state.map.name}, round ${state.round}. ${unit ? `${unit.name} to act.` : ''} ${state.log[state.log.length - 1] || ''}`;
}

function render(time) {
  drawBackdrop(ctx);
  drawBanner(ctx, state);
  drawBoard(ctx, state, time);
  drawTurnOrder(ctx, state);
  drawUnitCard(ctx, state);
  drawForecast(ctx, state);
  drawButtons(ctx, state);
  drawLog(ctx, state);
  drawEndOverlay(ctx, state);
}

function frame(time) {
  maybeEnemyAct(time);
  render(time);
  requestAnimationFrame(frame);
}

function refreshForecast() {
  const unit = currentUnit(state);
  const hovered = state.hover ? unitAt(state, state.hover.x, state.hover.y) : null;
  if (unit && hovered && attackTargets(state, unit).some((t) => t.id === hovered.id)) {
    state.forecastTargetId = hovered.id;
  }
}

function playerClickTile(x, y) {
  const unit = currentUnit(state);
  if (!unit || unit.side !== 'player' || state.phase === 'over') return;
  state.cursor = { x, y };
  const clicked = unitAt(state, x, y);
  // Strike / mend a target already in range (before or after moving).
  if (clicked && attackTargets(state, unit).some((t) => t.id === clicked.id)) {
    performAction(state, unit, clicked);
    if (unit.kind === 'cleric') sfx.heal(); else sfx.hit();
    pushLog(state, `${unit.name}'s activation ends.`);
    finishActivation(state, unit);
    announce();
    return;
  }
  if (state.phase === 'move' && !unit.moved) {
    const reach = reachableTiles(state, unit);
    if (reach.has(key(x, y)) && !(x === unit.x && y === unit.y)) {
      unit.x = x; unit.y = y; unit.moved = true;
      state.phase = 'act';
      pushLog(state, `${unit.name} moves to ${'ABCDEFGHIJ'[x]}${y + 1}. Now strike, mend, or End turn.`);
      sfx.move();
      refreshForecast();
      announce();
      return;
    }
    if (x === unit.x && y === unit.y) { state.phase = 'act'; sfx.select(); }
  }
  refreshForecast();
}

function endTurn() {
  const unit = currentUnit(state);
  if (!unit || state.phase === 'over') return;
  if (unit.side === 'player') pushLog(state, `${unit.name} waits, guarding the line.`);
  finishActivation(state, unit);
  announce();
}

function nextMapOrRetry() {
  if (state.result === 'victory' && state.mapIndex < 2) {
    const carry = { score: state.score, kills: state.kills, totalRounds: state.totalRounds, level: state.level + 1 };
    state = createBattle(state.mapIndex + 1, seed, carry);
    pushLog(state, `Heroes level up to Lv${carry.level}: +3 HP, +1 ATK.`);
  } else if (state.result === 'victory') {
    state = createBattle(0, seed);
  } else {
    state = createBattle(state.mapIndex, seed, { score: 0, kills: 0, totalRounds: 0, level: state.level });
  }
  announce();
}

function maybeEnemyAct(time) {
  const unit = currentUnit(state);
  if (!unit || unit.side !== 'enemy' || state.phase === 'over' || state.frozenShot) return;
  if (!state.enemyTimer) { state.enemyTimer = time + 750; return; }
  if (time < state.enemyTimer) return;
  state.enemyTimer = 0;
  const plan = planEnemyTurn(state, unit);
  if (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y) {
    unit.x = plan.moveTo.x; unit.y = plan.moveTo.y; unit.moved = true;
    pushLog(state, `${unit.name} advances to ${'ABCDEFGHIJ'[unit.x]}${unit.y + 1}.`);
  }
  const target = plan.targetId ? unitById(state, plan.targetId) : null;
  if (target && target.alive && attackTargets(state, unit).some((t) => t.id === target.id)) {
    state.forecastTargetId = target.id;
    performAction(state, unit, target);
    sfx.hit();
  } else {
    pushLog(state, `${unit.name} holds position, watching for an opening.`);
  }
  finishActivation(state, unit);
  announce();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}
canvas.addEventListener('mousemove', (event) => {
  const p = canvasPos(event);
  const tx = Math.floor((p.x - BOARD_X) / TILE);
  const ty = Math.floor((p.y - BOARD_Y) / TILE);
  state.hover = tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS ? { x: tx, y: ty } : null;
  if (state.hover) { state.cursor = { ...state.hover }; refreshForecast(); }
});
canvas.addEventListener('click', (event) => {
  const p = canvasPos(event);
  for (const b of state.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.id === 'wait') endTurn();
      else if (b.id === 'next') nextMapOrRetry();
      else if (b.id === 'restart') { state = createBattle(0, seed); announce(); }
      return;
    }
  }
  const tx = Math.floor((p.x - BOARD_X) / TILE);
  const ty = Math.floor((p.y - BOARD_Y) / TILE);
  if (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS) playerClickTile(tx, ty);
});
window.addEventListener('keydown', (event) => {
  const k = event.key.toLowerCase();
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[k]) {
    event.preventDefault();
    state.cursor.x = Math.max(0, Math.min(COLS - 1, state.cursor.x + moves[k][0]));
    state.cursor.y = Math.max(0, Math.min(ROWS - 1, state.cursor.y + moves[k][1]));
    state.hover = { ...state.cursor };
    refreshForecast();
  } else if (k === 'enter') {
    if (state.phase === 'over') nextMapOrRetry();
    else playerClickTile(state.cursor.x, state.cursor.y);
  } else if (k === ' ' || k === 'e') { event.preventDefault(); endTurn(); }
  else if (k === 'r') { state = createBattle(0, seed); announce(); }
});

// --- Screenshot states: real game states, frozen mid-action for the cover ---
function setupShot(kind) {
  if (kind === 'start') {
    // Sella the archer acts first; Ghor is inside her 2-3 range, so the cover
    // shows move field, weapon range, turn order and a live forecast at once.
    const archer = state.units.find((u) => u.name === 'Sella');
    const brute = state.units.find((u) => u.name === 'Ghor');
    state.cursor = { x: brute.x, y: brute.y };
    state.hover = { x: brute.x, y: brute.y };
    state.forecastTargetId = brute.id;
    state.log = [
      'Map 1 · Ember Vale Crossing — defeat all 5 raiders.',
      'Sella acts first (speed 12). Blue = move, red rim = bow range 2-3.',
      `Forecast: Sella can hit Ghor now, or move first for high ground.`,
    ];
    void archer;
  } else if (kind === 'play') {
    state.round = 3;
    state.score = 485;
    state.kills = 2;
    const hp = { Bram: 21, Sella: 17, Orin: 22, Mira: 19, Ghor: 9, Vex: 0, Ula: 13, Durg: 24, Pik: 0 };
    for (const u of state.units) { u.hp = hp[u.name]; u.alive = u.hp > 0; }
    const mage = state.units.find((u) => u.name === 'Orin');
    mage.x = 5; mage.y = 4; // adjacent: Emberburst range 1-2 reaches Ghor
    const brute = state.units.find((u) => u.name === 'Ghor');
    brute.x = 6; brute.y = 4;
    const hexer = state.units.find((u) => u.name === 'Ula');
    hexer.x = 6; hexer.y = 5; // beside Ghor, so the splash honestly catches her
    state.order = state.units.filter((u) => u.alive).sort((a, b) => b.speed - a.speed || a.id - b.id).map((u) => u.id);
    state.turnIdx = state.order.indexOf(mage.id);
    state.phase = 'act';
    mage.moved = true;
    state.cursor = { x: brute.x, y: brute.y };
    state.hover = { x: brute.x, y: brute.y };
    state.forecastTargetId = brute.id;
    state.fx = [
      { type: 'shot', x: mage.x, y: mage.y, x2: brute.x, y2: brute.y, color: '#ffb347', frozen: true, born: 0 },
      { type: 'burst', x: brute.x, y: brute.y, color: '#ff7043', frozen: true, born: 0 },
      { type: 'text', x: brute.x, y: brute.y, text: '-14!', color: '#ffd166', frozen: true, born: 0 },
      { type: 'text', x: hexer.x, y: hexer.y, text: '-7', color: '#ffb347', frozen: true, born: 0 },
    ];
    state.log = [
      'Round 3 — Vex and Pik are down. Ghor and Ula stand close together.',
      'Orin casts Emberburst on Ghor: 14 damage, splash -7 catches Ula.',
      'Ghor at 9 HP — one more hit ends him, but his counter would hurt.',
    ];
  } else if (kind === 'end') {
    state.round = 6;
    state.score = 1240;
    state.kills = 5;
    const hp = { Bram: 18, Sella: 24, Orin: 11, Mira: 25 };
    for (const u of state.units) {
      if (u.side === 'enemy') { u.hp = 0; u.alive = false; }
      else u.hp = hp[u.name];
    }
    checkBattleEnd(state);
    state.log = [
      'Ula falls to Sella\'s longshot from the high crag.',
      'Victory in 6 rounds — all 4 heroes standing, banner raised!',
      'Heroes level up for Map 2 · Glasswater Ford.',
    ];
  }
  state.frozenShot = true;
}

const shot = params.get('shot');
if (shot) setupShot(shot);
announce();
requestAnimationFrame(frame);
void living;
