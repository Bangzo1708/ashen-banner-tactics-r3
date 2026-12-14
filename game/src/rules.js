// Tactics rules: movement reach, ranges, damage forecast, combat resolution.
import { COLS, ROWS, TERRAIN } from './config.js';
import { currentUnit, living, pushLog } from './state.js';

export const key = (x, y) => `${x},${y}`;
export const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export function terrainAt(state, x, y) { return TERRAIN[state.map.rows[y][x]]; }
export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs; allies can be passed, enemies block, nobody stacks.
export function reachableTiles(state, unit) {
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, from: null }]]);
  const queue = [best.get(key(unit.x, unit.y))];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inside(x, y)) continue;
      const t = terrainAt(state, x, y);
      if (t.blocked) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + t.move;
      if (cost > unit.move) continue;
      const old = best.get(key(x, y));
      if (!old || cost < old.cost) {
        const node = { x, y, cost, from: key(cur.x, cur.y) };
        best.set(key(x, y), node);
        queue.push(node);
      }
    }
  }
  for (const [k, node] of [...best]) {
    const occ = unitAt(state, node.x, node.y);
    if (occ && occ.id !== unit.id) best.delete(k);
  }
  return best;
}

export function pathTo(reach, x, y) {
  const path = [];
  let node = reach.get(key(x, y));
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.from ? reach.get(node.from) : null; }
  return path;
}

export function inWeaponRange(unit, fromX, fromY, target) {
  const d = dist(fromX, fromY, target.x, target.y);
  return d >= unit.minR && d <= unit.maxR;
}
export function attackTargets(state, unit, fromX = unit.x, fromY = unit.y) {
  const want = unit.kind === 'cleric' ? 'player' : (unit.side === 'player' ? 'enemy' : 'player');
  return living(state, want).filter((t) =>
    inWeaponRange(unit, fromX, fromY, t) && !(unit.kind === 'cleric' && t.id === unit.id));
}
export function attackTiles(state, unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = dist(unit.x, unit.y, x, y);
    if (d >= unit.minR && d <= unit.maxR) tiles.push({ x, y });
  }
  return tiles;
}

// The forecast the player reads before committing: damage, hit, crit, counter.
export function forecastDamage(state, attacker, defender, isCounter = false) {
  const atkGround = state.map.rows[attacker.y][attacker.x];
  const defGround = terrainAt(state, defender.x, defender.y);
  const heightBonus = atkGround === 'H' ? 2 : 0;
  const shieldwall = isCounter && attacker.kind === 'knight' ? 3 : 0;
  const dmg = Math.max(1, attacker.atk + heightBonus + shieldwall - defender.def - defGround.def);
  const hit = Math.max(30, Math.min(100, attacker.hit - defGround.avoid));
  return { dmg, hit, crit: attacker.crit, heightBonus, cover: defGround.avoid, groundDef: defGround.def };
}
export function forecast(state, attacker, defender) {
  if (attacker.kind === 'cleric' && defender.side === attacker.side) {
    return { heal: Math.min(14, defender.maxHp - defender.hp), hit: 100, crit: 0, counter: null };
  }
  const main = forecastDamage(state, attacker, defender);
  const canCounter = defender.alive && inWeaponRange(defender, defender.x, defender.y, attacker)
    && defender.kind !== 'cleric';
  return { ...main, counter: canCounter ? forecastDamage(state, defender, attacker, true) : null };
}

function addFx(state, fx) { state.fx.push({ born: performance.now(), ...fx }); }

export function resolveStrike(state, attacker, defender, isCounter = false) {
  const f = forecastDamage(state, attacker, defender, isCounter);
  const roll = Math.floor(state.rng() * 100);
  if (roll >= f.hit) {
    pushLog(state, `${attacker.name} strikes at ${defender.name} — MISS (${roll} vs ${f.hit}%${f.cover ? `, cover +${f.cover}` : ''}).`);
    addFx(state, { type: 'text', x: defender.x, y: defender.y, text: 'MISS', color: '#cfd8dc' });
    return { hit: false, dmg: 0, killed: false };
  }
  const crit = Math.floor(state.rng() * 100) < f.crit;
  const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
  defender.hp = Math.max(0, defender.hp - dmg);
  pushLog(state, `${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' CRIT' : ''} (${defender.hp}/${defender.maxHp} HP).`);
  addFx(state, { type: 'burst', x: defender.x, y: defender.y, color: crit ? '#ffd166' : '#ff7043' });
  addFx(state, { type: 'text', x: defender.x, y: defender.y, text: `-${dmg}${crit ? '!' : ''}`, color: crit ? '#ffd166' : '#ffffff' });
  state.shake = crit ? 6 : 3;
  if (defender.hp <= 0 && defender.alive) {
    defender.alive = false;
    pushLog(state, `${defender.name} the ${defender.label} falls!`);
    if (attacker.side === 'player') { state.kills++; state.score += 120; }
  }
  // Emberburst / hex splash: half damage to everyone beside the target.
  if (!isCounter && (attacker.kind === 'mage' || attacker.kind === 'hexer')) {
    for (const other of state.units.filter((u) => u.alive && u.id !== defender.id
      && dist(u.x, u.y, defender.x, defender.y) === 1 && u.side !== attacker.side)) {
      const splash = Math.max(1, Math.floor(dmg / 2));
      other.hp = Math.max(0, other.hp - splash);
      pushLog(state, `Splash catches ${other.name} for ${splash}.`);
      addFx(state, { type: 'text', x: other.x, y: other.y, text: `-${splash}`, color: '#ffb347' });
      if (other.hp <= 0) { other.alive = false; if (attacker.side === 'player') { state.kills++; state.score += 120; } }
    }
  }
  return { hit: true, dmg, killed: !defender.alive };
}

export function performAction(state, unit, target) {
  if (unit.kind === 'cleric' && target.side === unit.side) {
    const healed = Math.min(14, target.maxHp - target.hp);
    target.hp += healed;
    pushLog(state, `${unit.name} mends ${target.name} for +${healed} HP.`);
    addFx(state, { type: 'text', x: target.x, y: target.y, text: `+${healed}`, color: '#8be28b' });
    addFx(state, { type: 'burst', x: target.x, y: target.y, color: '#8be28b' });
    state.score += 25;
    return;
  }
  addFx(state, { type: 'shot', x: unit.x, y: unit.y, x2: target.x, y2: target.y, color: unit.trim });
  const result = resolveStrike(state, unit, target);
  if (result.hit) state.score += unit.side === 'player' ? 15 : 0;
  if (target.alive && target.kind !== 'cleric' && inWeaponRange(target, target.x, target.y, unit)) {
    pushLog(state, `${target.name} counterattacks!`);
    resolveStrike(state, target, unit, true);
  }
}

export function checkBattleEnd(state) {
  if (living(state, 'enemy').length === 0) {
    state.result = 'victory'; state.phase = 'over';
    state.score += 300 + living(state, 'player').length * 80;
    pushLog(state, 'Victory! The banner still stands.');
    return true;
  }
  if (living(state, 'player').length === 0) {
    state.result = 'defeat'; state.phase = 'over';
    pushLog(state, 'Defeat — the banner falls.');
    return true;
  }
  return false;
}

// Advance initiative; a fresh round heals fort-sitters and clears acted flags.
export function advanceTurn(state) {
  if (checkBattleEnd(state)) return;
  for (let guard = 0; guard < 40; guard++) {
    state.turnIdx++;
    if (state.turnIdx >= state.order.length) {
      state.turnIdx = 0;
      state.round++;
      state.totalRounds++;
      for (const u of state.units) {
        u.acted = false; u.moved = false;
        if (u.alive && state.map.rows[u.y][u.x] === 'T') u.hp = Math.min(u.maxHp, u.hp + 4);
      }
      state.order = state.units.filter((u) => u.alive)
        .sort((a, b) => b.speed - a.speed || a.id - b.id).map((u) => u.id);
      pushLog(state, `— Round ${state.round} —`);
    }
    const unit = currentUnit(state);
    if (unit && !unit.acted) {
      state.phase = 'move';
      state.cursor = { x: unit.x, y: unit.y };
      state.forecastTargetId = null;
      return;
    }
  }
}
export function finishActivation(state, unit) {
  unit.acted = true;
  advanceTurn(state);
}
