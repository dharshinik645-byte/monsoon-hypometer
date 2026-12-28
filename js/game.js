// Main Game Controller for G0632: Monsoon Hypsometer

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

const input = new InputHandler();
const rain = new RainSystem(W, H, 150);
const ringPuzzle = new MechanicalRingPuzzle();

let currentStageIndex = 0;
let stage = null;
let gameState = 'playing'; // 'playing' | 'stage_clear' | 'victory'
let statusToast = '';
let toastTimer = 0;

const player = {
  x: 90,
  y: 150,
  w: 24,
  h: 38,
  vx: 0,
  vy: 0,
  onGround: false,
  onShaft: false,
  facing: 1,
  state: 'idle', // 'idle' | 'run' | 'jump' | 'fall' | 'climb'
  animTime: 0,
  dashTimer: 0,
  dashCooldown: 0,
};

function showToast(msg, duration = 3.2) {
  statusToast = msg;
  toastTimer = duration;
}

function loadStage(index) {
  currentStageIndex = index;
  // Deep clone stage data so resets are clean
  stage = JSON.parse(JSON.stringify(STAGES[index]));
  for (const t of stage.tubes) {
    t.temp = 22.0;
    t.heating = false;
    t.boiled = false;
    t.steam = [];
  }
  player.x = stage.spawn.x;
  player.y = stage.spawn.y;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.onShaft = false;
  gameState = 'playing';
  ringPuzzle.close();
  showToast(`${stage.name} — ${stage.subtitle}`, 4.5);
}

function getAllColliders() {
  const list = [...stage.platforms];
  if (!stage.sluice.open) {
    list.push({
      x: stage.sluice.x,
      y: stage.sluice.y,
      w: stage.sluice.w,
      h: stage.sluice.h,
      type: 'sluice',
    });
  }
  if (stage.sluice.open) {
    const fp = stage.sluice.floatPlatform;
    list.push({
      x: fp.x,
      y: fp.y,
      w: fp.w,
      h: fp.h,
      type: 'float',
    });
  }
  return list;
}

function updatePlayer(dt) {
  const maxSpeed = 220;
  const accel = 1600;
  const friction = 1800;
  const climbSpeed = 165;
  const gravity = 980;
  const jumpForce = -420;

  // Check if overlapping any vertical shaft
  let touchingShaft = null;
  for (const s of stage.shafts) {
    if (rectsOverlap(player, s)) {
      touchingShaft = s;
      break;
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const moveLeft = input.isDown('KeyA') || input.isDown('ArrowLeft');
  const moveRight = input.isDown('KeyD') || input.isDown('ArrowRight');
  const moveUp = input.isDown('KeyW') || input.isDown('ArrowUp');
  const moveDown = input.isDown('KeyS') || input.isDown('ArrowDown');

  if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);

  if (
    (input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight')) &&
    player.dashCooldown <= 0 &&
    !player.onShaft
  ) {
    player.dashTimer = 0.16;
    player.dashCooldown = 0.85;
    player.vx = player.facing * 520;
  }

  if (player.dashTimer <= 0) {
    if (moveLeft) {
      player.vx = Math.max(-maxSpeed, player.vx - accel * dt);
      player.facing = -1;
    } else if (moveRight) {
      player.vx = Math.min(maxSpeed, player.vx + accel * dt);
      player.facing = 1;
    } else {
      if (player.vx > 0) player.vx = Math.max(0, player.vx - friction * dt);
      else if (player.vx < 0) player.vx = Math.min(0, player.vx + friction * dt);
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (touchingShaft && (moveUp || moveDown)) {
    player.onShaft = true;
  } else if (!touchingShaft) {
    player.onShaft = false;
  }

  if (player.onShaft) {
    player.vy = 0;
    if (moveUp) player.vy = -climbSpeed;
    if (moveDown) player.vy = climbSpeed;
  } else {
    player.vy += gravity * dt;
    if ((input.wasPressed('Space') || input.wasPressed('KeyW') || input.wasPressed('ArrowUp')) && player.onGround) {
      player.vy = jumpForce;
      player.onGround = false;
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const colliders = getAllColliders();

  // Horizontal move & collide
  player.x += player.vx * dt;
  if (player.x < 10) player.x = 10;
  if (player.x + player.w > W - 10) player.x = W - 10 - player.w;

  for (const c of colliders) {
    if (rectsOverlap(player, c)) {
      if (player.vx > 0) player.x = c.x - player.w;
      else if (player.vx < 0) player.x = c.x + c.w;
      player.vx = 0;
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Vertical move & collide
  player.y += player.vy * dt;
  player.onGround = false;

  for (const c of colliders) {
    if (rectsOverlap(player, c)) {
      if (player.vy > 0) {
        player.y = c.y - player.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = c.y + c.h;
        player.vy = 0;
      }
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Update animation state
  if (player.onShaft) {
    player.state = 'climb';
    if (Math.abs(player.vy) > 5) player.animTime += dt * 8;
  } else if (!player.onGround) {
    player.state = player.vy < 0 ? 'jump' : 'fall';
    player.animTime += dt * 4;
  } else if (Math.abs(player.vx) > 15) {
    player.state = 'run';
    player.animTime += dt * 10;
  } else {
    player.state = 'idle';
    player.animTime += dt * 2.5;
  }

  // Fell into bottomless pit
  if (player.y > H + 40) {
    gameState = 'game_over';
    statusToast = 'Fell into the monsoon ravine!';
  }
}

function handleInteractions() {
  if (!input.wasPressed('KeyE')) return;

  // 1. Check Barometric Hypsometer Tubes (Boil-driven)
  for (const t of stage.tubes) {
    const box = { x: t.x - 18, y: t.y - 10, w: 56, h: 74 };
    if (rectsOverlap(player, box)) {
      if (!t.boiled && !t.heating) {
        t.heating = true;
        showToast(`Ignited burner on ${t.name} — heating to boiling point...`, 2.8);
      } else if (t.heating) {
        showToast(`Boiling ${t.name}: ${t.temp.toFixed(1)}°C...`, 1.8);
      } else {
        showToast(`${t.name}: ${t.elevation} m (${t.pressure} hPa, ${t.boilingPoint}°C)`, 2.5);
      }
      return;
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 2. Check Mechanical Ring Puzzle Pedestal
  const ped = stage.puzzlePedestal;
  const pedBox = { x: ped.x - 16, y: ped.y - 12, w: ped.w + 32, h: ped.h + 24 };
  if (rectsOverlap(player, pedBox)) {
    if (ped.solved) {
      showToast('Sluice ring lock already disengaged.', 2.2);
      return;
    }
    const measuredCount = stage.tubes.filter((t) => t.measured).length;
    const hint =
      measuredCount >= 2
        ? `Set rings to measured Δh = ${stage.targetDelta} m`
        : `Measure both Barometric Tubes first (${measuredCount}/2)`;

    ringPuzzle.open(ped.rings, ped.targetCode, hint, () => {
      ped.solved = true;
      stage.sluice.open = true;
      showToast('Sluice gate opened! Terrace channel is flooding.', 4.0);
    });
    return;
  }
}

function updateTubes(dt) {
  for (const t of stage.tubes) {
    if (t.heating && !t.boiled) {
      t.temp = Math.min(t.boilingPoint, t.temp + 30 * dt);
      if (t.temp >= t.boilingPoint) {
        t.boiled = true;
        t.measured = true;
        t.heating = false;
        showToast(
          `Boil reached! ${t.name}: ${t.boilingPoint}°C → ${t.pressure} hPa (${t.elevation} m)`,
          4.2
        );
      }
    }

    // Spawn steam when hot or boiled
    if ((t.temp > 60 || t.boiled) && Math.random() < (t.boiled ? 0.25 : 0.45)) {
      t.steam.push({
        x: t.x + 10 + (Math.random() - 0.5) * 6,
        y: t.y - 2,
        vy: -28 - Math.random() * 18,
        vx: (Math.random() - 0.5) * 12,
        alpha: 0.7,
        r: 3 + Math.random() * 3,
      });
    }

    for (let i = t.steam.length - 1; i >= 0; i--) {
      const s = t.steam[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.r += 4 * dt;
      s.alpha -= 0.45 * dt;
      if (s.alpha <= 0) t.steam.splice(i, 1);
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function updateRunoffHazards(dt) {
  if (!stage.runoffHazards) return;
  for (const h of stage.runoffHazards) {
    h.timer = (h.timer + dt) % h.cycle;
    if (h.timer >= h.surgeAt && rectsOverlap(player, h)) {
      gameState = 'game_over';
      statusToast = 'Swept away by critical monsoon runoff overflow!';
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function updateSluiceWater(dt) {
  if (!stage.sluice.open) return;
  const pool = stage.sluice.waterPool;
  const fp = stage.sluice.floatPlatform;

  if (pool.currentY > pool.targetY) {
    pool.currentY = Math.max(pool.targetY, pool.currentY - 55 * dt);
  }
  if (fp.y > fp.targetY) {
    fp.y = Math.max(fp.targetY, fp.y - 55 * dt);
  }
}

function checkExit() {
  if (rectsOverlap(player, stage.exit)) {
    if (currentStageIndex + 1 < STAGES.length) {
      gameState = 'stage_clear';
    } else {
      gameState = 'victory';
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function update(dt) {
  rain.update(dt);
  if (toastTimer > 0) {
    toastTimer = Math.max(0, toastTimer - dt);
  }

  if (input.wasPressed('KeyR')) {
    loadStage(currentStageIndex);
    return;
  }

  if (gameState === 'stage_clear') {
    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      loadStage(currentStageIndex + 1);
    }
    return;
  }

  if (gameState === 'victory') {
    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      loadStage(0);
    }
    return;
  }

  if (gameState === 'game_over') {
    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      loadStage(currentStageIndex);
    }
    return;
  }

  if (ringPuzzle.active) {
    ringPuzzle.handleInput(input);
    return;
  }

  updatePlayer(dt);
  handleInteractions();
  updateTubes(dt);
  updateRunoffHazards(dt);
  updateSluiceWater(dt);
  checkExit();
}

function drawBackground() {
  const t = performance.now() * 0.001;

  // Rainy monsoon sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#182c36');
  grad.addColorStop(0.45, '#25424f');
  grad.addColorStop(1, '#122229');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Far misty mountain ridge
  ctx.fillStyle = '#1d3640';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.quadraticCurveTo(180, 175, 360, 235);
  ctx.quadraticCurveTo(560, 145, 780, 220);
  ctx.quadraticCurveTo(960, 160, 1120, 240);
  ctx.lineTo(1120, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Midground lush hillside
  ctx.fillStyle = '#1f3b2c';
  ctx.beginPath();
  ctx.moveTo(0, 350);
  ctx.quadraticCurveTo(240, 250, 500, 310);
  ctx.quadraticCurveTo(790, 235, 1120, 325);
  ctx.lineTo(1120, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Layered background rice terraces
  const terraceBands = [
    { y: 345, h: 36, color: '#2b4f34', water: 'rgba(72, 130, 158, 0.35)' },
    { y: 381, h: 42, color: '#335d3b', water: 'rgba(78, 142, 170, 0.38)' },
    { y: 423, h: 48, color: '#3c6b42', water: 'rgba(84, 152, 180, 0.40)' },
    { y: 471, h: 55, color: '#2f5637', water: 'rgba(66, 124, 150, 0.42)' },
  ];

  for (let b = 0; b < terraceBands.length; b++) {
    const band = terraceBands[b];
    // Earthy bund
    ctx.fillStyle = '#4e3b28';
    ctx.fillRect(0, band.y, W, 6);

    // Paddy soil & water
    ctx.fillStyle = band.color;
    ctx.fillRect(0, band.y + 6, W, band.h - 6);
    ctx.fillStyle = band.water;
    ctx.fillRect(0, band.y + 6, W, band.h - 14);

    // Swaying rice stalks
    ctx.strokeStyle = '#5c8f58';
    ctx.lineWidth = 1.4;
    for (let rx = 18; rx < W; rx += 22) {
      const sway = Math.sin(t * 1.8 + rx * 0.04 + b) * 2.5;
      ctx.beginPath();
      ctx.moveTo(rx, band.y + band.h - 8);
      ctx.lineTo(rx + sway, band.y + 10);
      ctx.stroke();
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Drifting monsoon mist
  ctx.fillStyle = 'rgba(185, 215, 226, 0.07)';
  for (let i = 0; i < 3; i++) {
    const mx = ((t * (12 + i * 5) + i * 380) % (W + 400)) - 200;
    const my = 185 + i * 65;
    ctx.beginPath();
    ctx.ellipse(mx, my, 210, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGear(x, y, radius, teeth, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#241c12';
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? radius + 4 : radius - 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hub
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#1b2629';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStage() {
  // Draw vertical shafts
  for (const s of stage.shafts) {
    ctx.fillStyle = '#1b1612';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = '#6c543c';
    ctx.lineWidth = 3;
    ctx.strokeRect(s.x, s.y, s.w, s.h);

    // Ladder rungs
    ctx.strokeStyle = '#a3825c';
    ctx.lineWidth = 2;
    for (let ry = s.y + 14; ry < s.y + s.h; ry += 18) {
      ctx.beginPath();
      ctx.moveTo(s.x + 6, ry);
      ctx.lineTo(s.x + s.w - 6, ry);
      ctx.stroke();
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Draw water pool & animated monsoon runoff
  const pool = stage.sluice.waterPool;
  const wt = performance.now() * 0.004;

  // Waterfall pouring through opened sluice gate
  if (stage.sluice.open) {
    const wfX = stage.sluice.x + 2;
    const wfTop = stage.sluice.y + 10;
    const wfBottom = Math.min(pool.y, pool.currentY + 12);
    if (wfBottom > wfTop) {
      ctx.fillStyle = 'rgba(110, 208, 232, 0.55)';
      ctx.fillRect(wfX, wfTop, 18, wfBottom - wfTop);
      ctx.strokeStyle = 'rgba(210, 246, 255, 0.75)';
      ctx.lineWidth = 2;
      for (let wy = wfTop + ((wt * 40) % 16); wy < wfBottom; wy += 16) {
        ctx.beginPath();
        ctx.moveTo(wfX + 4, wy);
        ctx.lineTo(wfX + 4, Math.min(wfBottom, wy + 8));
        ctx.moveTo(wfX + 12, wy + 4);
        ctx.lineTo(wfX + 12, Math.min(wfBottom, wy + 12));
        ctx.stroke();
      }
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (pool.currentY < pool.y) {
    ctx.fillStyle = 'rgba(56, 152, 178, 0.55)';
    ctx.fillRect(pool.x, pool.currentY, pool.w, pool.y - pool.currentY + 20);
    ctx.strokeStyle = 'rgba(160, 232, 248, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let rx = pool.x; rx <= pool.x + pool.w; rx += 12) {
      const ry = pool.currentY + Math.sin(wt + rx * 0.08) * 2;
      if (rx === pool.x) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();
  }

  // Draw platforms with detailed stone & terrace textures
  for (const p of stage.platforms) {
    if (p.type === 'terrace') {
      // Earthy brown bund + lush green top
      ctx.fillStyle = '#5a432c';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#3f6e44';
      ctx.fillRect(p.x, p.y, p.w, 8);
      ctx.fillStyle = '#5ea15c';
      for (let gx = p.x + 8; gx < p.x + p.w - 8; gx += 16) {
        ctx.fillRect(gx, p.y - 3, 2, 4);
      }
    } else if (p.type === 'stone') {
      // Mossy stone wall/floor
      ctx.fillStyle = '#38464a';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#253033';
      ctx.lineWidth = 1;
      for (let sx = p.x + 24; sx < p.x + p.w; sx += 24) {
        ctx.beginPath();
        ctx.moveTo(sx, p.y);
        ctx.lineTo(sx, p.y + p.h);
        ctx.stroke();
      }
      ctx.fillStyle = '#4f7a58';
      ctx.fillRect(p.x, p.y, p.w, 5);
    } else {
      ctx.fillStyle = '#2d393d';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#1d2528';
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Draw interlocking mechanical gears between pedestal and sluice
  const ped = stage.puzzlePedestal;
  const gAngle = stage.sluice.open ? performance.now() * 0.0025 : 0;
  const g1x = ped.x + ped.w + 18;
  const g1y = ped.y + 24;
  drawGear(g1x, g1y, 14, 8, gAngle, '#c89b4b');
  drawGear(g1x + 26, g1y - 10, 11, 6, -gAngle * (8 / 6), '#9e7b3b');
  drawGear(sl.x - 10, g1y - 16, 13, 7, gAngle * (8 / 7), '#c89b4b');

  // Draw sluice gate
  const sl = stage.sluice;
  if (!sl.open) {
    ctx.fillStyle = '#8d6e47';
    ctx.fillRect(sl.x, sl.y, sl.w, sl.h);
    ctx.strokeStyle = '#d4aa6a';
    ctx.lineWidth = 2;
    ctx.strokeRect(sl.x, sl.y, sl.w, sl.h);
  } else {
    // Raised sluice indicator
    ctx.fillStyle = 'rgba(141, 110, 71, 0.35)';
    ctx.fillRect(sl.x, sl.y - 70, sl.w, 40);
  }

  // Draw bamboo float platform
  const fp = sl.floatPlatform;
  ctx.fillStyle = '#9c834f';
  ctx.fillRect(fp.x, fp.y, fp.w, fp.h);
  ctx.strokeStyle = '#d6bc7c';
  ctx.lineWidth = 2;
  ctx.strokeRect(fp.x, fp.y, fp.w, fp.h);

  // Draw Barometric Hypsometer Tubes (Boil-driven)
  for (const t of stage.tubes) {
    // Burner flame when heating
    if (t.heating) {
      const flicker = Math.sin(performance.now() * 0.025) * 2;
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.moveTo(t.x + 4, t.y + 66);
      ctx.lineTo(t.x + 10, t.y + 54 - flicker);
      ctx.lineTo(t.x + 16, t.y + 66);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#2b3b40';
    ctx.fillRect(t.x, t.y, 20, 64);
    ctx.strokeStyle = t.measured ? '#5eead4' : t.heating ? '#ff9f1c' : '#d4a34f';
    ctx.lineWidth = 2;
    ctx.strokeRect(t.x, t.y, 20, 64);

    // Mercury/water column
    ctx.fillStyle = t.measured ? '#2dd4bf' : t.heating ? '#f4a261' : '#e07a5f';
    ctx.fillRect(t.x + 6, t.y + 14, 8, 42);

    // Steam particles
    for (const s of t.steam) {
      ctx.fillStyle = `rgba(226, 244, 248, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#d8ecee';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const label = t.measured
      ? `${t.elevation}m (${t.boilingPoint}°C)`
      : t.heating
      ? `${t.temp.toFixed(0)}°C...`
      : '[E] Boil';
    ctx.fillText(label, t.x + 10, t.y - 8);
  }

  // Draw Mechanical Ring Pedestal
  ctx.fillStyle = '#263438';
  ctx.fillRect(ped.x, ped.y, ped.w, ped.h);
  ctx.strokeStyle = ped.solved ? '#5eead4' : '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(ped.x, ped.y, ped.w, ped.h);

  ctx.beginPath();
  ctx.arc(ped.x + ped.w / 2, ped.y + 20, 12, 0, Math.PI * 2);
  ctx.strokeStyle = ped.solved ? '#5eead4' : '#ffd166';
  ctx.stroke();

  ctx.fillStyle = '#ffe599';
  ctx.font = '11px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ped.solved ? 'Unlocked' : '[E] Ring Lock', ped.x + ped.w / 2, ped.y - 8);

  // Draw Level 2 overflowing monsoon runoff hazards
  if (stage.runoffHazards) {
    for (const h of stage.runoffHazards) {
      const isSurge = h.timer >= h.surgeAt;
      const isWarn = h.timer >= h.warnAt && !isSurge;
      const fillRatio = Math.min(1, h.timer / h.surgeAt);

      // Water-level gauge bar
      ctx.fillStyle = 'rgba(15, 28, 34, 0.8)';
      ctx.fillRect(h.x, h.y + h.h - 6, h.w, 6);
      ctx.fillStyle = isSurge ? '#38bdf8' : isWarn ? '#f59e0b' : '#2dd4bf';
      ctx.fillRect(h.x, h.y + h.h - 6, h.w * fillRatio, 6);

      if (isWarn) {
        const pulse = 0.35 + 0.35 * Math.sin(performance.now() * 0.015);
        ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
        ctx.fillRect(h.x, h.y, h.w, h.h - 6);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠ RUNOFF SURGE INCOMING', h.x + h.w / 2, h.y - 6);
      } else if (isSurge) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.fillRect(h.x, h.y - 4, h.w, h.h + 4);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y - 4);
        ctx.lineTo(h.x + h.w, h.y - 4);
        ctx.stroke();
      }
      // Splashing water droplets at waterfall base
      ctx.fillStyle = 'rgba(210, 246, 255, 0.75)';
      for (let sp = 0; sp < 4; sp++) {
        const sx = wfX + 9 + Math.sin(wt * 6 + sp * 1.7) * 14;
        const sy = wfBottom - Math.abs(Math.cos(wt * 8 + sp * 2.1)) * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Draw Exit Gate
  const ex = stage.exit;
  ctx.fillStyle = '#1b3a34';
  ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);
  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 11px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', ex.x + ex.w / 2, ex.y - 8);
}

function drawPlayer() {
  ctx.save();
  const cx = player.x + player.w / 2;
  const bob =
    player.state === 'run'
      ? Math.abs(Math.sin(player.animTime)) * -2.5
      : player.state === 'idle'
      ? Math.sin(player.animTime) * 1.0
      : 0;

  // Subtle warm lantern glow around player
  const pGrad = ctx.createRadialGradient(
    cx,
    player.y + 18,
    4,
    cx,
    player.y + 18,
    58
  );
  pGrad.addColorStop(0, 'rgba(255, 209, 102, 0.16)');
  pGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = pGrad;
  ctx.beginPath();
  ctx.arc(cx, player.y + 18, 58, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#243338';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legSwing =
    player.state === 'run'
      ? Math.sin(player.animTime) * 6
      : player.state === 'climb'
      ? Math.sin(player.animTime) * 4
      : 0;

  ctx.beginPath();
  ctx.moveTo(cx - 4, player.y + 28);
  ctx.lineTo(cx - 4 - legSwing, player.y + player.h);
  ctx.moveTo(cx + 4, player.y + 28);
  ctx.lineTo(cx + 4 + legSwing, player.y + player.h);
  ctx.stroke();

  // Raincoat body
  ctx.fillStyle = '#e0a938';
  ctx.beginPath();
  ctx.roundRect(player.x + 2, player.y + 11 + bob, player.w - 4, 19, 4);
  ctx.fill();

  // Head & wide-brimmed surveyor hat
  ctx.fillStyle = '#f1d2b6';
  ctx.fillRect(player.x + 5, player.y + 2 + bob, player.w - 10, 10);
  ctx.fillStyle = '#3b5249';
  ctx.fillRect(player.x - 2, player.y + bob, player.w + 4, 5);

  // Facing eye
  ctx.fillStyle = '#1a2428';
  const eyeX = player.facing > 0 ? cx + 3 : cx - 5;
  ctx.fillRect(eyeX, player.y + 5 + bob, 2, 2);

  ctx.restore();
}

function drawHUD() {
  // Top bar (compact, non-obstructive)
  ctx.fillStyle = 'rgba(11, 20, 23, 0.86)';
  ctx.fillRect(0, 0, W, 56);
  ctx.strokeStyle = '#2b4248';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.lineTo(W, 56);
  ctx.stroke();

  // 1. Current level & objective
  ctx.fillStyle = '#f0d89e';
  ctx.font = 'bold 15px Segoe UI, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`G0632: MONSOON HYPSOMETER  •  ${stage.name}`, 16, 21);

  const boiledCount = stage.tubes.filter((t) => t.boiled).length;
  const heatingAny = stage.tubes.some((t) => t.heating);
  const progressSteps =
    (boiledCount === 2 ? 1 : 0) + (stage.puzzlePedestal.solved ? 1 : 0);

  ctx.fillStyle = '#9ec0c7';
  ctx.font = '12px Segoe UI, sans-serif';
  const objText =
    boiledCount < 2
      ? 'Objective: Boil both barometric tubes to measure Δh'
      : !stage.puzzlePedestal.solved
      ? `Objective: Set mechanical rings to Δh (${stage.targetDelta} m)`
      : 'Objective: Cross the flooded channel to the Exit';
  ctx.fillText(`${objText}   [Progress: ${progressSteps}/2]`, 16, 42);

  // 2-6. Right-side telemetry: Elevation, Boil status, Rings, Gears, Runoff
  const t1 = stage.tubes[0];
  const t2 = stage.tubes[1];
  const r1 = t1.measured ? `${t1.elevation}m` : '---';
  const r2 = t2.measured ? `${t2.elevation}m` : '---';
  const delta =
    t1.measured && t2.measured ? `${Math.abs(t1.elevation - t2.elevation)}m` : '---';

  const boilStatus = heatingAny ? 'BOILING...' : `${boiledCount}/2 BOILED`;
  const ringStatus = stage.puzzlePedestal.solved
    ? `RINGS: ${stage.puzzlePedestal.targetCode.join('')}`
    : 'RINGS: LOCKED';
  const gearStatus = stage.sluice.open ? 'GEARS: ACTIVE' : 'GEARS: IDLE';

  let runoffStatus = '';
  if (stage.runoffHazards && stage.runoffHazards.length > 0) {
    const h = stage.runoffHazards[0];
    runoffStatus =
      h.timer >= h.surgeAt
        ? '  |  RUNOFF: SURGE!'
        : h.timer >= h.warnAt
        ? '  |  RUNOFF: WARN'
        : '  |  RUNOFF: SAFE';
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#d0e6ea';
  ctx.font = '12px monospace';
  ctx.fillText(
    `Elev: ${r1} / ${r2} (Δh:${delta})  |  ${boilStatus}`,
    W - 16,
    21
  );

  ctx.fillStyle = stage.sluice.open ? '#6ee7b7' : '#9ec0c7';
  ctx.fillText(`${ringStatus}  |  ${gearStatus}${runoffStatus}`, W - 16, 42);

  // 7. Bottom controls & contextual interaction prompt
  ctx.fillStyle = 'rgba(11, 20, 23, 0.72)';
  ctx.fillRect(0, H - 26, W, 26);
  ctx.fillStyle = '#7ea3aa';
  ctx.font = '12px Segoe UI, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    'A/D Move  •  W/S Climb  •  Space Jump  •  Shift Dash  •  E Boil/Ring  •  R Reset',
    16,
    H - 9
  );

  // Toast notification
  if (toastTimer > 0 && statusToast) {
    ctx.save();
    ctx.fillStyle = 'rgba(16, 30, 35, 0.92)';
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 280, 68, 560, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f4e4bc';
    ctx.font = '13px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(statusToast, W / 2, 89);
    ctx.restore();
  }
}

const nextLevelBtn = { x: W / 2 - 120, y: H / 2 + 48, w: 240, h: 44 };

canvas.addEventListener('click', (e) => {
  if (gameState !== 'stage_clear') return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;
  if (
    mx >= nextLevelBtn.x &&
    mx <= nextLevelBtn.x + nextLevelBtn.w &&
    my >= nextLevelBtn.y &&
    my <= nextLevelBtn.y + nextLevelBtn.h
  ) {
    loadStage(currentStageIndex + 1);
  }
});

function drawOverlayScreens() {
  if (gameState === 'stage_clear') {
    ctx.fillStyle = 'rgba(10, 18, 22, 0.84)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 32px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STAGE 1 COMPLETE', W / 2, H / 2 - 42);

    ctx.fillStyle = '#d0e6ea';
    ctx.font = '15px Segoe UI, sans-serif';
    ctx.fillText(
      `Objective Complete: Measured Δh = ${stage.targetDelta} m & calibrated Upper Terrace Sluice.`,
      W / 2,
      H / 2 - 4
    );

    // Clickable Proceed to Level 2 button
    ctx.fillStyle = '#2d6a4f';
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(nextLevelBtn.x, nextLevelBtn.y, nextLevelBtn.w, nextLevelBtn.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Segoe UI, sans-serif';
    ctx.fillText('Proceed to Level 2 →', W / 2, nextLevelBtn.y + 28);
  } else if (gameState === 'victory') {
    ctx.fillStyle = 'rgba(10, 18, 22, 0.85)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 34px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HYPSOMETER SURVEY COMPLETE!', W / 2, H / 2 - 24);
    ctx.fillStyle = '#d0e6ea';
    ctx.font = '16px Segoe UI, sans-serif';
    ctx.fillText('Both terrace-sluice systems calibrated. Press Enter or Space to play again.', W / 2, H / 2 + 18);
  } else if (gameState === 'game_over') {
    ctx.fillStyle = 'rgba(20, 10, 12, 0.86)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 34px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SURVEY FAILED', W / 2, H / 2 - 28);
    ctx.fillStyle = '#fecaca';
    ctx.font = '16px Segoe UI, sans-serif';
    ctx.fillText(statusToast || 'Critical monsoon overflow reached.', W / 2, H / 2 + 8);
    ctx.fillStyle = '#d0e6ea';
    ctx.font = '14px Segoe UI, sans-serif';
    ctx.fillText('Press Enter, Space, or R to restart this stage.', W / 2, H / 2 + 44);
  }
}

window.addEventListener('keydown', () => sound.init(), { once: true });
window.addEventListener('mousedown', () => sound.init(), { once: true });

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);

  drawBackground();
  drawStage();
  drawPlayer();
  rain.draw(ctx);
  drawHUD();
  ringPuzzle.draw(ctx, W, H);
  drawOverlayScreens();

  input.endFrame();
  requestAnimationFrame(loop);
}

loadStage(0);
requestAnimationFrame(loop);
