const BODY = '07a-body';
const WASTE = '07b-waste';
const COMMON = '00-common';
const TAU = Math.PI * 2;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (from, to, t) => from + (to - from) * t;
const wrap = (value, period) => ((value % period) + period) % period;

function centered(g, sheet, name, x, y, scale = 1) {
  const { w, h } = g.frame(sheet, name);
  g.sprite(sheet, name, x - w * scale / 2, y - h * scale / 2, scale);
}

function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function spark(g, x, y, color, size = 2) {
  g.rect(x - size * 2, y - size / 2, size * 4, size, color);
  g.rect(x - size / 2, y - size * 2, size, size * 4, color);
}

function check(g, x, y, color) {
  g.rect(x, y + 6, 5, 5, color);
  g.rect(x + 4, y + 10, 6, 5, color);
  g.rect(x + 9, y + 5, 5, 5, color);
  g.rect(x + 13, y, 5, 5, color);
}

function vesselBackdrop(g, time) {
  const { ctx, rect, palette } = g;
  const wallAt = y => 317 + Math.round(5 * Math.sin(y / 108)) * 4;
  rect(0, 0, 640, 360, palette.violet);
  for (let y = 0; y < 360; y += 64) {
    for (let x = 352; x < 640; x += 64) g.sprite(BODY, 'outside_muscle_tile', x, y, 2);
  }
  rect(355, 0, 285, 360, 'rgba(68,28,82,.33)');
  for (let stripe = 0; stripe < 10; stripe++) {
    for (let x = 348; x < 640; x += 8) {
      const y = 6 + stripe * 40 + Math.round(2 * Math.sin(x / 41 + stripe)) * 4;
      rect(x, y, 8, 3, stripe % 2 ? '#855185' : '#63396c');
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let y = 0; y < 360; y += 32) {
    ctx.lineTo(wallAt(y) + 13, y);
    ctx.lineTo(wallAt(y) + 13, y + 32);
  }
  ctx.lineTo(0, 384);
  ctx.closePath();
  ctx.clip();
  rect(0, 0, 384, 360, palette.blood);
  for (let y = 0; y < 360; y += 64) {
    for (let x = 0; x < 360; x += 64) {
      ctx.globalAlpha = .3;
      g.sprite(BODY, 'vessel_tile', x, y, 2);
      ctx.globalAlpha = 1;
    }
  }
  for (let x = 0; x < 356; x += 6) {
    const wave = Math.round(3.1 * Math.sin(x / 32)) * 4;
    const top = 22 + wave;
    const lower = 323 - Math.round(2.7 * Math.sin(x / 39 + 1)) * 4;
    rect(x, 0, 6, top + 8, '#eb536f');
    rect(x, top - 2, 6, 6, '#ff7b81');
    rect(x, top + 4, 6, 8, '#c03759');
    rect(x, top + 12, 6, 4, '#722041');
    rect(x, lower - 4, 6, 5, '#741f40');
    rect(x, lower, 6, 360 - lower, '#e34f6a');
    rect(x, lower + 5, 6, 5, '#fa8383');
    rect(x, lower + 17, 6, 5, '#bd3456');
  }
  for (let i = 0; i < 10; i++) {
    const x = wrap(i * 62 - time * (25 + 4 * (i % 3)), 400) - 35;
    if (x > 312) continue;
    const y = 57 + ((i * 69) % 239);
    ctx.globalAlpha = i % 2 ? .65 : .33;
    centered(g, BODY, 'red_blood_cell', x, y, i % 3 === 0 ? 1.85 : 1.05);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  for (let y = 0; y < 360; y += 32) {
    const wall = wallAt(y);
    g.sprite(BODY, 'vessel_wall_edge', wall, y, 1);
    rect(wall + 14, y, 12, 32, '#7c2149');
    rect(wall + 11, y, 5, 32, '#cf4162');
    rect(wall + 26, y, 4, 32, '#4b2148');
  }
}

function body(api, data) {
  const { laneYs, targetOrder, hitTolerance, flightSeconds } = data;
  const remaining = targetOrder.length;
  let aim = laneYs[1];
  let target = 0;
  let elapsed = 0;
  let armed = false;
  let shot = null;
  let feedback = null;
  const filled = new Set();
  const receiverX = 385;
  const positionX = () => 114 + Math.round(31 * (1 + Math.sin(elapsed * 2)));

  function aimAt(point) {
    if (point.source === 'canvas') aim = clamp(point.y, 49, 306);
  }

  function report() {
    api.setMeter(target / remaining);
    api.status(target === remaining ? '근육세포 모두 충전!' : '에너지 ' + target + '/' + remaining);
  }

  function draw(g) {
    const { rect } = g;
    vesselBackdrop(g, api.reducedMotion ? 0 : elapsed);
    const active = targetOrder[target];
    for (const [lane, y] of laneYs.entries()) {
      const focus = lane === active;
      const complete = filled.has(lane);
      if (focus) {
        rect(receiverX - 14, y - 28, 6, 56, '#ffd968');
        rect(receiverX - 14, y - 28, 20, 5, '#ffd968');
        rect(receiverX - 14, y + 23, 20, 5, '#ffd968');
        for (let x = 45; x < receiverX - 20; x += 17) rect(x, y, 6, 2, 'rgba(255,225,139,.33)');
      }
      const frame = complete ? 'muscle_complete' : focus ? 'muscle_hit' : 'muscle_wait';
      const { points } = g.frame(BODY, 'muscle_hit');
      const scale = 2.25;
      g.sprite(BODY, frame, receiverX - points.receiver.x * scale, y - points.receiver.y * scale, scale);
      centered(g, BODY, complete ? 'energy_gauge_3' : 'energy_gauge_0', 568, y, 1.6);
      if (complete) check(g, 593, y - 7, '#aff197');
    }

    const x = positionX();
    const linedUp = active !== undefined && Math.abs(laneYs[active] - aim) <= hitTolerance;
    for (let i = 0; i < 3; i++) {
      rect(x - 40 - i % 2 * 7, aim - 11 + i * 10, 12 + i % 2 * 6, 2, '#f4a382');
    }
    if (armed) {
      const color = linedUp ? '#fff1ad' : '#e6b6ce';
      for (let offset = 28; x + offset < receiverX - 14; offset += 14) {
        rect(x + offset, aim - 1, 5, 2, color);
      }
    }
    const blink = Math.floor(elapsed * 4) % 21 === 20;
    centered(g, BODY, shot ? 'glucose_send' : blink ? 'glucose_blink' : 'glucose_idle', x, aim, 2.7);
    if (shot) {
      const flight = clamp(shot.time / flightSeconds, 0, 1);
      const p = lerp(shot.x, receiverX, flight);
      rect(p - 25, shot.y - 2, 27, 4, '#ffc34d');
      centered(g, BODY, 'glucose_parcel_' + Math.floor(shot.time / .07) % 3, p, shot.y, 1.7);
    }
    if (feedback?.hit) {
      for (let i = 0; i < 7; i++) {
        const angle = i * TAU / 7;
        spark(g, receiverX + Math.cos(angle) * (15 + 33 * feedback.time),
          feedback.y + Math.sin(angle) * (15 + 33 * feedback.time), '#ffe5a0', 2);
      }
    }
  }

  api.action('포도당 보내기', '화면 위아래로 조준하고 손을 떼세요');
  report();

  return {
    draw,
    finishSeconds: .65,
    outcome(g, time) {
      draw(g);
      laneYs.forEach((y, i) => {
        spark(g, 424 + Math.round(time * (53 + i * 12)), y - 22 - 16 * time, '#ffe5a0', 2);
        spark(g, 477 + Math.round(time * 20), y + 29 - 17 * time, '#9bdbac', 2);
      });
    },
    press(point) {
      armed = true;
      aimAt(point);
    },
    move(point) {
      if (armed) aimAt(point);
    },
    release(point) {
      if (!armed) return;
      aimAt(point);
      armed = false;
      if (shot || target === remaining) return;
      shot = { x: positionX() + 20, y: aim, time: 0 };
    },
    cancel() { armed = false; },
    key(key) {
      const direction = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
      if (!direction) return false;
      const nearest = laneYs.reduce((best, y, i) => Math.abs(y - aim) < Math.abs(laneYs[best] - aim) ? i : best, 0);
      aim = laneYs[clamp(nearest + direction, 0, laneYs.length - 1)];
      return true;
    },
    update(dt) {
      elapsed += dt;
      if (feedback) {
        feedback.time += dt;
        if (feedback.time > .68) {
          feedback = null;
          report();
        }
      }
      if (!shot) return;
      shot.time += dt;
      if (shot.time < flightSeconds) return;
      const lane = targetOrder[target];
      const hit = Math.abs(shot.y - laneYs[lane]) <= hitTolerance;
      feedback = { hit, y: shot.y, time: 0 };
      shot = null;
      if (hit) {
        filled.add(lane);
        target++;
        report();
        if (target === remaining) api.finish();
      } else {
        api.status('빛나는 수신부의 높이를 맞춰 보세요');
      }
    },
  };
}

function factoryBackdrop(g, camera) {
  const { rect, palette } = g;
  rect(0, 0, 640, 360, palette.glass);
  const parallax = camera * .27;
  for (let y = 28; y < 360; y += 32) {
    for (let x = -wrap(parallax, 32); x < 640; x += 32) {
      g.sprite(WASTE, 'factory_wall_tile', x, y, 1);
    }
  }
  rect(0, 0, 640, 360, 'rgba(158,232,212,.18)');
  for (let bx = -wrap(parallax, 232); bx < 640; bx += 232) {
    rect(bx, 0, 11, 360, '#558384');
    rect(bx + 2, 0, 3, 360, '#6d9fa0');
    rect(bx - 4, 3, 19, 8, '#385761');
    rect(bx, 150, 11, 6, '#466d73');
    rect(bx + 84, 23, 4, 20, '#3e646c');
    rect(bx + 139, 23, 4, 20, '#3e646c');
    rect(bx + 77, 39, 73, 15, '#4b5669');
    rect(bx + 81, 43, 65, 9, '#ffca63');
    rect(bx + 85, 50, 57, 7, '#fff1ae');
  }
  rect(0, 17, 640, 13, '#426973');
  rect(0, 18, 640, 4, '#72a5a3');

  for (let bx = 51 - wrap(parallax, 259); bx < 690; bx += 259) {
    rect(bx - 20, 75, 182, 17, '#315d68');
    rect(bx - 20, 77, 182, 5, '#699d9b');
    rect(bx + 153, 85, 14, 72, '#315d68');
    rect(bx + 155, 85, 4, 72, '#6eaaaa');
    rect(bx + 12, 71, 9, 25, '#557a80');
    rect(bx + 106, 71, 9, 25, '#557a80');
    g.sprite(WASTE, 'digester_tank', bx - 18, 91, 2.08);
    rect(bx - 18, 284, 143, 9, '#548584');
    rect(bx + 115, 165, 4, 119, '#eebb65');
    rect(bx + 133, 165, 4, 119, '#eebb65');
    for (let y = 172; y < 284; y += 13) rect(bx + 119, y, 14, 3, '#ffe098');
  }
  rect(0, 215, 640, 7, '#426975');
  rect(0, 222, 640, 6, '#78adaa');
  rect(0, 333, 640, 27, '#356276');
  rect(0, 334, 640, 3, '#578683');
}

function waste(api, data) {
  const { requiredScraps, scrapXs, checkpointX, rampStartX, launchWindow,
    minimumLaunchSpeed, wrapperRange, switchX, gateX } = data;
  const [launchStart, launchEnd] = launchWindow;
  const [wrapperStart, wrapperEnd] = wrapperRange;
  const wrapperMid = (wrapperStart + wrapperEnd) / 2;
  const collected = new Set();
  const scrapFrames = ['residue_rice', 'residue_leaf', 'residue_carrot', 'residue_rice'];
  const plateRadius = 25;
  const scrollAnchor = 137;
  const exitX = gateX + 23;
  const fallGravity = 900;
  const launchRise = 340;
  let elapsed = 0;
  let x = checkpointX - 38;
  let speed = 105;
  let holding = false;
  let jump = null;
  let failure = null;
  let wrapperCleared = false;
  let wrapperEffect = 0;
  let open = false;
  let lastReport = '';

  function floor(worldX) {
    return 227 + 64 * clamp((worldX - rampStartX) / (launchEnd - rampStartX), 0, 1);
  }

  function ready() {
    return !jump && !failure && speed >= minimumLaunchSpeed && x >= launchStart && x <= launchEnd;
  }

  function report() {
    const total = '잔반 ' + collected.size + '개';
    let message = total + ' · 발판에 ' + requiredScraps + '개 필요';
    if (failure) message = failure.message;
    else if (open) message = '발판 작동 · 투입문 열림';
    else if (wrapperCleared) message = '포장지 분리 완료 · ' + total;
    else if (jump) message = '포장지를 넘어가는 중';
    else if (ready()) message = '점프! 지금 손을 떼세요';
    else if (x >= rampStartX) message = '손을 눌러 경사 끝까지 가속하세요';
    if (message !== lastReport) {
      lastReport = message;
      api.status(message);
    }
  }

  function retry(message) {
    holding = false;
    jump = null;
    failure = { message, time: .62 };
    report();
  }

  function conveyor(g, camera) {
    const { rect, ctx } = g;
    const left = Math.floor(camera / 32) * 32;
    for (let world = left - 16; world <= camera + 664; world += 32) {
      const viewX = world - camera;
      const y = floor(world);
      const offset = floor(world + 32) - y;
      if (world >= gateX + 52) continue;
      rect(viewX + 2, y + 36, 10, 360 - y, '#29505f');
      rect(viewX + 4, y + 35, 4, 360 - y, '#68a9a2');
      ctx.save();
      ctx.translate(Math.round(viewX), Math.round(y));
      if (offset) ctx.transform(1, offset / 32, 0, 1, 0, 0);
      rect(0, 0, 32, 34, '#354c64');
      rect(0, 0, 32, 4, '#26253d');
      rect(0, 3, 32, 3, '#8ee3cf');
      rect(0, 29, 32, 4, '#67bfb1');
      const frame = 'conveyor_' + Math.floor((api.reducedMotion ? 0 : elapsed) / .11 + world / 32 + 2) % 3;
      g.sprite(WASTE, frame, 0, 2, 1);
      ctx.restore();
    }
  }

  function below(g, camera) {
    const { rect } = g;
    const x1 = launchStart - camera;
    const x2 = launchEnd - camera;
    const readyColor = ready() ? '#fff1ae' : '#ffc857';
    for (let px = 0; px <= x2 - x1; px += 8) {
      rect(Math.round(x1 + px), Math.round(floor(launchStart + px)) - 4, 6, 4, readyColor);
    }
    const warningY = floor(launchStart) - 55;
    if (x1 > -40 && x1 < 665) {
      rect(x1 - 3, warningY + 10, 4, 28, '#35495c');
      rect(x1 - 19, warningY - 11, 36, 24, '#3e4058');
      rect(x1 - 16, warningY - 8, 30, 18, readyColor);
      polygon(g.ctx, '#553d44', [[x1 - 10, warningY + 6], [x1 - 1, warningY - 5],
        [x1 + 8, warningY + 6], [x1 + 3, warningY + 6], [x1 - 1, warningY + 1], [x1 - 5, warningY + 6]]);
    }

    for (const [i, world] of scrapXs.entries()) {
      if (collected.has(i) || world - camera < -20 || world - camera > 660) continue;
      const y = floor(world) - 15;
      if (i > 0) spark(g, world - camera, y - 20, '#fff1ae', 1.5);
      centered(g, WASTE, scrapFrames[i], world - camera, y, 1.15);
    }
    const bin = wrapperEnd + 44 - camera;
    centered(g, WASTE, 'packing_bin', bin, 326, 1.5);
    if (!wrapperCleared) {
      for (const world of [wrapperStart + 7, wrapperMid + 3, wrapperEnd - 7]) {
        centered(g, WASTE, 'wrapper_obstacle', world - camera, floor(world) - 12, 1.15);
      }
      spark(g, wrapperMid - camera, floor(wrapperMid) - 39, '#fff1ae', 2);
    }
    if (wrapperEffect > 0) {
      const flight = 1 - wrapperEffect / .54;
      centered(g, WASTE, 'wrapper_obstacle', lerp(wrapperMid - camera, bin, flight),
        lerp(floor(wrapperMid) - 25, 312, flight * flight), 1);
    }

    g.sprite(WASTE, open ? 'plate_down' : 'plate_up', switchX - camera - 42, floor(switchX) - 22, [1.32, 1]);
    centered(g, WASTE, open ? 'gate_open' : 'gate_closed', gateX - camera + 12, floor(gateX) - 55, 1.45);
    if (open) centered(g, WASTE, 'clear_signal', gateX - camera + 13, 166, 1.35);
  }

  function draw(g) {
    const { rect } = g;
    const camera = clamp(x - scrollAnchor, 0, gateX - 446);
    factoryBackdrop(g, camera);
    conveyor(g, camera);
    below(g, camera);
    const feet = jump ? jump.y : floor(x);
    const ground = floor(x);
    const viewX = x - camera;
    const mass = collected.size >= requiredScraps ? 'large' : collected.size >= 1 ? 'mid' : 'small';
    const index = holding || jump ? Math.floor(elapsed * 13) % 4 : Math.floor(elapsed * 4) % 2;
    const scale = mass === 'large' ? 1.5 : mass === 'mid' ? 1.35 : 1.24;
    if (!failure || api.reducedMotion || Math.floor(failure.time * 14) % 2) {
      const radius = mass === 'large' ? 25 : mass === 'mid' ? 19 : 14;
      rect(viewX - radius, ground + 1, radius * 2, 3, 'rgba(32,29,48,.46)');
      if (holding && x > rampStartX) {
        for (let i = 0; i < 4; i++) {
          rect(viewX - 43 - i * 8, feet - 28 + i * 6, 8 + i * 3, 2, '#f8e9b4');
        }
      }
      centered(g, WASTE, 'scrap_' + mass + '_roll_' + index, viewX, feet - radius, scale);
    }
    if (ready()) {
      for (let i = 0; i < 3; i++) spark(g, viewX + 23 + i * 9, feet - 58 + i * 7, '#ffe28d', 2);
    }
    if (failure) {
      rect(viewX - 3, feet - 70, 6, 13, '#ffcf75');
      rect(viewX - 3, feet - 53, 6, 6, '#ffcf75');
    }
  }

  api.action('굴리기 · 점프', '누른 채 모으고 점프 표시에서 손을 떼세요');
  api.setMeter(0);
  report();

  return {
    draw,
    finishSeconds: .85,
    outcome(g, time) {
      draw(g);
      for (let i = 0; i < 5; i++) {
        spark(g, 421 + (i % 3) * 19 + Math.round(time * 20), 169 + i * 15 - Math.round(time * 46),
          i % 2 ? '#ffdb62' : '#e8ffb8', 2);
      }
    },
    press() { if (!failure) holding = true; },
    release() {
      if (!holding) return;
      holding = false;
      if (ready()) jump = { y: floor(x), vy: -launchRise, vx: speed };
    },
    cancel() { holding = false; },
    update(dt) {
      elapsed += dt;
      wrapperEffect = Math.max(0, wrapperEffect - dt);
      if (failure) {
        failure.time -= dt;
        if (failure.time <= 0) {
          const nextScrap = scrapXs.find((_, i) => !collected.has(i));
          x = nextScrap === undefined ? checkpointX : Math.min(checkpointX, nextScrap - 25);
          speed = 105;
          wrapperCleared = false;
          wrapperEffect = 0;
          open = false;
          failure = null;
          report();
        }
        return;
      }
      const previous = x;
      if (jump) {
        x += jump.vx * dt;
        jump.y += jump.vy * dt + fallGravity * dt * dt / 2;
        jump.vy += fallGravity * dt;
        if (jump.vy > 0 && jump.y >= floor(x)) {
          speed = Math.min(jump.vx, 175);
          jump = null;
        }
      } else {
        if (holding && x >= rampStartX && x <= launchEnd) speed = Math.min(312, speed + 450 * dt);
        else {
          const cruise = holding ? 132 : 105;
          speed = lerp(speed, cruise, Math.min(1, dt * 4));
        }
        x += speed * dt;
      }

      for (const [i, world] of scrapXs.entries()) {
        if (collected.has(i) || jump || (!holding && i !== 0) || previous > world + 12 || x < world - 12) continue;
        collected.add(i);
        api.setMeter(Math.min(1, collected.size / requiredScraps));
      }
      if (!wrapperCleared && x >= wrapperStart && x <= wrapperEnd) {
        if (!jump || floor(x) - jump.y < 22) {
          retry('포장지에 닿았어요 · 점프 표시에서 손을 떼세요');
          return;
        }
      }
      if (!wrapperCleared && x > wrapperEnd) {
        wrapperCleared = true;
        wrapperEffect = .54;
      }
      if (!open && x >= switchX - plateRadius && x <= switchX + plateRadius && !jump) {
        if (collected.size < requiredScraps) {
          retry('발판이 가벼워요 · 잔반 ' + requiredScraps + '개를 붙여 보세요');
          return;
        }
        open = true;
      }
      report();
      if (open && x >= exitX) api.finish();
    },
  };
}

export function createEndings(api, id, data) {
  return id === 'body' ? body(api, data) : waste(api, data);
}

const stories = {
  body: [
    '감자 속 전분이 소화되기 시작해요.',
    '전분이 잘게 분해되면서 포도당이 만들어져요.',
    '포도당은 소장에서 흡수돼요.',
    '혈액을 타고 이동해 근육세포에 닿아요.',
  ],
  waste: [
    '반납대에서 남은 음식과 빈 우유팩을 따로 모아요.',
    '잔반통을 비우고 수거차에 실어요.',
    '수거차가 남은 음식을 처리 시설로 옮겨요.',
  ],
};

function storyBase(g, bodyStory) {
  const { rect, palette } = g;
  const base = bodyStory ? palette.deep : palette.shadow;
  const shadow = bodyStory ? palette.violet : palette.turquoise;
  rect(0, 0, 640, 360, base);
  for (let y = 12; y < 360; y += 22) {
    for (let x = (y % 44 ? 8 : 20); x < 640; x += 24) rect(x, y, 2, 2, shadow);
  }
  rect(0, 72, 640, 216, shadow);
  rect(0, 80, 640, 200, base);
  rect(0, 273, 640, 5, shadow);
}

function storyPanels(g, index, count, accent) {
  const gap = count === 4 ? 18 : 23;
  const width = count === 4 ? 124 : 155;
  const centers = [];
  const firstX = (640 - (count * width + (count - 1) * gap)) / 2;
  for (let i = 0; i < count; i++) {
    const x = firstX + i * (width + gap);
    g.rect(x + 4, 122, width, 132, '#251c32');
    g.rect(x, 116, width, 132, i === index ? accent : '#86617c');
    g.rect(x + 4, 120, width - 8, 124, '#382b44');
    g.rect(x + 4, 236, width - 8, 8, i === index ? accent : '#66516e');
    if (i < count - 1) {
      const marker = x + width + Math.floor(gap / 2);
      g.rect(marker - 5, 177, 9, 3, accent);
      g.rect(marker, 173, 3, 4, accent);
      g.rect(marker, 180, 3, 4, accent);
      g.rect(marker + 3, 176, 3, 5, accent);
    }
    centers.push(x + width / 2);
  }
  return centers;
}

function bodyStory(g, index, progress) {
  storyBase(g, true);
  const [first, second, third, fourth] = storyPanels(g, index, 4, '#ffcc81');
  const bounce = Math.round(4 * Math.sin(progress * Math.PI));
  centered(g, COMMON, 'table_spoon', first + 10, 190, 1.4);
  centered(g, '06-tray-jump', 'spiral_idle', first - 22, 173 - (index === 0 ? bounce : 0), 1.75);
  for (let i = 0; i < 3; i++) spark(g, first + 17 + i * 7, 153 - i % 2 * 5, '#ffcc81', 1);
  centered(g, BODY, 'glucose_idle', second, 176 - (index === 1 ? bounce : 0), 2.15);
  for (let i = 0; i < 4; i++) spark(g, second - 34 + i * 22, 206 - i % 2 * 7, '#ffcc81', 2);

  for (let line = 0; line < 3; line++) {
    for (let i = 0; i < 8; i++) {
      const y = 149 + line * 16 + (i % 4 === 0 || i % 4 === 3 ? 0 : 5);
      g.rect(third - 40 + i * 10, y, 10, 7, line === 1 ? '#d96c8e' : '#a34f76');
    }
  }
  const down = index === 2 ? 17 * progress : 0;
  centered(g, BODY, 'glucose_parcel_0', third, 194 + down, 1.25);
  centered(g, BODY, 'red_blood_cell', fourth - 25, 201, 1.35);
  centered(g, BODY, 'muscle_wait', fourth + 15, 168, 1.3);
  centered(g, BODY, 'glucose_parcel_1', fourth - 25 + (index === 3 ? progress * 14 : 0), 170, 1.20);
}

function wasteStory(g, index, progress) {
  storyBase(g, false);
  const [first, second, third] = storyPanels(g, index, 3, '#94e3c1');
  centered(g, '05-serve', 'tray_filled', first - 3, 156, 1.55);
  g.rect(first - 49, 204, 41, 6, '#83cbb9');
  g.rect(first + 9, 204, 41, 6, '#8bb8dd');
  centered(g, COMMON, 'food_scrap_bin', first - 28, 198, 1.24);
  centered(g, WASTE, 'packing_bin', first + 30, 198, 1.24);
  centered(g, COMMON, 'milk_carton_flat', first + 32, 179, 1.1);
  centered(g, WASTE, 'residue_rice', first - 28, 171 + (index === 0 ? progress * 12 : 0), .9);

  const movement = index === 1 ? Math.round(progress * 12) : 0;
  centered(g, '03-truck', 'truck_map_side', second + movement, 197, 3.2);
  centered(g, COMMON, 'food_scrap_bin', second - 36 + movement, 165, 1.35);
  g.rect(second - 60, 217, 110, 3, '#6d8294');
  for (let i = 0; i < 3; i++) g.rect(second - 49 + i * 36, 224, 14, 2, '#a1d9cc');

  centered(g, WASTE, 'digester_tank', third - 17, 180, 1.19);
  centered(g, WASTE, 'gate_open', third + 37, 189, .89);
  const vaporFrame = 'steam_' + Math.floor(progress * 3) % 3;
  if (index === 2) centered(g, COMMON, vaporFrame, third - 9, 137, .9);
}

export function endingStory(id) {
  const lines = stories[id];
  const beat = 1.1;
  const getIndex = time => Math.min(lines.length - 1, Math.floor(time / beat));
  return {
    duration: lines.length * beat,
    caption: time => lines[getIndex(time)],
    draw(g, time) {
      const index = getIndex(time);
      const progress = clamp(time / beat - index, 0, 1);
      if (id === 'body') bodyStory(g, index, progress);
      else wasteStory(g, index, progress);
    },
  };
}
