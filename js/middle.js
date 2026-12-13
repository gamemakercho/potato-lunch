const COMMON = '00-common';
const SORT = '04-sort';
const SERVE = '05-serve';
const JUMP = '06-tray-jump';

const ROOM_WIDTH = 640;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const lerp = (start, end, progress) => start + (end - start) * progress;

function anchored(g, sheet, key, x, y, scale = 1, point) {
  const frame = g.frame(sheet, key);
  const anchor = point ? frame.points[point] : frame.origin;
  g.sprite(sheet, key, x - anchor.x * scale, y - anchor.y * scale, scale);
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

function kitchen(g) {
  g.background(SERVE);
  g.rect(0, 230, ROOM_WIDTH, 4, '#f9dec4');
  g.rect(0, 234, ROOM_WIDTH, 3, '#693e3d');
  g.rect(0, 237, ROOM_WIDTH, 61, '#a88882');
  for (let x = 18; x < ROOM_WIDTH; x += 104) {
    g.rect(x, 241, 95, 50, '#af958c');
    g.rect(x, 290, 95, 4, '#846865');
    g.rect(x + 8, 250, 5, 31, '#c2aaa0');
  }
  g.rect(0, 298, ROOM_WIDTH, 5, '#765653');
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
  const cook = beat === 3 ? 'cook_happy' : beat === 0 ? 'cook_idle' : 'cook_prep';
  g.prop('lunchPeople', cook, 160, 68, 94, 170);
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
  const walk = Math.floor(walkTime * 7) % 2;
  const person = filled ? 'student_step' : walk ? 'student_mint' : 'student_step';
  const trayWidth = 76 * SERVE_SCALE;
  const trayHeight = trayWidth * 0.59;
  const trayLeft = targetX - trayWidth * 0.75;
  const handX = trayLeft + trayWidth - 6;
  const bob = walk ? 2 : 0;
  g.prop('lunchPeople', person, handX - 3, TARGET_Y - 91 + bob, 85, 150);
  g.prop('lunchProps', filled ? 'tray_food' : 'tray_empty',
    trayLeft, TARGET_Y - trayHeight * 0.67 + bob, trayWidth, trayHeight);
  g.rect(handX, TARGET_Y + 7 + bob, 10, 5, p.skin);
}

function drawServe(g, state) {
  const {palette: p} = g;
  const storyTime = state.doneTime ?? 0;
  kitchen(g);
  pot(g, 38, 224, 62);
  steam(g, 67, 171, state.time + storyTime, state.reduced);
  const ladleScale = 3.5;
  const ladleY = storyTime > 0 ? 165 + Math.max(0, 1 - storyTime * 5) * 19 : state.held ? 183 : 169;

  const ladleName = state.filled ? 'ladle_empty' : 'ladle_loaded';
  const ladle = g.frame(SERVE, ladleName);
  const handX = DROP_X + (ladle.points.grip.x - ladle.points.drop.x) * ladleScale;
  const handY = ladleY + (ladle.points.grip.y - ladle.points.drop.y) * ladleScale;
  g.ctx.save();
  g.ctx.beginPath();
  g.ctx.rect(0, 0, ROOM_WIDTH, 231);
  g.ctx.clip();
  if (storyTime > 0.23) {
    g.prop('lunchPeople', 'cook_happy', handX - 97, 61, 99, 176);
  } else {
    g.prop('lunchPeople', 'cook_reach', handX - 111, handY - 98, 113, 175);
  }
  g.ctx.restore();
  if (storyTime <= 0.23) anchored(g, SERVE, ladleName, DROP_X, ladleY, ladleScale, 'drop');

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
  g.repeatBackground(JUMP, cameraX * 0.35);
}

const JUMP_PROJECTION = 1.28;
const WALKER_HEIGHT = 137;
const GOAL_TRAY = { halfWidth: 45 / JUMP_PROJECTION };
const WALKERS = [
  'student_mint', 'student_peach', 'student_blue', 'student_gold',
  'student_coral', 'student_teal', 'student_lavender'
];

export function prepareTrayLineup(frames) {
  const students = WALKERS.map(id => {
    const { content, tray, feet, bodyHeight, walkFrames } = frames[id];
    const scale = WALKER_HEIGHT / bodyHeight;
    return {
      id, content, tray, feet, scale, walkFrames,
      anchorX: (tray.left + tray.right) / 2,
      halfWidth: (tray.right - tray.left) * scale / (2 * JUMP_PROJECTION),
    };
  });
  return [...students, GOAL_TRAY];
}

function drawTrayBearer(g, actor, x, y, zoom = 1, time = 0) {
  const { content, anchorX, tray, feet } = actor;
  const scale = actor.scale * zoom;
  const left = x - anchorX * scale;
  const top = y - tray.y * scale;
  const feetX = left + feet.x * scale;
  const feetY = top + feet.y * scale;
  g.rect(feetX - 24 * zoom, feetY, 48 * zoom, 4, '#426c635e');
  const pose = actor.walkFrames?.[Math.floor(time * 8) % actor.walkFrames.length] ?? actor.id;
  g.prop('jumpWalkers', pose, left, top, content.w * scale, content.h * scale);
}

function drawGoalTable(g, x, y, scale = 1) {
  const part = (left, top, w, h, color) => g.rect(x + left * scale, y + top * scale, w * scale, h * scale, color);
  part(-54, 112, 455, 7, '#426c634d');
  part(-26, 41, 421, 17, '#5f776e');
  part(-23, 42, 418, 8, '#93a28f');
  part(-53, 21, 15, 93, '#4c625c');
  part(-50, 24, 5, 88, '#8f9c8e');
  part(126, 22, 13, 90, '#4c625c');
  part(129, 25, 4, 85, '#8f9c8e');
  g.prop('kanuGoal', 'seated', x - 19 * scale, y - 110 * scale, 126 * scale, 126 * scale);
  part(-58, 6, 460, 15, '#644e45');
  part(-55, 7, 457, 9, '#f6dca5');
  part(-55, 16, 457, 7, '#cb9669');
  part(-54, 23, 456, 4, '#664f44');
  g.prop('kanuGoal', 'tray', x - 52 * scale, y - 12 * scale, 104 * scale, 25 * scale);
}

function softSpark(g, x, y, size, color) {
  g.rect(x - size, y - 1, 2 * size + 2, 3, color);
  g.rect(x - 1, y - size, 3, 2 * size + 2, color);
}

function landingLine(g, x, y, halfWidth, ready) {
  const color = ready ? '#c8ff86' : '#ffe49a';
  const left = x - halfWidth;
  const right = x + halfWidth;
  g.rect(left, y - 3, halfWidth * 2, ready ? 4 : 2, color);
  g.rect(left, y - 6, 3, 7, color);
  g.rect(right - 2, y - 6, 3, 7, color);
}

function drawTrayJump(g, data, lineup, state) {
  const {palette: p} = g;
  cafeteria(g, state.camera);
  const screen = x => 143 + (x - state.camera - 143) * JUMP_PROJECTION;
  const stepTime = state.reduced || state.goalVisible ? 0 : state.time;
  const goal = state.centers.length - 1;
  for (let tray = goal - 1; tray >= 0; tray--) {
    const x = screen(state.centers[tray]);
    if (x < -100 || x > 780) continue;
    drawTrayBearer(g, lineup[tray], x, state.surfaces[tray], 1, stepTime);
  }
  if (state.goalVisible) drawGoalTable(g, screen(state.centers[goal]), state.surfaces[goal]);
  const next = state.index + 1;
  g.rect(13, 13, 102, 31, '#2e473ae8');
  g.text('식판 ' + (state.index + 1) + '/' + state.centers.length, 64, 34, {size: 18, align: 'center', color: p.milk});
  if (next < state.centers.length) {
    const x = screen(state.centers[next]);
    landingLine(g, x, state.surfaces[next], lineup[next].halfWidth * JUMP_PROJECTION, state.onTarget);
    if (next === goal) {
      const labelX = clamp(x + 34, 36, 602);
      const labelY = state.surfaces[next] - 117;
      g.rect(labelX - 25, labelY - 19, 50, 24, '#fff8db');
      g.text('골인', labelX, labelY - 2, { size: 16, align: 'center', color: p.ink });
    }
  }

  const scale = 1.74;
  const finishSlide = clamp((state.doneTime ?? 0) / 0.26, 0, 1) * lineup.at(-1).halfWidth * .8;
  const toeOffset = state.mode === 'ground' ? 5 : 0;
  const playerX = screen(state.x + finishSlide) + toeOffset;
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
    if (!state.reduced) {
      softSpark(g, playerX - 33, state.y - 23 - puff * 5, 4, p.lemon);
      softSpark(g, playerX + 29, state.y - 17 - puff * 4, 5, '#c8ff86');
    }
  }
  if (state.charging) {
    const fill = clamp(state.charge / data.maxHoldSeconds, 0, 1);
    g.rect(playerX - 26, state.y - 79, 52, 8, p.deep);
    g.rect(playerX - 24, state.y - 77, 48 * fill, 4, state.onTarget ? '#c8ff86' : p.lemon);
  }
}

function createTrayJump(api, data, lineup) {
  const goal = lineup.length - 1;
  let fixedCenters = null;

  function positionsAt(time) {
    if (fixedCenters) return fixedCenters;
    let center = data.firstX + time * data.baseSpeed;
    const centers = [center];
    for (let i = 0; i < goal - 1; i++) {
      center += data.gaps[i];
      const sway = Math.sin(time * (1.5 - i * .07) + i * .71) * data.gapSwing[i];
      centers.push(center + sway);
    }
    centers.push(centers.at(-1) + data.gaps.at(-1));
    return centers;
  }

  const surfaceAt = (index, time) => data.surfaceY[index] + (
    api.reducedMotion || fixedCenters || index === goal ? 0 : Math.sin(time * 11 + index * 1.7) * 1.5
  );
  let centers = positionsAt(0);
  let x = centers[0];
  let y = surfaceAt(0, 0);
  let camera = -54;
  let time = 0;
  let charge = 0;
  let charging = false;
  let mode = 'ground';
  let index = 0;
  let velocityY = 0;
  let recovery = 0;
  let landed = 0;
  let onTarget = false;
  const jumpPower = () => lerp(data.verticalSpeed[0], data.verticalSpeed[1], charge / data.maxHoldSeconds);
  const jumpHint = () => {
    if (index + 1 === goal) return '식탁 위 까누의 식판에 착지하면 골인!';
    const distance = data.gaps[index];
    return distance > 138 ? '다음 식판은 멀어요. 조금 더 길게 눌러요.' : '다음 식판은 가까워요. 짧게 눌러요.';
  };
  const sceneState = () => ({
    centers, surfaces: centers.map((_, i) => surfaceAt(i, time)),
    x, y, camera, time, charging, charge, mode, index, recovery, landed, onTarget,
    reduced: api.reducedMotion, goalVisible: fixedCenters !== null
  });
  api.action('꾹 눌러 점프 준비', '식판 테두리가 초록색일 때 손을 떼요.');
  api.status(jumpHint());

  function updateAim() {
    const next = index + 1;
    const power = jumpPower();
    const gravity = data.gravity;
    const flightTo = surface => {
      const discriminant = power ** 2 - 2 * gravity * (y - surface);
      return discriminant < 0 ? null : (power + Math.sqrt(discriminant)) / gravity;
    };
    const estimate = flightTo(data.surfaceY[next]);
    const flightTime = flightTo(surfaceAt(next, time + (estimate ?? 0)));
    const futureTray = positionsAt(time + (flightTime ?? 0))[next];
    const projectedX = x + data.forwardSpeed * (flightTime ?? 0);
    const ready = flightTime !== null && Math.abs(projectedX - futureTray) < lineup[next].halfWidth - 3;
    if (ready === onTarget) return;
    onTarget = ready;
    api.status(onTarget ? '착지할 수 있어요. 지금 손을 떼세요!' : jumpHint());
  }

  function land() {
    index++;
    if (index === goal - 1) fixedCenters = centers;
    x = centers[index];
    y = surfaceAt(index, time);
    mode = 'ground';
    landed = 0.23;
    if (index === goal) {
      api.status('까누의 식판에 착지! 골인!');
      api.setMeter(1);
      api.finish();
    } else {
      api.setActionEnabled(true);
      api.status(jumpHint());
    }
  }

  function jumpStep(dt, previousCenters) {
    const oldX = x;
    const oldY = y;
    const next = index + 1;
    const surface = surfaceAt(next, time);
    x += data.forwardSpeed * dt;
    y += velocityY * dt + 0.5 * data.gravity * dt * dt;
    velocityY += data.gravity * dt;
    const previousHeight = oldY - surfaceAt(next, time - dt);
    const currentHeight = y - surface;
    if (velocityY > 0 && previousHeight <= 0 && currentHeight >= 0) {
      const distance = currentHeight - previousHeight;
      const crossing = distance ? -previousHeight / distance : 1;
      const impactX = lerp(oldX, x, crossing);
      const surfaceX = lerp(previousCenters[next], centers[next], crossing);
      if (Math.abs(impactX - surfaceX) <= lineup[next].halfWidth) {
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
    finishSeconds: 0.87,
    draw(g) {
      drawTrayJump(g, data, lineup, sceneState());
    },
    outcome(g, doneTime) {
      drawTrayJump(g, data, lineup, {...sceneState(), doneTime, landed: Math.max(0, 0.23 - doneTime)});
    },
    update(dt) {
      time += dt;
      landed = Math.max(0, landed - dt);
      const previousCenters = centers;
      centers = positionsAt(time);

      if (mode === 'ground') {
        x = centers[index];
        y = surfaceAt(index, time);
        if (charging) {
          charge = Math.min(data.maxHoldSeconds, charge + dt);
          api.setMeter(charge / data.maxHoldSeconds);
          updateAim();
        }
      } else if (mode === 'air') {
        jumpStep(dt, previousCenters);
      } else {
        recovery -= dt;
        if (recovery <= 0) {
          mode = 'ground';
          x = centers[index];
          y = surfaceAt(index, time);
          api.setActionEnabled(true);
          api.status(jumpHint());
        }
      }

      const cameraTarget = fixedCenters ? centers[goal] - 143 - (470 - 143) / JUMP_PROJECTION : x - 143;
      camera = lerp(camera, cameraTarget, Math.min(1, dt * 5));
    },
    press() {
      if (mode !== 'ground' || index === centers.length - 1) return;
      charging = true;
      charge = 0;
    },
    release() {
      if (!charging || mode !== 'ground') return;
      charging = false;
      mode = 'air';
      velocityY = -jumpPower();
      onTarget = false;
      charge = 0;
      api.setMeter(0);
      api.setActionEnabled(false);
    },
    cancel() {
      onTarget = false;
      if (charging) api.status(jumpHint());
      charge = 0;
      charging = false;
      api.setMeter(0);
    }
  };
}

export function createMiddle(api, id, data, lineup) {
  return id === 'serve' ? createServe(api, data) : createTrayJump(api, data, lineup);
}

function drawImagine(g, time, lineup) {
  const {palette: p} = g;
  cafeteria(g, time * 31);
  const x = 122 + 13 * time;
  drawTrayBearer(g, lineup[0], x, 261);
  drawTrayBearer(g, lineup[1], x + 147, 239);
  drawTrayBearer(g, lineup[2], x + 324, 206);
  const height = Math.sin(clamp(time / 1.15, 0, 1) * Math.PI) * 29;
  anchored(g, JUMP, 'spiral_idle', x, 240 - height, 1.9);
  softSpark(g, x + 47, 193 - height, 5, p.lemon);
  softSpark(g, x - 24, 167 - height, 4, p.white);
  softSpark(g, x + 70, 149 - height, 3, p.milk);
}

export function middleStory(id, lineup) {
  if (id === 'cook') {
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    return {duration: 4.05, draw: (g, time) => drawCook(g, time, reduced), caption: time => COOK_CAPTIONS[cookingBeat(time)]};
  }
  return {duration: 1.16, draw: (g, time) => drawImagine(g, time, lineup), caption: () => '회오리 감자의 상상 속에서, 식판이 점프대가 돼요!'};
}

export function drawChoice(g, time = 0) {
  const {palette: p} = g;
  cafeteria(g);
  const x = 327;
  const y = 183;
  drawGoalTable(g, x, y, 1.37);
  const offset = Math.sin(time * 3) * 3;
  softSpark(g, x - 74, y - 48 + offset, 5, p.lemon);
  softSpark(g, x + 76, y - 35 - offset, 4, p.milk);
}
