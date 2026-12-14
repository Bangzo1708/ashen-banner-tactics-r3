// Battle state construction: units, initiative order, campaign carry-over.
import { CLASSES, MAPS } from './config.js';
import { makeRng } from './rng.js';

let nextId = 1;
export function makeUnit(kind, name, side, x, y, level = 1) {
  const c = CLASSES[kind];
  const bonus = side === 'player' ? (level - 1) * 3 : 0;
  return {
    id: nextId++, kind, name, side, x, y, level,
    label: c.label, maxHp: c.hp + bonus, hp: c.hp + bonus,
    atk: c.atk + (level - 1), def: c.def, move: c.move,
    minR: c.minR, maxR: c.maxR, speed: c.speed, hit: c.hit, crit: c.crit,
    color: c.color, trim: c.trim, ability: c.ability,
    acted: false, moved: false, alive: true,
  };
}

export function initiativeOrder(units) {
  return units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id)
    .map((u) => u.id);
}

export function createBattle(mapIndex = 0, seed = 1, carry = null) {
  nextId = 1;
  const map = MAPS[mapIndex % MAPS.length];
  const level = carry ? carry.level : 1;
  const units = [
    ...map.players.map(([kind, name, x, y]) => makeUnit(kind, name, 'player', x, y, level)),
    ...map.enemies.map(([kind, name, x, y]) => makeUnit(kind, name, 'enemy', x, y, 1)),
  ];
  const order = initiativeOrder(units);
  const state = {
    mapIndex, map, seed, rng: makeRng(seed * 7919 + mapIndex * 104729),
    units, order, turnIdx: 0, round: 1,
    phase: 'move', // move -> act -> (next unit) ; over at the end
    cursor: { x: units[1].x, y: units[1].y },
    hover: null, forecastTargetId: null,
    log: [`${map.name} — ${map.objective}`],
    fx: [], buttons: [], banner: null,
    score: carry ? carry.score : 0,
    kills: carry ? carry.kills : 0,
    totalRounds: carry ? carry.totalRounds : 0,
    level, result: null, enemyTimer: 0, shake: 0,
  };
  const first = currentUnit(state);
  state.cursor = { x: first.x, y: first.y };
  state.log.push(`${first.name} the ${first.label} acts first (speed ${first.speed}).`);
  return state;
}

export function currentUnit(state) {
  const id = state.order[state.turnIdx];
  return state.units.find((u) => u.id === id && u.alive) || null;
}
export function unitById(state, id) {
  return state.units.find((u) => u.id === id) || null;
}
export function living(state, side) {
  return state.units.filter((u) => u.alive && u.side === side);
}
export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.splice(0, state.log.length - 30);
}
