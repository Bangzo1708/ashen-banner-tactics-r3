// Interface rendering: banner, turn order, unit card, forecast, log, endings.
import { PANEL_X, TERRAIN, VIEW_H, VIEW_W } from './config.js';
import { forecast, terrainAt, unitAt } from './rules.js';
import { currentUnit, living, unitById } from './state.js';
import { drawUnitFigure, rounded } from './render-board.js';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(24,30,38,0.92)';
  rounded(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.35)'; ctx.lineWidth = 1.5;
  rounded(ctx, x, y, w, h, 12); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 14, y + 22);
  }
}
function wrap(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++; line = word;
      if (lines >= maxLines) return y + lines * lineH;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
  return y + (lines + 1) * lineH;
}

export function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#1d2733');
  grad.addColorStop(0.55, '#27313a');
  grad.addColorStop(1, '#171d24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,150,80,0.10)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % VIEW_W, y = (i * 97) % VIEW_H;
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 7); ctx.fill();
  }
}

export function drawBanner(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  grad.addColorStop(0, '#3a2418'); grad.addColorStop(0.5, '#5a3420'); grad.addColorStop(1, '#2c1c12');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, 88);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, 88, VIEW_W, 3);
  // Little banner flag
  ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(34, 14); ctx.lineTo(34, 76); ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(34, 16); ctx.lineTo(84, 27); ctx.lineTo(34, 42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(48, 28, 6, 0, 7); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText('ASHEN BANNER', 100, 48);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#f4d9a8';
  ctx.fillText('Turn-based tactics of the Ember Vale', 102, 72);
  ctx.textAlign = 'right';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(state.map.name, VIEW_W - 24, 36);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`Round ${state.round}   ·   Score ${state.score}   ·   Foes left ${living(state, 'enemy').length}`, VIEW_W - 24, 62);
  ctx.fillStyle = '#bfe3ff';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(state.map.objective, VIEW_W - 24, 82);
}

export function drawTurnOrder(ctx, state) {
  panel(ctx, PANEL_X, 104, 488, 108, 'TURN ORDER  ·  initiative by speed');
  const current = currentUnit(state);
  const ids = state.order.filter((id) => unitById(state, id)?.alive);
  ids.forEach((id, i) => {
    const unit = unitById(state, id);
    const x = PANEL_X + 14 + (i % 9) * 52;
    const y = 134 + Math.floor(i / 9) * 0;
    const active = current && unit.id === current.id;
    ctx.fillStyle = active ? '#ffd166' : unit.side === 'player' ? '#23425e' : '#5e2a24';
    rounded(ctx, x, y, 46, 58, 9); ctx.fill();
    if (active) { ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3; rounded(ctx, x, y, 46, 58, 9); ctx.stroke(); }
    ctx.save();
    if (unit.acted && !active) ctx.globalAlpha = 0.45;
    drawUnitFigure(ctx, unit, x + 23, y + 30, 0.52);
    ctx.restore();
    ctx.fillStyle = active ? '#3a2418' : '#ffffff';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unit.name, x + 23, y + 53);
    if (i < ids.length - 1 && i % 9 < 8) {
      ctx.fillStyle = '#ffd166'; ctx.font = '900 14px system-ui, sans-serif';
      ctx.fillText('›', x + 49, y + 34);
    }
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe3f2';
  ctx.font = '600 13px system-ui, sans-serif';
  const who = current ? `${current.name} (${current.side === 'player' ? 'your move' : 'enemy acting'})` : '';
  ctx.fillText(who, PANEL_X + 14, 104 + 100);
}

export function drawUnitCard(ctx, state) {
  const y = 222;
  panel(ctx, PANEL_X, y, 488, 168, 'UNIT');
  const hovered = state.hover ? unitAt(state, state.hover.x, state.hover.y) : null;
  const unit = hovered || currentUnit(state);
  if (!unit) return;
  ctx.fillStyle = unit.side === 'player' ? '#1d3a52' : '#4a2420';
  rounded(ctx, PANEL_X + 14, y + 34, 92, 118, 10); ctx.fill();
  drawUnitFigure(ctx, unit, PANEL_X + 60, y + 92, 1.25);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText(`${unit.name} · Lv${unit.level}`, PANEL_X + 120, y + 58);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = unit.side === 'player' ? '#8fd0ff' : '#ff9d8a';
  ctx.fillText(`${unit.label}  ${unit.side === 'player' ? '(yours)' : '(enemy)'}`, PANEL_X + 120, y + 80);
  const ground = terrainAt(state, unit.x, unit.y);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#e8eef2';
  ctx.fillText(`HP ${unit.hp}/${unit.maxHp}   ATK ${unit.atk}   DEF ${unit.def}`, PANEL_X + 120, y + 104);
  ctx.fillText(`MOV ${unit.move}   RNG ${unit.minR}-${unit.maxR}   SPD ${unit.speed}   HIT ${unit.hit}%`, PANEL_X + 120, y + 126);
  ctx.fillStyle = '#a8e6a1';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(`On ${ground.name}: ${ground.blurb}`, PANEL_X + 120, y + 148);
  ctx.fillStyle = '#f4d9a8';
  ctx.font = 'italic 600 13.5px system-ui, sans-serif';
  wrap(ctx, unit.ability, PANEL_X + 120, y + 166, 352, 16, 1);
}

export function drawForecast(ctx, state) {
  const y = 400;
  panel(ctx, PANEL_X, y, 488, 128, 'DAMAGE FORECAST  ·  before you commit');
  const unit = currentUnit(state);
  const target = state.forecastTargetId ? unitById(state, state.forecastTargetId) : null;
  ctx.textAlign = 'left';
  if (!unit || !target || !target.alive) {
    ctx.fillStyle = '#cfe3f2';
    ctx.font = '600 15px system-ui, sans-serif';
    wrap(ctx, unit && unit.side === 'player'
      ? 'Blue tiles = movement. Red-rimmed tiles = weapon range. Hover a foe in range to preview damage, hit chance and the counterattack.'
      : 'The enemy is planning its move… watch the red rings.', PANEL_X + 14, y + 52, 458, 21, 3);
    return;
  }
  const f = forecast(state, unit, target);
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${unit.name}  →  ${target.name}`, PANEL_X + 14, y + 56);
  ctx.font = '800 19px system-ui, sans-serif';
  if (f.heal !== undefined) {
    ctx.fillStyle = '#8be28b';
    ctx.fillText(`Mend +${f.heal} HP   ·   always lands`, PANEL_X + 14, y + 88);
  } else {
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`Damage ${f.dmg}    Hit ${f.hit}%    Crit ${f.crit}%`, PANEL_X + 14, y + 88);
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = '#cfe3f2';
    const why = [f.heightBonus ? 'high ground +2' : null, f.cover ? `cover −${f.cover} hit` : null,
      f.groundDef ? `terrain −${f.groundDef} dmg` : null].filter(Boolean).join(' · ') || 'open ground, no modifiers';
    ctx.fillText(why, PANEL_X + 14, y + 110);
  }
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = f.counter ? '#ff9d8a' : '#8be28b';
  ctx.textAlign = 'right';
  ctx.fillText(f.counter
    ? `Counter ${f.counter.dmg} @ ${f.counter.hit}%`
    : 'No counter — safe', PANEL_X + 474, y + 56);
  ctx.textAlign = 'left';
}

export function drawButtons(ctx, state) {
  state.buttons = [];
  const defs = state.phase === 'over'
    ? [['next', state.result === 'victory' ? (state.mapIndex >= 2 ? 'Play again' : 'Next map ▸') : 'Retry map'], ['restart', 'Restart campaign']]
    : [['wait', 'End turn / Wait'], ['restart', 'Restart']];
  defs.forEach(([id, label], i) => {
    const x = PANEL_X + i * 248, y = 538, w = 240, h = 52;
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, i === 0 ? '#c0392b' : '#3a4a5a');
    grad.addColorStop(1, i === 0 ? '#96281b' : '#27313a');
    ctx.fillStyle = grad;
    rounded(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    rounded(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    state.buttons.push({ id, x, y, w, h });
  });
  ctx.textBaseline = 'alphabetic';
  panel(ctx, PANEL_X, 600, 488, 80, 'HOW TO PLAY');
  ctx.fillStyle = '#e8eef2';
  ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  wrap(ctx, 'Click a blue tile to move, then click a foe in red range to strike (or End turn). Keys: arrows/WASD cursor, Enter confirm, Space wait, R restart.', PANEL_X + 14, 600 + 46, 458, 19, 2);
}

export function drawLog(ctx, state) {
  panel(ctx, 24, 692, 720, 92, 'BATTLE LOG');
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#fff3d6' : '#b9c9d6';
    ctx.fillText(line.length > 92 ? `${line.slice(0, 92)}…` : line, 40, 692 + 44 + i * 20);
  });
  panel(ctx, PANEL_X, 692, 488, 92, 'TERRAIN LEGEND');
  ctx.font = '600 13.5px system-ui, sans-serif';
  const items = [['F', 'Wood cover'], ['H', 'Hill +2 dmg'], ['T', 'Fort heal'], ['W', 'Water blocks'], ['R', 'Rubble blocks']];
  items.forEach(([ch, label], i) => {
    const x = PANEL_X + 14 + (i % 3) * 162;
    const y = 692 + 42 + Math.floor(i / 3) * 26;
    ctx.fillStyle = { F: '#4e7d46', H: '#b09a6a', T: '#c9b083', W: '#3d7ea6', R: '#8d8578' }[ch];
    rounded(ctx, x, y - 13, 18, 18, 4); ctx.fill();
    ctx.fillStyle = '#e8eef2';
    ctx.fillText(label, x + 24, y + 1);
  });
  void TERRAIN;
}

export function drawEndOverlay(ctx, state) {
  if (state.phase !== 'over') return;
  ctx.fillStyle = 'rgba(12,10,14,0.62)';
  ctx.fillRect(0, 88, VIEW_W, VIEW_H - 88);
  const x = 120, y = 170, w = 620, h = 420; // left of the panel so Next map stays visible
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#2e3d4d'); grad.addColorStop(1, '#1a232e');
  ctx.fillStyle = grad;
  rounded(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  rounded(ctx, x, y, w, h, 20); ctx.stroke();
  const win = state.result === 'victory';
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? '#ffd166' : '#ff9d8a';
  ctx.font = '900 58px Georgia, serif';
  ctx.fillText(win ? 'VICTORY!' : 'DEFEAT', x + w / 2, y + 84);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = '#e8eef2';
  ctx.fillText(win
    ? (state.mapIndex >= 2 ? 'The Ashen Banner flies over the Ember Vale.' : `${state.map.name.split('·')[1].trim()} is yours. The warband retreats.`)
    : 'The banner falls… regroup and try a new formation.', x + w / 2, y + 118);
  if (win) {
    const survivors = living(state, 'player').length;
    const stars = survivors >= 4 ? 3 : survivors >= 3 ? 2 : 1;
    for (let i = 0; i < 3; i++) {
      const sx = x + w / 2 + (i - 1) * 84, sy = y + 172;
      ctx.fillStyle = i < stars ? '#ffd166' : '#4a5560';
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const ang = -Math.PI / 2 + p * Math.PI / 5;
        const r = p % 2 ? 15 : 34;
        const px = sx + Math.cos(ang) * r, py = sy + Math.sin(ang) * r;
        p === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
  }
  const survivors = living(state, 'player');
  survivors.forEach((unit, i) => {
    drawUnitFigure(ctx, unit, x + w / 2 + (i - (survivors.length - 1) / 2) * 110, y + 262, 1.15);
    ctx.fillStyle = '#bfe3ff';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`${unit.name} ${unit.hp} HP`, x + w / 2 + (i - (survivors.length - 1) / 2) * 110, y + 302);
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`Score ${state.score}  ·  Foes felled ${state.kills}  ·  Rounds ${state.round}  ·  Heroes ${survivors.length}/4`, x + w / 2, y + 348);
  ctx.fillStyle = '#f4d9a8';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(win && state.mapIndex < 2 ? 'Heroes level up (+HP, +ATK) for the next map. Press Enter or Next map.' : 'Press Enter to play again.', x + w / 2, y + 382);
}
