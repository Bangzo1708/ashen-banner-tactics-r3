// Enemy brain: score every reachable tile by the best shot it offers,
// terrain safety and distance to the nearest hero, then take the best plan.
import { attackTargets, forecastDamage, key, reachableTiles, terrainAt, dist } from './rules.js';
import { living } from './state.js';

export function planEnemyTurn(state, unit) {
  const reach = reachableTiles(state, unit);
  const heroes = living(state, 'player');
  let best = null;
  for (const node of reach.values()) {
    const ground = terrainAt(state, node.x, node.y);
    let score = ground.def * 4 + ground.avoid / 8;
    const nearest = Math.min(...heroes.map((h) => dist(node.x, node.y, h.x, h.y)));
    score -= nearest * 2.2;
    if (unit.minR >= 2 && nearest < 2) score -= 18; // ranged units keep their distance
    let target = null;
    for (const hero of attackTargets(state, unit, node.x, node.y)) {
      const ghost = { ...unit, x: node.x, y: node.y };
      const f = forecastDamage(state, ghost, hero);
      let value = f.dmg * (f.hit / 100) + (f.dmg >= hero.hp ? 60 : 0) + (hero.maxHp - hero.hp) * 0.35;
      if (unit.kind === 'mage' || unit.kind === 'hexer') value += 6;
      if (!target || value > target.value) target = { hero, value };
    }
    if (target) score += 40 + target.value;
    score += state.rng() * 1.5; // seeded tie-break, never wild
    if (!best || score > best.score) best = { moveTo: { x: node.x, y: node.y }, targetId: target ? target.hero.id : null, score };
  }
  return best || { moveTo: { x: unit.x, y: unit.y }, targetId: null, score: 0 };
}
export { key };
