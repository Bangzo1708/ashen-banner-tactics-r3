// Board rendering: terrain tiles, range overlays, unit silhouettes, effects.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';
import { attackTiles, key, pathTo, reachableTiles } from './rules.js';
import { currentUnit } from './state.js';

export const tileCenter = (x, y) => ({ px: BOARD_X + x * TILE + TILE / 2, py: BOARD_Y + y * TILE + TILE / 2 });

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
export { rounded };

const TILE_PAINT = {
  '.': ['#7fae56', '#6f9c4a'], F: ['#4e7d46', '#40693b'], H: ['#b09a6a', '#9a8457'],
  W: ['#3d7ea6', '#2f6a8f'], R: ['#8d8578', '#766f62'], T: ['#c9b083', '#b39a6d'],
};

export function drawTerrainTile(ctx, ch, x, y, seedFlip) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const [a, b] = TILE_PAINT[ch];
  const grad = ctx.createLinearGradient(px, py, px, py + TILE);
  grad.addColorStop(0, seedFlip ? a : b);
  grad.addColorStop(1, seedFlip ? b : a);
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.save();
  ctx.beginPath(); ctx.rect(px, py, TILE, TILE); ctx.clip();
  if (ch === '.') {
    ctx.strokeStyle = 'rgba(46,84,32,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const gx = px + 10 + ((x * 37 + y * 17 + i * 23) % 52);
      const gy = py + 14 + ((x * 13 + y * 29 + i * 19) % 46);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8); ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 6, gy - 9); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,150,80,0.5)';
    ctx.beginPath(); ctx.arc(px + 14 + (x * 29 + y * 11) % 44, py + 12 + (x * 7 + y * 31) % 48, 2.4, 0, 7); ctx.fill();
  } else if (ch === 'F') {
    for (const [ox, oy, s] of [[20, 44, 1], [46, 38, 1.2], [34, 58, 0.85]]) {
      ctx.fillStyle = '#5a4030'; ctx.fillRect(px + ox - 3, py + oy, 6, 12);
      ctx.fillStyle = '#2e5d33';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 30 * s); ctx.lineTo(px + ox - 15 * s, py + oy + 4); ctx.lineTo(px + ox + 15 * s, py + oy + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3c7a43';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 38 * s); ctx.lineTo(px + ox - 11 * s, py + oy - 12 * s); ctx.lineTo(px + ox + 11 * s, py + oy - 12 * s); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'H') {
    ctx.fillStyle = '#8a744e';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 60); ctx.lineTo(px + 36, py + 16); ctx.lineTo(px + 64, py + 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath(); ctx.moveTo(px + 36, py + 16); ctx.lineTo(px + 27, py + 30); ctx.lineTo(px + 36, py + 26); ctx.lineTo(px + 45, py + 30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,72,44,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 36, py + 26); ctx.lineTo(px + 30, py + 58); ctx.stroke();
  } else if (ch === 'W') {
    ctx.strokeStyle = 'rgba(220,245,255,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = px + 8 + i * 14, wy = py + 18 + r * 18 + Math.sin(i * 1.7 + r + x) * 3;
        i === 0 ? ctx.moveTo(wx, wy) : ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
  } else if (ch === 'R') {
    ctx.fillStyle = '#6e675c';
    for (const [ox, oy, w, h] of [[8, 38, 26, 22], [34, 26, 28, 34], [16, 14, 20, 18], [44, 48, 20, 16]]) {
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy + h); ctx.lineTo(px + ox + 4, py + oy); ctx.lineTo(px + ox + w - 4, py + oy + 3); ctx.lineTo(px + ox + w, py + oy + h); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(40,36,30,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 20, py + 16); ctx.lineTo(px + 30, py + 40); ctx.lineTo(px + 24, py + 60); ctx.stroke();
  } else if (ch === 'T') {
    ctx.fillStyle = '#a68d5f'; ctx.fillRect(px + 10, py + 22, 52, 42);
    ctx.fillStyle = '#8f774e';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 10 + i * 14, py + 12, 9, 12);
    ctx.fillStyle = '#4a3826'; ctx.fillRect(px + 30, py + 42, 12, 22);
    ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px + 36, py + 12); ctx.lineTo(px + 36, py - 2); ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(px + 36, py - 2); ctx.lineTo(px + 54, py + 3); ctx.lineTo(px + 36, py + 9); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,26,18,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

export function drawRangeOverlay(ctx, state) {
  const unit = currentUnit(state);
  if (!unit || state.phase === 'over') return;
  // Attack reach first (red rim) so the blue move field never hides it.
  for (const t of attackTiles(state, unit)) {
    const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
    ctx.fillStyle = 'rgba(231,76,60,0.20)';
    ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
    ctx.strokeStyle = 'rgba(255,92,72,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
  }
  if (state.phase === 'move' && unit.side === 'player' && !unit.moved) {
    const reach = reachableTiles(state, unit);
    for (const node of reach.values()) {
      if (node.x === unit.x && node.y === unit.y) continue;
      const px = BOARD_X + node.x * TILE, py = BOARD_Y + node.y * TILE;
      ctx.fillStyle = 'rgba(64,156,255,0.38)';
      rounded(ctx, px + 5, py + 5, TILE - 10, TILE - 10, 9); ctx.fill();
      ctx.fillStyle = 'rgba(230,245,255,0.9)';
      ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2, 4, 0, 7); ctx.fill();
    }
    const hover = state.hover || state.cursor;
    if (hover && reach.has(key(hover.x, hover.y))) {
      const path = pathTo(reach, hover.x, hover.y);
      ctx.strokeStyle = '#ffe082'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      path.forEach((p, i) => { const c = tileCenter(p.x, p.y); i === 0 ? ctx.moveTo(c.px, c.py) : ctx.lineTo(c.px, c.py); });
      ctx.stroke();
    }
  }
}

// Distinct canvas silhouettes per class — no emoji, no borrowed art.
export function drawUnitFigure(ctx, unit, cx, cy, scale = 1) {
  const s = scale;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(0, 24, 20, 6, 0, 0, 7); ctx.fill();
  const body = unit.color, trim = unit.trim;
  const robe = (wTop, wBot, h) => {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-wTop, -8); ctx.lineTo(wTop, -8); ctx.lineTo(wBot, h); ctx.lineTo(-wBot, h); ctx.closePath(); ctx.fill();
  };
  const head = (skin = '#f2c79b') => { ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -18, 9, 0, 7); ctx.fill(); };
  if (unit.kind === 'knight') {
    robe(13, 17, 24); head('#d9d9d9');
    ctx.fillStyle = '#b8c4cc'; ctx.fillRect(-9, -28, 18, 12);
    ctx.fillStyle = trim; ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(14, -36, 18, -22); ctx.quadraticCurveTo(8, -26, 0, -24); ctx.fill();
    ctx.fillStyle = '#dfe7ec'; ctx.strokeStyle = '#7a8a94'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-22, -10); ctx.lineTo(-8, -10); ctx.lineTo(-8, 8); ctx.quadraticCurveTo(-15, 20, -22, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-17, -6, 4, 16);
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(14, 6); ctx.lineTo(28, -18); ctx.stroke();
    ctx.strokeStyle = '#8a6d3b'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(18, 4); ctx.stroke();
  } else if (unit.kind === 'archer' || unit.kind === 'slinger') {
    robe(11, 15, 24); head();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-11, -14); ctx.quadraticCurveTo(0, -34, 12, -14); ctx.quadraticCurveTo(0, -22, -11, -14); ctx.fill();
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(16, -2, 20, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f5f0dc'; ctx.lineWidth = 1.6;
    const bx = 16 + Math.cos(1.25) * 20, by = Math.sin(1.25) * 20;
    ctx.beginPath(); ctx.moveTo(bx, -2 - by); ctx.lineTo(bx, -2 + by); ctx.stroke();
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(26, -2); ctx.stroke();
    ctx.fillStyle = trim; ctx.beginPath(); ctx.moveTo(26, -2); ctx.lineTo(19, -6); ctx.lineTo(19, 2); ctx.closePath(); ctx.fill();
  } else if (unit.kind === 'mage' || unit.kind === 'hexer') {
    robe(10, 18, 25); head(unit.kind === 'hexer' ? '#cfe0b8' : '#f2c79b');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-16, -22); ctx.lineTo(16, -22); ctx.lineTo(4, -46); ctx.quadraticCurveTo(-2, -34, -6, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = trim; ctx.fillRect(-16, -24, 32, 4);
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, 22); ctx.lineTo(22, -24); ctx.stroke();
    const orb = ctx.createRadialGradient(22, -28, 1, 22, -28, 10);
    orb.addColorStop(0, '#fff7d6'); orb.addColorStop(0.5, trim); orb.addColorStop(1, 'rgba(255,120,40,0.15)');
    ctx.fillStyle = orb; ctx.beginPath(); ctx.arc(22, -28, 10, 0, 7); ctx.fill();
  } else if (unit.kind === 'cleric') {
    robe(11, 17, 25); head();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(0, -20, 13, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(17, 22); ctx.lineTo(17, -26); ctx.moveTo(9, -18); ctx.lineTo(25, -18); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-2.5, 0, 5, 15); ctx.fillRect(-7, 5, 14, 5);
  } else if (unit.kind === 'brute') {
    robe(17, 20, 24); head('#d9a06b');
    ctx.strokeStyle = '#e8e0cc'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-9, -24); ctx.quadraticCurveTo(-22, -30, -20, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -24); ctx.quadraticCurveTo(22, -30, 20, -16); ctx.stroke();
    ctx.fillStyle = '#3a3a3a'; ctx.fillRect(-16, -8, 32, 9);
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(26, -16); ctx.stroke();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath(); ctx.moveTo(26, -22); ctx.quadraticCurveTo(42, -12, 34, 2); ctx.quadraticCurveTo(28, -6, 24, -8); ctx.closePath(); ctx.fill();
  } else { // stalker
    robe(10, 14, 24); head('#e6c39a');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-12, -12); ctx.quadraticCurveTo(0, -36, 13, -12); ctx.quadraticCurveTo(4, -20, -12, -12); ctx.fill();
    ctx.fillStyle = '#1c1426'; ctx.fillRect(-8, -21, 16, 6);
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(12, 4); ctx.lineTo(27, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-24, -4); ctx.stroke();
  }
  ctx.restore();
}

export function drawUnits(ctx, state, time) {
  const current = currentUnit(state);
  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    const { px, py } = tileCenter(unit.x, unit.y);
    const isCurrent = current && unit.id === current.id && state.phase !== 'over';
    ctx.strokeStyle = unit.side === 'player' ? '#57b6ff' : '#ff5c48';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px, py + 25, 25, 9, 0, 0, 7); ctx.stroke();
    if (isCurrent) {
      const pulse = 30 + Math.sin(time / 220) * 3;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(px, py + 25, pulse, 12, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.moveTo(px - 8, py - 58); ctx.lineTo(px + 8, py - 58); ctx.lineTo(px, py - 46); ctx.closePath(); ctx.fill();
    }
    ctx.save();
    if (unit.acted && !isCurrent) ctx.globalAlpha = 0.55;
    drawUnitFigure(ctx, unit, px, py + 2, 1);
    ctx.restore();
    // HP bar with numbers, readable when the cover shrinks.
    const w = 52, frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = 'rgba(10,14,10,0.78)';
    rounded(ctx, px - w / 2 - 2, py - 44, w + 4, 13, 4); ctx.fill();
    ctx.fillStyle = frac > 0.5 ? '#58c472' : frac > 0.25 ? '#f2b134' : '#e74c3c';
    if (frac > 0) { rounded(ctx, px - w / 2, py - 42, w * frac, 9, 3); ctx.fill(); }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${unit.hp}`, px, py - 37);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(10,14,10,0.72)';
    const label = `${unit.name} Lv${unit.level}`;
    const tw = ctx.measureText(label).width + 10;
    rounded(ctx, px - tw / 2, py + 27, tw, 15, 4); ctx.fill();
    ctx.fillStyle = unit.side === 'player' ? '#bfe3ff' : '#ffc4b8';
    ctx.fillText(label, px, py + 35);
  }
}

export function drawEffects(ctx, state, time) {
  state.fx = state.fx.filter((fx) => fx.frozen || time - fx.born < 1400);
  for (const fx of state.fx) {
    const age = fx.frozen ? 0.45 : Math.min(1, (time - fx.born) / 1400);
    if (fx.type === 'shot') {
      const a = tileCenter(fx.x, fx.y), b = tileCenter(fx.x2, fx.y2);
      const mx = (a.px + b.px) / 2, my = Math.min(a.py, b.py) - 90;
      ctx.strokeStyle = fx.color; ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(a.px, a.py - 18); ctx.quadraticCurveTo(mx, my, b.px, b.py - 18); ctx.stroke();
      ctx.setLineDash([]);
      const t = fx.frozen ? 0.72 : age;
      const qx = (1 - t) * (1 - t) * a.px + 2 * (1 - t) * t * mx + t * t * b.px;
      const qy = (1 - t) * (1 - t) * (a.py - 18) + 2 * (1 - t) * t * my + t * t * (b.py - 18);
      ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(qx, qy, 7, 0, 7); ctx.fill();
      ctx.fillStyle = fx.color; ctx.beginPath(); ctx.arc(qx, qy, 4.5, 0, 7); ctx.fill();
    } else if (fx.type === 'burst') {
      const { px, py } = tileCenter(fx.x, fx.y);
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + fx.x;
        const r = 12 + age * 42;
        ctx.fillStyle = i % 3 ? fx.color : '#fff3c4';
        ctx.globalAlpha = 1 - age * 0.55;
        ctx.beginPath(); ctx.arc(px + Math.cos(ang) * r, py - 12 + Math.sin(ang) * r * 0.8, 5 - age * 2, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = fx.color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(px, py - 12, 18 + age * 30, 0, 7); ctx.stroke();
    } else if (fx.type === 'text') {
      const { px, py } = tileCenter(fx.x, fx.y);
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,10,5,0.85)';
      const yy = py - 52 - age * 26;
      ctx.strokeText(fx.text, px, yy);
      ctx.fillStyle = fx.color;
      ctx.fillText(fx.text, px, yy);
    }
  }
}

export function drawBoard(ctx, state, time) {
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rounded(ctx, BOARD_X - 8, BOARD_Y - 4, COLS * TILE + 16, ROWS * TILE + 16, 14); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    drawTerrainTile(ctx, state.map.rows[y][x], x, y, (x + y) % 2 === 0);
  }
  drawRangeOverlay(ctx, state);
  // Cursor frame
  const c = state.cursor;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X + c.x * TILE + 2, BOARD_Y + c.y * TILE + 2, TILE - 4, TILE - 4);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5;
  ctx.strokeRect(BOARD_X + c.x * TILE + 6, BOARD_Y + c.y * TILE + 6, TILE - 12, TILE - 12);
  drawUnits(ctx, state, time);
  drawEffects(ctx, state, time);
  ctx.restore();
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 0.4);
}
