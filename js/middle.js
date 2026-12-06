const COMMON = '00-common';
const SORT = '04-sort';
const SERVE = '05-serve';
const JUMP = '06-tray-jump';

const ROOM_WIDTH = 640;
const ROOM_HEIGHT = 360;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const lerp = (start, end, progress) => start + (end - start) * progress;

function anchored(g, sheet, key, x, y, scale = 1, point) {
  const frame = g.frame(sheet, key);
  const anchor = point ? frame.points[point] : frame.origin;
  g.sprite(sheet, key, x - anchor.x * scale, y - anchor.y * scale, scale);
}

function flipAnchored(g, sheet, key, x, y, scale, point) {
  const {points} = g.frame(sheet, key);
  const [scaleX, scaleY] = scale;
  g.ctx.save();
  g.ctx.translate(Math.round(x), Math.round(y));
  g.ctx.scale(-1, 1);
  g.sprite(sheet, key, -points[point].x * scaleX, -points[point].y * scaleY, scale);
  g.ctx.restore();
}

function linePixels(g, x1, y1, x2, y2, thickness, color, stride = 2) {
  const distance = Math.hypot(x2 - x1, y2 - y1);
  const segments = Math.max(1, Math.ceil(distance / stride));
  for (let index = 0; index <= segments; index++) {
    const x = Math.round(lerp(x1, x2, index / segments) - thickness / 2);
    const y = Math.round(lerp(y1, y2, index / segments) - thickness / 2);
    g.rect(x, y, thickness, thickness, color);
  }
}

function windowPanel(g, x, y, size) {
  const {palette: p} = g;
  g.rect(x - 3, y - 3, size + 6, size + 8, p.slate);
  g.rect(x, y, size, size, p.cyan);
  anchored(g, JUMP, 'cafeteria_window', x + size / 2, y + size / 2, size / 53);
  g.rect(x + 5, y + 12, size * 0.15, 4, p.white);
  g.rect(x + 9, y + 8, size * 0.08, 4, p.white);
  g.rect(x + size * 0.68, y + 19, size * 0.20, 3, p.white);
  g.rect(x + size * 0.72, y + 15, size * 0.12, 3, p.white);
  g.rect(x + 3, y + size - 15, size / 2 - 6, 3, p.leaf);
  g.rect(x + size / 2 + 2, y + size - 15, size / 2 - 5, 3, p.leaf);
  g.rect(x - 4, y + size + 3, size + 8, 4, p.lightMetal);
}

function kitchen(g) {
  const {palette: p} = g;
  g.rect(0, 0, ROOM_WIDTH, ROOM_HEIGHT, p.card);
  for (let y = 0; y < 240; y += 32) {
    for (let x = 0; x < ROOM_WIDTH; x += 32) {
      g.sprite(COMMON, 'kitchen_wall_tile', x, y);
    }
  }

  g.rect(0, 0, ROOM_WIDTH, 6, p.woodEdge);
  g.rect(0, 8, ROOM_WIDTH, 3, p.milk);
  windowPanel(g, 417, 24, 90);
  windowPanel(g, 519, 24, 90);
  g.rect(404, 123, 214, 4, p.woodEdge);
  g.rect(0, 198, ROOM_WIDTH, 4, p.milk);
  g.rect(0, 202, ROOM_WIDTH, 15, p.glass);
  g.rect(0, 216, ROOM_WIDTH, 4, p.cool);
  g.rect(0, 220, ROOM_WIDTH, 3, p.pine);

  g.rect(0, 240, ROOM_WIDTH, 120, p.glass);
  for (let y = 240; y < ROOM_HEIGHT; y += 32) {
    for (let x = 0; x < ROOM_WIDTH; x += 32) {
      g.sprite(COMMON, 'kitchen_floor_tile', x, y);
    }
  }

  g.rect(0, 238, ROOM_WIDTH, 80, p.metal);
  for (let x = 7; x < ROOM_WIDTH - 36; x += 108) {
    g.rect(x, 247, 102, 62, p.lightMetal);
    g.rect(x + 3, 250, 96, 56, p.metal);
    g.rect(x + 37, 258, 24, 4, p.shadow);
    g.rect(x + 37, 258, 24, 2, p.lightMetal);
  }
  g.rect(0, 311, ROOM_WIDTH, 7, p.slate);
  g.rect(0, 228, ROOM_WIDTH, 10, p.shadow);
  g.rect(0, 223, ROOM_WIDTH, 8, p.lightMetal);
  g.rect(0, 226, ROOM_WIDTH, 2, p.white);
}

function pot(g, x, base, width) {
  const {palette: p} = g;
  g.rect(x - 7, base - 35, width + 14, 7, p.shadow);
  g.rect(x, base - 39, width, 37, p.shadow);
  g.rect(x + 4, base - 37, width - 8, 33, p.metal);
  g.rect(x + 11, base - 37, 4, 32, p.lightMetal);
  g.rect(x + width - 14, base - 37, 6, 32, p.slate);
  g.rect(x - 3, base - 43, width + 6, 5, p.lightMetal);
  g.rect(x + 5, base - 47, width - 10, 4, p.slate);
  g.rect(x + width / 2 - 8, base - 52, 16, 5, p.shadow);
  g.rect(x + width / 2 - 5, base - 52, 10, 3, p.lightMetal);
}

function steam(g, x, y, time, reduced) {
  const frame = reduced ? 1 : Math.floor(time * 7) % 3;
  anchored(g, COMMON, `steam_${frame}`, x, y, 1.6);
  anchored(g, COMMON, `steam_${(frame + 1) % 3}`, x + 26, y - 9, 1.2);
}

function prepCounter(g) {
  const {palette: p} = g;
  g.rect(51, 244, 538, 79, p.shadow);
  g.rect(57, 248, 526, 66, p.slate);
  g.rect(55, 238, 530, 14, p.metal);
  g.rect(59, 240, 522, 4, p.lightMetal);
  g.rect(66, 253, 245, 55, p.metal);
  g.rect(322, 253, 245, 55, p.metal);
  g.rect(167, 259, 40, 6, p.lightMetal);
  g.rect(421, 259, 40, 6, p.lightMetal);
}

const COOK_CAPTIONS = [
  '감자와 채소를 깨끗하게 씻어요.',
  '깨끗한 도마에서 재료를 채 썰어요.',
  '팬에서 당근, 양파와 함께 익혀요.',
  '한 사람분씩 담을 준비가 끝났어요.'
];

function cookingBeat(time) {
  if (time < 0.9) return 0;
  if (time < 1.8) return 1;
  if (time < 3.05) return 2;
  return 3;
}

function drawCook(g, time, reduced) {
  const {palette: p} = g;
  const beat = cookingBeat(time);
  kitchen(g);
  pot(g, 48, 224, 58);
  steam(g, 81, 173, time, reduced);
  anchored(g, SERVE, `cook_${beat === 1 && !reduced ? Math.floor(time * 8) % 2 : Number(beat > 1)}`, 206, 168, 3.1);
  prepCounter(g);

  if (beat === 0) {
    g.rect(266, 200, 165, 50, p.shadow);
    g.rect(271, 205, 155, 40, p.lightMetal);
    g.rect(279, 211, 139, 30, p.cool);
    g.rect(283, 215, 131, 24, p.cyan);
    g.rect(343, 161, 9, 47, p.slate);
    g.rect(319, 157, 31, 9, p.slate);
    g.rect(319, 158, 30, 3, p.lightMetal);
    g.rect(317, 164, 7, 9, p.metal);
    anchored(g, SORT, 'ingredient_carrot', 369, 222, 1.7);
    anchored(g, SORT, 'ingredient_onion', 352, 232, 1.7);
    anchored(g, SORT, 'ingredient_hero', 318, 226, 2.65);
    for (let drop = 0; drop < 4; drop++) {
      const y = 174 + ((drop * 11 + (reduced ? 0 : time * 91)) % 35);
      g.rect(318 + drop % 2 * 3, y, 3, 7, p.white);
    }
  } else if (beat === 1) {
    g.rect(268, 193, 171, 52, p.woodEdge);
    g.rect(272, 197, 163, 43, p.wood);
    anchored(g, COMMON, 'prep_board', 350, 219, 2.2);
    for (let strip = 0; strip < 6; strip++) {
      g.rect(303 + strip * 13, 218 - strip % 3 * 4, 10, 5, strip % 2 ? p.lemon : p.carrot);
    }
    const bladeY = 182 + (reduced ? 0 : Math.round(9 * Math.sin(time * 21)));
    linePixels(g, 277, bladeY - 5, 314, bladeY + 8, 11, p.deep);
    linePixels(g, 313, bladeY + 8, 364, bladeY + 25, 14, p.shadow);
    linePixels(g, 316, bladeY + 10, 362, bladeY + 25, 8, p.lightMetal);
  } else {
    anchored(g, COMMON, 'cooking_pan', 351, 212, 2.65);
    anchored(g, SORT, 'ingredient_carrot', 337, 204, 1.3);
    anchored(g, SORT, 'ingredient_onion', 352, 215, 1.3);
    steam(g, 338, 163, time, reduced);
    if (beat === 2) {
      const rising = clamp((time - 1.95) / 0.7, 0, 1);
      anchored(g, JUMP, time < 2.36 ? 'spiral_jump' : 'spiral_idle', 355, 205 - Math.sin(rising * Math.PI) * 35, 2.2);
    } else {
      const x = lerp(347, 426, clamp((time - 3.05) / 0.75, 0, 1));
      const y = lerp(207, 159, clamp((time - 3.05) / 0.75, 0, 1));
      anchored(g, SERVE, 'ladle_loaded', x, y, 2.7, 'drop');
    }
  }
}

const DROP_X = 356;
const TARGET_Y = 248;
const SERVE_SCALE = 2.65;

function servingStudent(g, targetX, walkTime, filled = false) {
  const {palette: p} = g;
  const studentFrame = `serving_student_${Math.floor(walkTime * 1000 / 145) % 3}`;
  const trayFrame = filled ? 'tray_filled' : 'tray_awaiting';
  const targetPoint = g.frame(SERVE, trayFrame).points.serving_target;
  const rightEdge = targetX + (89 - targetPoint.x) * SERVE_SCALE;
  const gripY = TARGET_Y + (46 - targetPoint.y) * SERVE_SCALE;
  flipAnchored(g, SERVE, studentFrame, rightEdge + 3, gripY, [3.45, 3.85], 'hands');
  anchored(g, SERVE, trayFrame, targetX, TARGET_Y, SERVE_SCALE, 'serving_target');
  g.rect(rightEdge - 4, gripY + 1, 15, 8, p.deep);
  g.rect(rightEdge - 3, gripY, 13, 6, p.skin);
  g.rect(rightEdge + 4, gripY - 3, 5, 5, p.skin);
  g.rect(rightEdge - 15, gripY - 37, 11, 7, p.deep);
  g.rect(rightEdge - 14, gripY - 37, 9, 4, p.skin);
}

function drawServe(g, state) {
  const {palette: p} = g;
  const storyTime = state.doneTime ?? 0;
  kitchen(g);
  pot(g, 38, 224, 62);
  steam(g, 67, 171, state.time + storyTime, state.reduced);
  const ladleScale = 3.5;
  const ladleY = storyTime > 0 ? 165 + Math.max(0, 1 - storyTime * 5) * 19 : state.held ? 183 : 169;

  anchored(g, SERVE, state.held ? 'cook_1' : 'cook_0', 125, 151, 3.25);
  const ladleName = state.filled ? 'ladle_empty' : 'ladle_loaded';
  const ladle = g.frame(SERVE, ladleName);
  const handX = DROP_X + (ladle.points.grip.x - ladle.points.drop.x) * ladleScale;
  const handY = ladleY + (ladle.points.grip.y - ladle.points.drop.y) * ladleScale;
  linePixels(g, 156, 155, handX, handY, 15, p.deep);
  linePixels(g, 156, 154, handX, handY - 1, 10, p.skin);
  linePixels(g, 155, 157, 176, 145, 13, p.white);
  anchored(g, SERVE, ladleName, DROP_X, ladleY, ladleScale, 'drop');
  g.rect(handX - 4, handY - 4, 10, 7, p.white);

  const targetX = state.x + Math.max(0, storyTime - 0.24) * 198;
  servingStudent(g, targetX, state.time + storyTime, state.filled);

  if (state.filled) {
    if (storyTime < 0.22) {
      anchored(g, SERVE, `serving_puff_${Math.min(2, Math.floor(storyTime / 0.07))}`, targetX, TARGET_Y - 22, 2);
    }
    return;
  }

  const beam = state.ready ? p.lemon : p.white;
  for (let y = ladleY + 11; y < TARGET_Y - 5; y += 10) {
    g.rect(DROP_X - 1, y, 3, 5, beam);
  }
  anchored(g, SERVE, 'scoop_shadow', DROP_X, TARGET_Y, 1.7);
  if (state.ready) {
    anchored(g, SERVE, 'serving_target', targetX, TARGET_Y, 2.7);
    g.rect(targetX - 26, TARGET_Y - 34, 52, 3, p.lemon);
    g.rect(targetX - 26, TARGET_Y + 33, 52, 3, p.lemon);
    anchored(g, SERVE, 'drop_indicator', DROP_X, TARGET_Y - 18, 1.15);
  }
}

function createServe(api, data) {
  const [startX, endX] = data.targetXs;
  let time = 0;
  let x = startX;
  let held = false;
  let finished = false;
  let ready = false;

  const sceneState = () => ({x, time, held, filled: finished, ready, reduced: api.reducedMotion});
  api.action('배식 준비', '누른 채로 기다렸다가 놓기');
  api.status('오른쪽으로 지나가는 식판의 빈칸을 노려요.');

  return {
    finishSeconds: 0.68,
    draw(g) {
      drawServe(g, sceneState());
    },
    outcome(g, doneTime) {
      drawServe(g, {...sceneState(), doneTime});
    },
    update(dt) {
      if (finished) return;
      time += dt;
      x = lerp(startX, endX, (time % data.passSeconds) / data.passSeconds);
      const aligned = Math.abs(DROP_X - x) <= data.targetTolerance;
      if (aligned !== ready) {
        ready = aligned;
        api.status(ready ? '지금 손을 떼면 빈칸에 담겨요!' : '주걱 그림자가 빈칸에 닿을 때 떼세요.');
      }
      api.setMeter(1 - Math.min(1, Math.abs(DROP_X - x) / 138));
    },
    press() {
      held = !finished;
    },
    release() {
      if (!held || finished) return;
      held = false;
      if (Math.abs(DROP_X - x) > data.targetTolerance) {
        api.status('빗나갔어요. 식판이 다시 지나오면 맞춰 보세요.');
        return;
      }
      finished = true;
      api.setMeter(1);
      api.status('반찬 한 사람분을 담았어요!');
      api.finish();
    },
    cancel() {
      held = false;
    }
  };
}

function cafeteria(g, cameraX = 0) {
  const {palette: p} = g;
  g.rect(0, 0, ROOM_WIDTH, ROOM_HEIGHT, p.milk);
  g.rect(0, 0, ROOM_WIDTH, 31, p.lightMetal);
  g.rect(0, 31, ROOM_WIDTH, 3, p.metal);
  g.rect(0, 145, ROOM_WIDTH, 94, p.glass);
  g.rect(0, 145, ROOM_WIDTH, 4, p.white);
  g.rect(0, 212, ROOM_WIDTH, 4, p.mint);
  g.rect(0, 232, ROOM_WIDTH, 6, p.cool);

  const wallShift = (cameraX * 0.32) % 146;
  for (let column = -1; column < 6; column++) {
    const x = Math.round(column * 146 - wallShift);
    windowPanel(g, x + 19, 44, 91);
    g.rect(x + 118, 34, 24, 193, p.card);
    g.rect(x + 121, 35, 18, 116, p.milk);
    g.rect(x + 121, 153, 18, 74, p.mint);
    g.rect(x + 140, 36, 3, 193, p.cool);
    g.rect(x + 59, 10, 50, 4, p.shadow);
    g.rect(x + 54, 13, 60, 4, p.metal);
    g.rect(x + 57, 14, 54, 4, p.white);
    g.rect(x + 71, 0, 3, 10, p.metal);
    g.rect(x + 95, 0, 3, 10, p.metal);
  }

  g.rect(0, 237, ROOM_WIDTH, 123, p.glass);
  for (let y = 240; y < 361; y += 32) {
    g.rect(0, y, ROOM_WIDTH, 1, p.white);
  }
  const floorShift = cameraX % 80;
  for (let line = -2; line < 12; line++) {
    const x = line * 80 - floorShift;
    linePixels(g, 320 + (x - 320) * 0.61, 238, x, ROOM_HEIGHT, 1, p.white);
  }

  const tableShift = (cameraX * 0.72) % 213;
  for (let table = -1; table < 4; table++) {
    const x = table * 213 + 117 - tableShift;
    g.rect(x - 54, 252, 110, 3, p.cool);
    anchored(g, JUMP, 'dining_table', x - 40, 218, 1.25);
    anchored(g, JUMP, 'dining_table', x + 39, 218, 1.25);
    g.rect(x - 76, 197, 153, 4, p.woodEdge);
    g.rect(x - 77, 194, 154, 4, p.wood);
    g.rect(x - 65, 219, 132, 4, p.milk);
    g.rect(x - 64, 222, 130, 3, p.slate);
  }
}

const WALK_FRAMES = [135, 150, 125];
const WALKERS = ['a', 'b', 'c'];

function trayStudent(g, screenX, y, index, time, halfWidth, projection = 1) {
  const {palette: p} = g;
  const tray = g.frame(JUMP, 'held_tray');
  const {surface_start: start, surface_end: end, grip} = tray.points;
  const scale = halfWidth * 2 / (end.x - start.x);
  const scaleX = scale * projection;
  const trayLeft = screenX - ((start.x + end.x) / 2) * scaleX;
  const trayTop = y - start.y * scale;
  const gripX = trayLeft + grip.x * scaleX;
  const gripY = trayTop + grip.y * scale;
  const step = Math.floor(time * 1000 / WALK_FRAMES[index]) % 3;
  const student = `student_${WALKERS[index]}_walk_${step}`;
  const frames = g.frame(JUMP, student);
  const studentScale = 2.50;
  const left = gripX - frames.points.hands.x * studentScale;
  const top = gripY - frames.points.hands.y * studentScale;
  const feetX = left + frames.points.feet.x * studentScale;
  const feetY = top + frames.points.feet.y * studentScale;

  g.rect(feetX - 29, feetY + 1, 57, 3, p.cool);
  g.rect(feetX - 22, feetY + 4, 49, 2, p.cool);
  g.sprite(JUMP, student, left, top, studentScale);
  g.sprite(JUMP, 'held_tray', trayLeft, trayTop, [scaleX, scale]);
  g.rect(gripX - 4, gripY + 2, 11, 4, p.skin);
  g.rect(gripX + 1, gripY, 6, 4, p.skin);
}

function softSpark(g, x, y, size, color) {
  g.rect(x - size, y - 1, 2 * size + 2, 3, color);
  g.rect(x - 1, y - size, 3, 2 * size + 2, color);
}

function landingLine(g, x, y, halfWidth, projection) {
  const {palette: p} = g;
  const glow = g.frame(JUMP, 'tray_edge_glow');
  const scale = (halfWidth * 2) / 50;
  const scaleX = scale * projection;
  g.sprite(JUMP, 'tray_edge_glow', x - glow.origin.x * scaleX, y + 2 - glow.origin.y * scale, [scaleX, scale]);
  halfWidth *= projection;
  g.rect(x - halfWidth, y - 2, halfWidth * 2, 2, p.lemon);
  g.rect(x - halfWidth, y - 5, 3, 7, p.lemon);
  g.rect(x + halfWidth - 2, y - 5, 3, 7, p.lemon);
}

function drawTrayJump(g, data, state) {
  const {palette: p} = g;
  cafeteria(g, state.camera);
  const offset = (state.doneTime ?? 0) * data.baseSpeed;
  const projection = 1.34;
  const screen = x => 143 + (x - state.camera + offset - 143) * projection;
  for (let tray = 2; tray >= 0; tray--) {
    trayStudent(g, screen(state.centers[tray]), data.surfaceY[tray], tray, state.time + (state.doneTime ?? 0), data.halfSurfaceWidth, projection);
  }
  const next = state.index + 1;
  if (next < state.centers.length) landingLine(g, screen(state.centers[next]), data.surfaceY[next], data.halfSurfaceWidth, projection);

  const scale = 1.7;
  const playerX = screen(state.x);
  const frame = state.mode === 'air' ? 'spiral_jump'
    : state.mode === 'miss' ? 'spiral_land'
    : state.charge > 0.38 ? 'spiral_charge_2'
    : state.charging ? 'spiral_charge_1'
    : state.landed > 0 ? 'spiral_land' : 'spiral_idle';
  if (state.mode !== 'miss' || state.reduced || Math.floor(state.recovery * 18) % 2 === 0) {
    anchored(g, JUMP, frame, playerX, state.y - 13 * scale, scale);
  }
  if (state.landed > 0) {
    const puff = Math.min(2, Math.max(0, Math.floor((0.23 - state.landed) / 0.08)));
    anchored(g, JUMP, `jump_puff_${puff}`, playerX - 20, state.y - 6, 1.6);
  }
  if (state.charging) {
    const fill = clamp(state.charge / data.maxHoldSeconds, 0, 1);
    g.rect(playerX - 26, state.y - 67, 52, 8, p.deep);
    g.rect(playerX - 24, state.y - 65, 48 * fill, 4, p.lemon);
  }
}

function createTrayJump(api, data) {
  let centers = [data.firstX, data.firstX + data.gaps[0], data.firstX + data.gaps[0] + data.gaps[1]];
  let x = centers[0];
  let y = data.surfaceY[0];
  let camera = -54;
  let time = 0;
  let charge = 0;
  let charging = false;
  let mode = 'ground';
  let index = 0;
  let velocityY = 0;
  let recovery = 0;
  let landed = 0;

  const sceneState = () => ({centers, x, y, camera, time, charging, charge, mode, index, recovery, landed, reduced: api.reducedMotion});
  api.action('점프 준비', '누르고 있다가 놓기');
  api.status('가까운 두 번째 식판에는 조금만 눌렀다가 놓으세요.');

  function land() {
    index++;
    x = centers[index];
    y = data.surfaceY[index];
    mode = 'ground';
    landed = 0.23;
    if (index === centers.length - 1) {
      api.status('세 번째 식판에 착지했어요!');
      api.setMeter(1);
      api.finish();
    } else {
      api.setActionEnabled(true);
      api.status('마지막 식판은 더 멀어요. 충분히 눌러 점프하세요.');
    }
  }

  function jumpStep(dt, previousCenters) {
    const oldX = x;
    const oldY = y;
    const next = index + 1;
    const surface = data.surfaceY[next];
    x += data.forwardSpeed * dt;
    y += velocityY * dt + 0.5 * data.gravity * dt * dt;
    velocityY += data.gravity * dt;
    if (velocityY > 0 && oldY <= surface && y >= surface) {
      const crossing = y === oldY ? 1 : (surface - oldY) / (y - oldY);
      const impactX = lerp(oldX, x, crossing);
      const surfaceX = lerp(previousCenters[next], centers[next], crossing);
      if (Math.abs(impactX - surfaceX) <= data.halfSurfaceWidth) {
        land();
        return;
      }
    }
    if (velocityY > 0 && y > surface + 36) {
      recovery = 0.5;
      mode = 'miss';
      api.status('식판을 놓쳤어요. 마지막 식판에서 다시 뛰어요.');
    }
  }

  return {
    finishSeconds: 0.55,
    draw(g) {
      drawTrayJump(g, data, sceneState());
    },
    outcome(g, doneTime) {
      drawTrayJump(g, data, {...sceneState(), doneTime, landed: Math.max(0, 0.23 - doneTime)});
    },
    update(dt) {
      time += dt;
      landed = Math.max(0, landed - dt);
      const previousCenters = centers;
      const first = data.firstX + time * data.baseSpeed;
      const second = first + data.gaps[0] + Math.sin(time * 1.5) * data.gapSwing[0];
      const third = second + data.gaps[1] + Math.sin(time * 1.15 + 0.7) * data.gapSwing[1];
      centers = [first, second, third];

      if (mode === 'ground') {
        x = centers[index];
        if (charging) {
          charge = Math.min(data.maxHoldSeconds, charge + dt);
          api.setMeter(charge / data.maxHoldSeconds);
        }
      } else if (mode === 'air') {
        jumpStep(dt, previousCenters);
      } else {
        recovery -= dt;
        if (recovery <= 0) {
          mode = 'ground';
          x = centers[index];
          y = data.surfaceY[index];
          api.setActionEnabled(true);
        }
      }

      camera = lerp(camera, x - 143, Math.min(1, dt * 5));
    },
    press() {
      if (mode !== 'ground' || index === 2) return;
      charging = true;
      charge = 0;
    },
    release() {
      if (!charging || mode !== 'ground') return;
      charging = false;
      mode = 'air';
      velocityY = -lerp(data.verticalSpeed[0], data.verticalSpeed[1], charge / data.maxHoldSeconds);
      charge = 0;
      api.setMeter(0);
      api.setActionEnabled(false);
    },
    cancel() {
      charge = 0;
      charging = false;
      api.setMeter(0);
    }
  };
}

export function createMiddle(api, id, data) {
  return id === 'serve' ? createServe(api, data) : createTrayJump(api, data);
}

function drawImagine(g, time) {
  const {palette: p} = g;
  cafeteria(g, time * 31);
  const x = 122 + 13 * time;
  trayStudent(g, x, 261, 0, time, 39);
  trayStudent(g, x + 147, 239, 1, time, 39);
  trayStudent(g, x + 324, 206, 2, time, 39);
  const height = Math.sin(clamp(time / 1.15, 0, 1) * Math.PI) * 29;
  anchored(g, JUMP, 'spiral_idle', x, 240 - height, 1.9);
  softSpark(g, x + 47, 193 - height, 5, p.lemon);
  softSpark(g, x - 24, 167 - height, 4, p.white);
  softSpark(g, x + 70, 149 - height, 3, p.milk);
}

export function middleStory(id) {
  if (id === 'cook') {
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    return {duration: 4.05, draw: (g, time) => drawCook(g, time, reduced), caption: time => COOK_CAPTIONS[cookingBeat(time)]};
  }
  return {duration: 1.16, draw: drawImagine, caption: () => '회오리 감자의 상상 속에서, 식판이 점프대가 돼요!'};
}

export function drawChoice(g, time = 0) {
  const {palette: p} = g;
  cafeteria(g);
  anchored(g, JUMP, 'student_a_walk_0', 364, 205, 3.0);
  g.rect(115, 228, 407, 111, p.woodEdge);
  g.rect(115, 225, 407, 101, p.wood);
  g.rect(115, 225, 407, 5, p.milk);
  g.rect(115, 325, 407, 4, p.deep);
  g.rect(138, 337, 13, 23, p.woodEdge);
  g.rect(487, 337, 13, 23, p.woodEdge);
  anchored(g, SERVE, 'tray_filled', 311, 273, 2.35);
  anchored(g, COMMON, 'table_spoon', 476, 268, 1.2);
  anchored(g, COMMON, 'milk_carton_open', 168, 252, 1.5);
  const offset = Math.sin(time * 3) * 2;
  softSpark(g, 369, 211 + offset, 4, p.lemon);
}
