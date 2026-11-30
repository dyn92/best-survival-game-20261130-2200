// Emberfall Vale — everything the eye sees: terrain, creatures, firelight,
// rain, and the HUD. No emoji anywhere: every icon is drawn, so the game
// reads the same on any machine, including a headless screenshot run.
import { CONFIG, ITEMS, RECIPES } from './config.js';
import { daylight, isNight, timeLabel } from './world.js';

const GRASS_A = '#5d8a48';
const GRASS_B = '#547e41';
const GRASS_C = '#679652';

// Small vector icons, drawn with canvas paths.
function drawIcon(ctx, item, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'wood') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-s * 0.5, -s * 0.22, s, s * 0.44);
    ctx.fillStyle = '#c89a5e';
    ctx.beginPath();
    ctx.arc(s * 0.5, 0, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(s * 0.5, 0, s * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'stone') {
    ctx.fillStyle = '#9aa3ad';
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, s * 0.3);
    ctx.lineTo(-s * 0.3, -s * 0.35);
    ctx.lineTo(s * 0.25, -s * 0.4);
    ctx.lineTo(s * 0.48, s * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7d838d';
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, -s * 0.35);
    ctx.lineTo(s * 0.25, -s * 0.4);
    ctx.lineTo(s * 0.1, s * 0.05);
    ctx.closePath();
    ctx.fill();
  } else if (item === 'berry') {
    ctx.fillStyle = '#d84a6b';
    for (const [dx, dy, r] of [[-0.22, 0.12, 0.26], [0.22, 0.12, 0.26], [0, -0.22, 0.28]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#3f7d44';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.45);
    ctx.lineTo(s * 0.3, -s * 0.55);
    ctx.stroke();
  } else if (item === 'fiber') {
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 2.5;
    for (const dx of [-0.3, 0, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(dx * s, s * 0.45);
      ctx.quadraticCurveTo(dx * s + 6, 0, dx * s - 4, -s * 0.45);
      ctx.stroke();
    }
  } else if (item === 'pelt') {
    ctx.fillStyle = '#6b5a8a';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.5, s * 0.32, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d7fb5';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.05, s * 0.34, s * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'torch') {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(-s * 0.08, -s * 0.05, s * 0.16, s * 0.5);
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.1, s * 0.12, s * 0.08);
    ctx.quadraticCurveTo(0, -s * 0.1, -s * 0.12, s * 0.08);
    ctx.quadraticCurveTo(-s * 0.3, -s * 0.1, 0, -s * 0.55);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(0, -s * 0.08, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'bandage') {
    ctx.fillStyle = '#e8e4d8';
    ctx.fillRect(-s * 0.45, -s * 0.2, s * 0.9, s * 0.4);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-s * 0.06, -s * 0.14, s * 0.12, s * 0.28);
    ctx.fillRect(-s * 0.14, -s * 0.06, s * 0.28, s * 0.12);
  } else if (item === 'cloak') {
    ctx.fillStyle = '#7a6a9a';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(s * 0.42, s * 0.4);
    ctx.lineTo(-s * 0.42, s * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a4a7a';
    ctx.beginPath();
    ctx.arc(0, -s * 0.42, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'cooked') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, s * 0.3);
    ctx.lineTo(s * 0.45, -s * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#e07840';
    for (const [dx, dy] of [[-0.2, 0.12], [0.05, -0.08], [0.28, -0.22]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');
  let W = 0;
  let H = 0;

  function resize(w, h) {
    W = w;
    H = h;
    canvas.width = w;
    canvas.height = h;
    lightCanvas.width = w;
    lightCanvas.height = h;
  }

  function drawWorld(game, cam, t) {
    const { world, player, wolves, structures } = game;
    const light = daylight(game.dayFraction);
    // Ground: patchwork grass.
    const tile = 130;
    const x0 = Math.max(0, Math.floor(cam.x / tile));
    const y0 = Math.max(0, Math.floor(cam.y / tile));
    const x1 = Math.min(Math.ceil((cam.x + W) / tile), Math.ceil(CONFIG.worldWidth / tile));
    const y1 = Math.min(Math.ceil((cam.y + H) / tile), Math.ceil(CONFIG.worldHeight / tile));
    for (let ty = y0; ty < y1; ty++) {
      for (let tx = x0; tx < x1; tx++) {
        const n = (tx * 73 + ty * 149) % 3;
        ctx.fillStyle = n === 0 ? GRASS_A : n === 1 ? GRASS_B : GRASS_C;
        ctx.fillRect(tx * tile - cam.x, ty * tile - cam.y, tile + 1, tile + 1);
      }
    }
    // World border: dark treeline wall.
    ctx.strokeStyle = '#24401f';
    ctx.lineWidth = 26;
    ctx.strokeRect(13 - cam.x, 13 - cam.y, CONFIG.worldWidth - 26, CONFIG.worldHeight - 26);

    // Pond.
    ctx.save();
    ctx.translate(world.pond.x - cam.x, world.pond.y - cam.y);
    ctx.fillStyle = '#3f7fa8';
    ctx.beginPath();
    ctx.ellipse(0, 0, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(-40, -25, 120, 26, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ruined stone circle.
    ctx.save();
    ctx.translate(world.circle.x - cam.x, world.circle.y - cam.y);
    ctx.strokeStyle = '#8d939c';
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.arc(0, 0, world.circle.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const px = Math.cos(a) * world.circle.r;
      const py = Math.sin(a) * world.circle.r;
      ctx.fillStyle = '#7d838d';
      ctx.fillRect(px - 8, py - 22, 16, 44);
      ctx.fillStyle = '#9aa0a8';
      ctx.fillRect(px - 8, py - 22, 16, 10);
    }
    ctx.fillStyle = '#e8e4d8';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE OLD CIRCLE', 0, world.circle.r + 30);
    ctx.restore();

    // Grass tufts and flowers.
    for (const g of world.grass) {
      const sx = g.x - cam.x;
      const sy = g.y - cam.y;
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
      const sway = Math.sin(t / 900 + g.sway) * 2;
      ctx.strokeStyle = g.tone > 0.5 ? '#6fa055' : '#5d8a48';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + sway, sy - g.h);
      ctx.moveTo(sx + 4, sy);
      ctx.lineTo(sx + 4 + sway, sy - g.h * 0.8);
      ctx.stroke();
    }
    for (const f of world.flowers) {
      const sx = f.x - cam.x;
      const sy = f.y - cam.y;
      if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawStructures(game, cam, t);
    drawNodes(game, cam, t);
    drawWolves(game, cam, t);
    drawPlayer(game, cam, t);
    drawLighting(game, cam, light, t);
    drawRain(game, cam, t);
  }

  function drawNodes(game, cam, t) {
    const { world } = game;
    for (const tree of world.trees) {
      if (tree.hp <= 0) continue;
      const sx = tree.x - cam.x;
      const sy = tree.y - cam.y;
      if (sx < -60 || sx > W + 60 || sy < -90 || sy > H + 60) continue;
      const sway = Math.sin(t / 1100 + tree.sway) * 2;
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(sx - 5, sy - 6, 10, 26);
      ctx.fillStyle = tree.color;
      ctx.beginPath();
      ctx.moveTo(sx + sway, sy - 78);
      ctx.lineTo(sx - 30, sy - 8);
      ctx.lineTo(sx + 30, sy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = tree.color === '#2e6b34' ? '#357a3b' : '#2e6b34';
      ctx.beginPath();
      ctx.moveTo(sx + sway, sy - 96);
      ctx.lineTo(sx - 20, sy - 40);
      ctx.lineTo(sx + 20, sy - 40);
      ctx.closePath();
      ctx.fill();
      if (tree.hp < tree.maxHp) drawNodeHp(sx, sy - 102, tree.hp / tree.maxHp);
    }
    for (const rock of world.rocks) {
      if (rock.hp <= 0) continue;
      const sx = rock.x - cam.x;
      const sy = rock.y - cam.y;
      if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) continue;
      ctx.fillStyle = rock.color;
      ctx.beginPath();
      ctx.moveTo(sx - rock.r, sy + rock.r * 0.6);
      ctx.lineTo(sx - rock.r * 0.6, sy - rock.r * 0.8);
      ctx.lineTo(sx + rock.r * 0.5, sy - rock.r);
      ctx.lineTo(sx + rock.r, sy + rock.r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(sx - rock.r * 0.6, sy - rock.r * 0.8);
      ctx.lineTo(sx + rock.r * 0.5, sy - rock.r);
      ctx.lineTo(sx + rock.r * 0.2, sy - rock.r * 0.4);
      ctx.closePath();
      ctx.fill();
      if (rock.hp < rock.maxHp) drawNodeHp(sx, sy - rock.r - 14, rock.hp / rock.maxHp);
    }
    for (const bush of world.bushes) {
      if (bush.hp <= 0) continue;
      const sx = bush.x - cam.x;
      const sy = bush.y - cam.y;
      if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) continue;
      ctx.fillStyle = bush.color;
      ctx.beginPath();
      ctx.arc(sx - 12, sy, 15, 0, Math.PI * 2);
      ctx.arc(sx + 12, sy, 15, 0, Math.PI * 2);
      ctx.arc(sx, sy - 10, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d84a6b';
      for (const [dx, dy] of [[-10, -8], [8, -12], [12, 2], [-2, 4]]) {
        ctx.beginPath();
        ctx.arc(sx + dx, sy + dy, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (bush.hp < bush.maxHp) drawNodeHp(sx, sy - 34, bush.hp / bush.maxHp);
    }
  }

  function drawNodeHp(sx, sy, frac) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(sx - 16, sy, 32, 5);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(sx - 15, sy + 1, 30 * frac, 3);
  }

  function drawStructures(game, cam, t) {
    for (const s of game.structures) {
      const sx = s.x - cam.x;
      const sy = s.y - cam.y;
      if (sx < -120 || sx > W + 120 || sy < -120 || sy > H + 120) continue;
      if (s.kind === 'campfire') {
        ctx.fillStyle = '#6b6f75';
        ctx.beginPath();
        ctx.arc(sx - 18, sy + 10, 7, 0, Math.PI * 2);
        ctx.arc(sx + 18, sy + 10, 7, 0, Math.PI * 2);
        ctx.arc(sx, sy + 16, 7, 0, Math.PI * 2);
        ctx.arc(sx - 8, sy - 8, 6, 0, Math.PI * 2);
        ctx.arc(sx + 10, sy - 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5a3a1e';
        ctx.fillRect(sx - 16, sy + 2, 32, 6);
        ctx.fillRect(sx - 16, sy + 8, 32, 5);
        const flick = 1 + Math.sin(t / 130) * 0.12 + Math.sin(t / 47) * 0.08;
        ctx.fillStyle = '#ff7a1a';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 34 * flick);
        ctx.quadraticCurveTo(sx + 14, sy - 6, sx + 6, sy + 4);
        ctx.quadraticCurveTo(sx, sy - 6, sx - 6, sy + 4);
        ctx.quadraticCurveTo(sx - 14, sy - 6, sx, sy - 34 * flick);
        ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath();
        ctx.arc(sx, sy - 4, 6 * flick, 0, Math.PI * 2);
        ctx.fill();
        // Smoke.
        ctx.fillStyle = 'rgba(220,220,220,0.35)';
        const syOff = (t / 40) % 60;
        ctx.beginPath();
        ctx.arc(sx + Math.sin(t / 500) * 8, sy - 44 - syOff, 5 + syOff * 0.12, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'fence') {
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(sx - 26, sy - 16, 52, 7);
        ctx.fillRect(sx - 26, sy - 2, 52, 7);
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(sx - 24, sy - 22, 7, 34);
        ctx.fillRect(sx + 17, sy - 22, 7, 34);
      } else if (s.kind === 'shelter') {
        ctx.fillStyle = '#7a4a22';
        ctx.beginPath();
        ctx.moveTo(sx - 42, sy + 16);
        ctx.lineTo(sx, sy - 34);
        ctx.lineTo(sx + 42, sy + 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5d8a48';
        ctx.beginPath();
        ctx.moveTo(sx - 42, sy + 16);
        ctx.lineTo(sx, sy - 34);
        ctx.lineTo(sx + 20, sy - 12);
        ctx.lineTo(sx - 20, sy + 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#3a2410';
        ctx.beginPath();
        ctx.moveTo(sx - 20, sy + 16);
        ctx.lineTo(sx, sy - 12);
        ctx.lineTo(sx + 20, sy + 16);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawPlayer(game, cam, t) {
    const p = game.player;
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    const bob = p.moving ? Math.sin(t / 90) * 2.5 : Math.sin(t / 700) * 1;
    ctx.save();
    ctx.translate(sx, sy + bob);
    if (p.hurtFlash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t / 40);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 16 - bob, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak body.
    ctx.fillStyle = p.hasCloak ? '#5a4a7a' : '#3e6b34';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(13, 12);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    // Hood + face.
    ctx.fillStyle = p.hasCloak ? '#5a4a7a' : '#3e6b34';
    ctx.beginPath();
    ctx.arc(0, -20, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c89a';
    ctx.beginPath();
    ctx.arc(p.facing * 3, -19, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(p.facing * 5, -20, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // Axe, swinging.
    const swing = p.axeSwing > 0 ? Math.sin((1 - p.axeSwing / 0.35) * Math.PI) * 1.4 : 0;
    const armAngle = -0.6 + swing * p.facing;
    ctx.save();
    ctx.rotate(armAngle * p.facing);
    ctx.translate(p.facing * 14, -6);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(p.facing * 14, -8);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.moveTo(p.facing * 14, -16);
    ctx.lineTo(p.facing * 24, -10);
    ctx.lineTo(p.facing * 14, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Torch glow in hand.
    if (p.torchLit) {
      ctx.fillStyle = '#ff9a2a';
      ctx.beginPath();
      ctx.arc(-p.facing * 14, -14, 5 + Math.sin(t / 120) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.healGlow > 0) {
      ctx.strokeStyle = `rgba(120,255,140,${Math.min(1, p.healGlow)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -8, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWolves(game, cam, t) {
    for (const w of game.wolves) {
      const sx = w.x - cam.x;
      const sy = w.y - cam.y;
      if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) continue;
      const dir = game.player.x >= w.x ? 1 : -1;
      const lope = w.state === 'chase' ? Math.sin(t / 110 + w.seed) * 3 : Math.sin(t / 500 + w.seed) * 1;
      ctx.save();
      ctx.translate(sx, sy + lope);
      if (w.flash > 0) ctx.globalAlpha = 0.6;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 20, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tail.
      ctx.strokeStyle = '#2c2c38';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-dir * 20, -2);
      ctx.quadraticCurveTo(-dir * 32, -10 + lope, -dir * 30, 2);
      ctx.stroke();
      // Body.
      ctx.fillStyle = '#34343f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Head + ears.
      ctx.fillStyle = '#2c2c38';
      ctx.beginPath();
      ctx.arc(dir * 22, -6, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(dir * 16, -14);
      ctx.lineTo(dir * 20, -24);
      ctx.lineTo(dir * 25, -14);
      ctx.closePath();
      ctx.fill();
      // Snout.
      ctx.fillStyle = '#23232c';
      ctx.beginPath();
      ctx.ellipse(dir * 31, -4, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glowing eyes — the thing you see first in the dark.
      ctx.fillStyle = w.state === 'chase' ? '#ff5a3c' : '#ffd23e';
      ctx.beginPath();
      ctx.arc(dir * 24, -9, 2.2, 0, Math.PI * 2);
      ctx.arc(dir * 18, -9, 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (w.growl > 0) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GRRR', 0, -32);
      }
      if (w.hp < w.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-18, -34, 36, 4);
        ctx.fillStyle = '#e0483c';
        ctx.fillRect(-17, -33, 34 * (w.hp / w.maxHp), 2);
      }
      ctx.restore();
    }
  }

  function drawLighting(game, cam, light, t) {
    const night = isNight(game.dayFraction);
    const dark = night ? 0.62 : (1 - light) * 0.45;
    if (dark <= 0.02 && !game.player.torchLit) return;
    lightCtx.clearRect(0, 0, W, H);
    lightCtx.fillStyle = `rgba(6,10,34,${Math.min(0.72, dark)})`;
    lightCtx.fillRect(0, 0, W, H);
    lightCtx.globalCompositeOperation = 'destination-out';
    const punch = (wx, wy, r, strength) => {
      const sx = wx - cam.x;
      const sy = wy - cam.y;
      const g = lightCtx.createRadialGradient(sx, sy, 8, sx, sy, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(sx, sy, r, 0, Math.PI * 2);
      lightCtx.fill();
    };
    // A little sight around the player, always.
    punch(game.player.x, game.player.y, 130, 0.55);
    if (game.player.torchLit) punch(game.player.x, game.player.y, 230, 0.95);
    for (const s of game.structures) {
      if (s.kind === 'campfire' && s.lit) {
        punch(s.x, s.y, 250 + Math.sin(t / 150) * 12, 0.95);
      }
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
  }

  function drawRain(game, cam, t) {
    if (game.world.rain <= 0.03) return;
    ctx.strokeStyle = `rgba(180,200,230,${0.35 * game.world.rain})`;
    ctx.lineWidth = 1.5;
    const n = Math.floor(70 * game.world.rain);
    for (let i = 0; i < n; i++) {
      const rx = ((i * 173 + t * 0.55) % (W + 40)) - 20;
      const ry = ((i * 311 + t * 1.1) % (H + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }

  function bar(x, y, w, h, frac, fill, label, value) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, Math.max(0, w * Math.min(1, frac)), h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h - 4);
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 6, y + h - 4);
  }

  function drawHud(game, t) {
    const p = game.player;
    const info = timeLabel(game.day, game.dayFraction);
    // Top-left vitals panel.
    ctx.fillStyle = 'rgba(10,16,10,0.62)';
    roundRect(ctx, 14, 14, 268, 92, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    bar(26, 26, 244, 20, p.health / CONFIG.playerMaxHealth, p.health < 30 ? '#e0483c' : '#c0392b', '♥ HEALTH', `${Math.ceil(p.health)}`);
    bar(26, 54, 244, 20, p.hunger / CONFIG.playerMaxHunger, p.hunger < 30 ? '#e07840' : '#d88a2a', '🍖 HUNGER', `${Math.ceil(p.hunger)}`);
    ctx.fillStyle = '#fff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Score ${game.score}  ·  Wolves driven off ${game.wolvesSlain}`, 26, 96);

    // Top-center day dial.
    const cx = W / 2;
    ctx.fillStyle = 'rgba(10,16,10,0.62)';
    roundRect(ctx, cx - 150, 14, 300, 62, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.stroke();
    // Sun/moon arc.
    ctx.save();
    ctx.translate(cx - 118, 45);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20, Math.PI, 0);
    ctx.stroke();
    const ang = Math.PI - game.dayFraction * Math.PI;
    const ox = Math.cos(ang) * 20;
    const oy = -Math.sin(ang) * 20;
    ctx.fillStyle = isNight(game.dayFraction) ? '#e8e4f5' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(ox, oy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.label, cx + 18, 40);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = isNight(game.dayFraction) ? '#ffb3a0' : '#cfe8b8';
    ctx.fillText(`${info.phase} — ${isNight(game.dayFraction) ? 'wolves hunt' : 'gather & build'}`, cx + 18, 60);

    // Top-right objective.
    ctx.fillStyle = 'rgba(10,16,10,0.62)';
    roundRect(ctx, W - 264, 14, 250, 62, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`GOAL: SURVIVE ${CONFIG.daysToWin} DAYS`, W - 139, 38);
    ctx.fillStyle = '#fff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`Day ${game.day} of ${CONFIG.daysToWin}  ·  ${game.structures.length} built`, W - 139, 60);

    drawInventory(game);
    drawBuildMenu(game);
    drawToast(game);
    drawPrompt(game);
    drawWolfWarnings(game, t);
  }

  function drawInventory(game) {
    const p = game.player;
    const order = ['wood', 'stone', 'berry', 'fiber', 'pelt', 'torch', 'bandage', 'cloak', 'cooked'];
    const slot = 62;
    const gap = 6;
    const total = order.length * slot + (order.length - 1) * gap;
    const x0 = (W - total) / 2;
    const y0 = H - 88;
    ctx.fillStyle = 'rgba(10,16,10,0.62)';
    roundRect(ctx, x0 - 10, y0 - 10, total + 20, slot + 20, 10);
    ctx.fill();
    order.forEach((item, i) => {
      const x = x0 + i * (slot + gap);
      const count = p.inventory[item] ?? 0;
      ctx.fillStyle = count > 0 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)';
      roundRect(ctx, x, y0, slot, slot, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
      drawIcon(ctx, item, x + slot / 2, y0 + slot / 2 - 6, 32);
      ctx.fillStyle = count > 0 ? '#fff' : 'rgba(255,255,255,0.45)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(count), x + slot - 6, y0 + 16);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '8.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[item].name.toUpperCase(), x + slot / 2, y0 + slot - 5);
    });
  }

  function drawBuildMenu(game) {
    if (!game.buildOpen) return;
    const keys = [['1', 'campfire'], ['2', 'fence'], ['3', 'shelter'], ['4', 'torch'], ['5', 'bandage'], ['6', 'cloak'], ['7', 'cooked']];
    const w = 640;
    const h = 64;
    const x0 = (W - w) / 2;
    const y0 = H - 88 - h - 14;
    ctx.fillStyle = 'rgba(10,16,10,0.78)';
    roundRect(ctx, x0, y0, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BUILD & CRAFT  (B to close — click a recipe, then click the ground to place)', x0 + 12, y0 + 17);
    keys.forEach(([key, kind], i) => {
      const r = RECIPES[kind];
      const bx = x0 + 12 + i * 90;
      const afford = Object.entries(r.cost).every(([item, n]) => (game.player.inventory[item] ?? 0) >= n);
      ctx.fillStyle = afford ? 'rgba(120,255,140,0.16)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, bx, y0 + 26, 82, 30, 6);
      ctx.fill();
      ctx.fillStyle = afford ? '#c9f5c9' : 'rgba(255,255,255,0.5)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      const cost = Object.entries(r.cost).map(([item, n]) => `${n} ${ITEMS[item].name}`).join(' ');
      ctx.fillText(`[${key}] ${r.name}`, bx + 5, y0 + 38);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(cost || '—', bx + 5, y0 + 51);
    });
  }

  function drawToast(game) {
    if (!game.toast || game.toastT <= 0) return;
    const alpha = Math.min(1, game.toastT);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(game.toast).width + 28;
    ctx.fillStyle = 'rgba(10,16,10,0.75)';
    roundRect(ctx, (W - w) / 2, 88, w, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(game.toast, W / 2, 109);
    ctx.restore();
  }

  function drawPrompt(game) {
    if (!game.prompt) return;
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(game.prompt).width + 24;
    const y = game.buildOpen ? H - 204 : H - 138;
    ctx.fillStyle = 'rgba(10,16,10,0.75)';
    roundRect(ctx, (W - w) / 2, y, w, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(game.prompt, W / 2, y + 19);
  }

  function drawWolfWarnings(game, t) {
    const p = game.player;
    for (const w of game.wolves) {
      const dx = w.x - p.x;
      const dy = w.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 460) continue;
      const sx = W / 2 + (dx / d) * (W / 2 - 40);
      const sy = H / 2 + (dy / d) * (H / 2 - 40);
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(Math.max(30, Math.min(W - 30, sx)), Math.max(90, Math.min(H - 90, sy)));
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(224,72,60,${0.55 + 0.4 * Math.sin(t / 200)})`;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-10, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawOverlay(game) {
    if (game.state === 'title') {
      ctx.fillStyle = 'rgba(8,14,8,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EMBERFALL VALE', W / 2, H / 2 - 110);
      ctx.fillStyle = '#fff';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('A survival game — gather by day, build by dusk, outlast the Gloomwolves by night.', W / 2, H / 2 - 66);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = '#cfe8b8';
      ctx.fillText('Survive 5 days. Hunger bites, wolves hunt, and the fire is your only friend after dark.', W / 2, H / 2 - 34);
      ctx.fillStyle = '#fff';
      ctx.font = '15px system-ui, sans-serif';
      const lines = [
        'WASD / Arrows — move   ·   Shift — run   ·   E or Click — gather / chop / attack',
        'B — build & craft menu   ·   Q — eat / use bandage   ·   T — raise torch',
        'Chop pines, break stone, pick berries. Build a campfire before nightfall.',
      ];
      lines.forEach((line, i) => ctx.fillText(line, W / 2, H / 2 + 8 + i * 26));
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('Click or press Enter to begin', W / 2, H / 2 + 116);
    } else if (game.state === 'over') {
      ctx.fillStyle = 'rgba(20,4,4,0.72)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ff6a55';
      ctx.font = 'bold 52px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE VALE CLAIMS ANOTHER', W / 2, H / 2 - 60);
      ctx.fillStyle = '#fff';
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText(`You survived ${game.day - 1} day${game.day - 1 === 1 ? '' : 's'} · Score ${game.score} · ${game.wolvesSlain} wolves driven off`, W / 2, H / 2 - 16);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('Press R to try again', W / 2, H / 2 + 30);
    } else if (game.state === 'won') {
      ctx.fillStyle = 'rgba(8,20,10,0.66)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 52px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DAWN OF DAY 6', W / 2, H / 2 - 60);
      ctx.fillStyle = '#fff';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('You survived the Vale. The Gloomwolves howl — from very far away now.', W / 2, H / 2 - 16);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`Score ${game.score} · ${game.wolvesSlain} wolves driven off · ${game.structures.length} structures built`, W / 2, H / 2 + 20);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('Press R to play again', W / 2, H / 2 + 62);
    }
  }

  function render(game, t) {
    ctx.clearRect(0, 0, W, H);
    if (game.state === 'title') {
      // A quiet vale behind the title.
      const cam = { x: 1300 - W / 2, y: 950 - H / 2 };
      const ghost = { ...game, dayFraction: 0.3, wolves: [] };
      drawWorld(ghost, cam, t);
      drawOverlay(game);
      return;
    }
    const cam = {
      x: Math.max(0, Math.min(CONFIG.worldWidth - W, game.player.x - W / 2)),
      y: Math.max(0, Math.min(CONFIG.worldHeight - H, game.player.y - H / 2)),
    };
    drawWorld(game, cam, t);
    drawHud(game, t);
    if (game.state === 'over' || game.state === 'won') drawOverlay(game);
  }

  return { resize, render, drawIcon };
}
