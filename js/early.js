const W = 640;
const H = 360;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

function spriteAt(g, sheet, key, x, y, scale = 1, attachment = 'origin') {
  const frame = g.frame(sheet, key);
  const anchor = attachment === 'origin' ? frame.origin : frame.points[attachment];
  g.sprite(sheet, key, x - anchor.x * scale, y - anchor.y * scale, scale);
}

function polygon(g, color, points) {
  const { ctx } = g;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function tileArea(g, sheet, frame, y, bottom, scale = 1) {
  const size = 32 * scale;
  for (let row = y; row < bottom; row += size) {
    for (let col = 0; col < W; col += size) g.sprite(sheet, frame, col, row, scale);
  }
}

function pixelCloud(g, x, y, scale = 1) {
  g.rect(x, y + 13 * scale, 54 * scale, 8 * scale, '#b9dfdc');
  g.rect(x + 7 * scale, y + 8 * scale, 39 * scale, 10 * scale, '#eff4de');
  g.rect(x + 19 * scale, y, 19 * scale, 14 * scale, '#eff4de');
  g.rect(x + 28 * scale, y + 4 * scale, 14 * scale, 13 * scale, '#eff4de');
  g.rect(x + 2 * scale, y + 12 * scale, 54 * scale, 6 * scale, '#eff4de');
}

function hills(g, horizon, above = '#a1d9e0') {
  const p = g.palette;
  g.rect(0, 0, W, H, above);
  g.rect(0, 0, W, 31, '#88c8dc');
  g.rect(0, 31, W, 2, '#8cd0e0');
  pixelCloud(g, 35, 23);
  pixelCloud(g, 152, 64, 0.65);
  pixelCloud(g, 406, 22, 1.2);
  pixelCloud(g, 548, 69, 0.7);
  polygon(g, '#78a9a2', [[0,horizon-22],[43,horizon-49],[70,horizon-42],[139,horizon-83],
    [206,horizon-46],[234,horizon-57],[293,horizon-32],[352,horizon-63],[409,horizon-39],
    [461,horizon-71],[510,horizon-55],[570,horizon-81],[640,horizon-39],[640,horizon],[0,horizon]]);
  polygon(g, '#5f8d7c', [[0,horizon-23],[59,horizon-31],[112,horizon-22],[156,horizon-45],
    [217,horizon-29],[270,horizon-38],[316,horizon-59],[373,horizon-37],[424,horizon-45],
    [472,horizon-25],[524,horizon-40],[576,horizon-30],[640,horizon-49],[640,horizon],[0,horizon]]);
  g.rect(0, horizon - 3, W, 7, p.pine);
  for (let i = 0; i < 25; i++) {
    const x = i * 28 + i % 3 * 3;
    g.rect(x, horizon - 9 - i % 3, 11, 10, p.pine);
    g.rect(x + 2, horizon - 12 - i % 3, 8, 8, '#63925b');
  }
}

function drawCraneBackdrop(g) {
  const p = g.palette;
  const sheet = '01-crane';
  hills(g, 175);
  g.rect(0, 174, W, 57, '#a4c46d');
  g.rect(0, 176, W, 8, '#bfd381');
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 30; col++) {
      const x = col * 24 + row * 6;
      const y = 177 + row * 12 + (col % 4 === 1 ? 2 : 0);
      g.rect(x, y + 6, 20, 5, '#a4764b');
      g.rect(x + 7, y + 1, 3, 9, p.pine);
      g.rect(x + 2, y, 6, 5, p.green);
      g.rect(x + 9, y - 2, 6, 5, '#729953');
    }
  }
  spriteAt(g, sheet, 'farm_shed', 96, 145, 1.6);
  spriteAt(g, sheet, 'farm_shed', 501, 155, 0.78);
  g.rect(133, 168, 44, 7, '#6e635c');
  g.rect(141, 153, 43, 16, '#c8ddd7');
  g.rect(149, 147, 28, 9, '#dbe9db');
  for (let x = 146; x < 180; x += 9) g.rect(x, 152, 2, 18, '#a3bbb5');
  tileArea(g, sheet, 'soil_tile', 229, H);
  g.rect(0, 295, W, 65, '#ad684a');
  for (let col = 0; col < 31; col++) {
    const x = col * 22;
    g.rect(x, 223 + col % 3 * 2, 16, 7, p.pine);
    g.rect(x + 4, 230 + (col * 5) % 14, 17, 5, '#c58258');
    g.rect(x + 6, 311 + (col * 7) % 44, 5 + col % 7, 3, '#895444');
    g.rect(x - 2, 309 + (col * 13) % 44, 4, 2, '#cc8e5d');
  }
  for (let x = 17; x < W; x += 65) {
    g.rect(x, 294, 35, 2, '#714438');
    g.rect(x + 17, 289, 25, 3, '#88533e');
  }
  g.rect(0, 0, W, 42, 'rgba(63, 73, 98, 0.12)');
  for (let x = 0; x < W; x += 32) g.sprite(sheet, 'rail_tile', x, 27);
  for (let x = 46; x < W; x += 128) {
    g.rect(x - 4, 31, 11, 24, p.ink);
    g.rect(x - 2, 33, 7, 20, p.slate);
    g.rect(x - 1, 36, 2, 3, p.lightMetal);
    g.rect(x - 1, 48, 2, 3, p.lightMetal);
  }
}

function crane(api, data) {
  const sheet = data.art;
  const clawScale = 1.24;
  const cropY = 268;
  const homeY = 134;
  const crateX = 563;
  const crateY = 272;
  const targetY = cropY - 11 * clawScale;
  let x = data.railStartX;
  let y = homeY;
  let phase = 'ready';
  let age = 0;
  let elapsed = 0;
  let held = false;
  let success = false;
  let missX = x;
  api.status('얼굴 있는 감자를 집어 상자에 담아요.');
  api.action?.('집게 움직이기');

  function draw(g, ending = null) {
    drawCraneBackdrop(g);
    const p = g.palette;
    for (let i = 0; i < data.cropCount; i++) {
      if (success && i === data.heroIndex) continue;
      const crop = data.cropXs[i];
      g.rect(crop - 22, cropY + 9, 44, 9, '#714639');
      g.rect(crop - 17, cropY + 17, 33, 3, '#80503b');
      const key = i === data.heroIndex
        ? (elapsed % 4.4 > 4.26 ? 'hero_blink' : 'hero_idle')
        : 'plain_potato_' + i % 3;
      spriteAt(g, sheet, key, crop, cropY, 1.45);
    }
    g.rect(crateX - 46, crateY + 15, 91, 10, '#7a5141');
    spriteAt(g, sheet, 'crate_open', crateX, crateY, 1.5);

    let clawY = y;
    let heroX = x;
    let heroY = cropY;
    let heroKey = 'hero_idle';
    if (ending !== null) {
      if (ending < 0.42) {
        clawY = mix(targetY, homeY, smooth(ending / 0.42));
        heroY = clawY + 11 * clawScale;
      } else {
        clawY = homeY;
        const flight = clamp((ending - 0.42) / 0.76, 0, 1);
        heroX = mix(x, crateX, flight);
        heroY = mix(homeY + 11 * clawScale, crateY - 16, flight);
        heroY -= 45 * 4 * flight * (1 - flight);
        heroKey = flight < 1 ? 'hero_spin_' + Math.floor((ending - 0.42) / 0.095) % 4 : 'hero_smile';
      }
    }
    if (phase === 'ready') {
      const guide = held ? p.milk : '#fff2a5';
      for (let yy = clawY + 20; yy < cropY - 17; yy += 10) g.rect(x - 1, yy, 2, 5, guide);
      spriteAt(g, sheet, 'guide_arrow', x, cropY - 38, 0.74);
    }
    if (phase === 'miss' && age < 0.23) {
      const index = Math.min(2, Math.floor(age / 0.078));
      spriteAt(g, sheet, 'dirt_puff_' + index, missX + 15, cropY - 4, 1.15);
    }
    const clawKey = phase === 'miss' || (success && ending < 0.42) ? 'claw_closed' : 'claw_open';
    const cableEdge = g.frame(sheet, clawKey).points.cable.y;
    const cableBottom = clawY + (cableEdge - g.frame(sheet, clawKey).origin.y) * clawScale;
    g.ctx.save();
    g.ctx.beginPath();
    g.ctx.rect(Math.round(x - 5), 47, 10, Math.max(0, Math.round(cableBottom - 47)));
    g.ctx.clip();
    for (let yy = 47; yy < cableBottom; yy += 32) g.sprite(sheet, 'cable_tile', x - 16, yy);
    g.ctx.restore();
    spriteAt(g, sheet, 'carriage', x, 43, 1.4);
    if (ending !== null && ending < 0.42) spriteAt(g, sheet, heroKey, heroX, heroY, 1.4);
    spriteAt(g, sheet, clawKey, x, clawY, clawScale);
    if (ending !== null && ending >= 0.42) spriteAt(g, sheet, heroKey, heroX, heroY, 1.4);
  }

  return {
    draw,
    finishSeconds: 1.43,
    outcome: draw,
    press() {
      if (phase === 'ready') held = true;
    },
    release() {
      if (phase !== 'ready' || !held) return;
      held = false;
      phase = 'drop';
      age = 0;
    },
    cancel() { held = false; },
    update(dt) {
      elapsed += dt;
      age += dt;
      if (phase === 'ready') {
        if (held) x = Math.min(data.railEndX, x + data.holdSpeed * dt);
      } else if (phase === 'drop') {
        y = mix(homeY, targetY, smooth(clamp(age / 0.32, 0, 1)));
        if (age < 0.32) return;
        const nearest = data.cropXs.reduce((best, crop, index, all) =>
          Math.abs(crop - x) < Math.abs(all[best] - x) ? index : best, 0);
        if (nearest === data.heroIndex && Math.abs(x - data.cropXs[nearest]) <= data.grabTolerance) {
          success = true;
          api.status('주인공 감자를 건졌어요!');
          api.finish();
          return;
        }
        missX = x;
        phase = 'miss';
        age = 0;
        api.status('집게가 돌아오면 얼굴 있는 감자를 다시 노려요.');
      } else if (phase === 'miss') {
        y = mix(targetY, homeY, smooth(clamp((age - 0.18) / 0.29, 0, 1)));
        x = mix(missX, data.railStartX, smooth(clamp((age - 0.4) / 0.3, 0, 1)));
        if (age >= 0.7) {
          phase = 'ready';
          api.status('얼굴 있는 감자를 집어 상자에 담아요.');
        }
      }
    }
  };
}

function installBoardStyles() {
  if (document.getElementById('early-board-styles')) return;
  const style = document.createElement('style');
  style.id = 'early-board-styles';
  style.textContent = `
    .early-road-board,.early-sort-board{position:absolute;display:grid;pointer-events:auto;touch-action:none}
    .early-road-board{width:clamp(224px,65%,405px);left:50%;top:50%;
      transform:translate(-50%,-50%);aspect-ratio:5/4;grid-template-columns:repeat(5,1fr);
      grid-template-rows:repeat(4,1fr)}
    .board-overlay .early-road-label{position:absolute;transform:translateX(-50%);
      display:block;pointer-events:none;border:1px solid #5c4252;border-radius:2px;
      background:#fff1d2;color:#301c35;padding:1px 2px;
      font-size:clamp(9px,2.7vw,13px);font-weight:900;line-height:1.25;white-space:nowrap}
    .early-road-tile,.early-sort-slot{appearance:none;border:0;margin:0;padding:0;
      border-radius:0;background:transparent;color:inherit;display:block;min-width:0;
      cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}
    .early-road-tile:focus-visible,.early-sort-slot:focus-visible{outline:3px solid #fff1a3;
      outline-offset:-4px;box-shadow:inset 0 0 0 5px #472e43;z-index:1}
    .early-sort-board{left:8px;right:8px;max-width:760px;margin-inline:auto;top:64%;
      transform:translateY(-50%);grid-template-columns:repeat(4,minmax(132px,1fr));gap:10px}
    .early-sort-board.early-sort-compact{grid-template-columns:repeat(2,minmax(132px,1fr));
      top:61%;gap:20px 10px}
    .early-sort-box{display:grid;grid-template-columns:repeat(3,minmax(44px,1fr))}
    .early-sort-slot{min-width:44px;height:clamp(44px,8vw,62px);cursor:grab}
    .early-sort-slot[data-empty="true"]{cursor:pointer}
    .early-sort-slot:disabled{cursor:default}
  `;
  document.head.append(style);
}

function element(tag, className, parent) {
  const node = document.createElement(tag);
  node.className = className;
  parent.append(node);
  return node;
}

function boxGeometry(overlay, node, previous) {
  const outer = overlay.getBoundingClientRect();
  const inner = node.getBoundingClientRect();
  if (!outer.width || !outer.height || !inner.width || !inner.height) return previous;
  return {
    x: (inner.left - outer.left) * W / outer.width,
    y: (inner.top - outer.top) * H / outer.height,
    width: inner.width * W / outer.width,
    height: inner.height * H / outer.height
  };
}

function drawMap(g) {
  const p = g.palette;
  g.rect(0, 0, W, H, '#91b86c');
  polygon(g, '#739d65', [[0,53],[58,17],[126,42],[164,23],[245,48],[305,6],
    [397,20],[449,46],[521,11],[582,36],[640,5],[640,0],[0,0]]);
  polygon(g, '#a8c579', [[0,92],[81,53],[133,49],[172,92],[179,178],[124,207],[0,212]]);
  polygon(g, '#a9c37b', [[640,67],[584,48],[514,63],[489,143],[522,207],[640,211]]);
  polygon(g, '#bab173', [[0,277],[74,252],[146,265],[175,360],[0,360]]);
  polygon(g, '#b2bf6b', [[640,251],[553,273],[529,314],[527,360],[640,360]]);
  g.rect(0, 237, W, 14, '#ab9672');
  g.rect(0, 235, W, 3, '#d4b68a');
  for (let x = 1; x < W; x += 17) {
    g.rect(x, 242, 13, 2, '#817e62');
    g.rect(x + 8, 246, 14, 3, '#c4ad83');
  }
  for (let i = 0; i < 62; i++) {
    const x = 12 + (i * 109) % 621;
    const y = 22 + (i * 61) % 328;
    g.rect(x, y, 8, 3, '#759e61');
    g.rect(x + 2, y - 2, 3, 4, '#bed185');
  }
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      g.rect(col * 13 + 6 + row * 6, 294 + row * 14, 5, 9, '#d8bd61');
      g.rect(630 - col * 13 - row * 8, 277 + row * 16, 5, 7, p.pine);
      g.rect(627 - col * 13 - row * 8, 275 + row * 16, 6, 4, p.grass);
    }
  }
}

function roads(api, data) {
  const sheet = data.art;
  const turns = data.initialTurns.map(row => row.slice());
  const directions = [
    { side: 'N', opposite: 'S', dr: -1, dc: 0 },
    { side: 'E', opposite: 'W', dr: 0, dc: 1 },
    { side: 'S', opposite: 'N', dr: 1, dc: 0 },
    { side: 'W', opposite: 'E', dr: 0, dc: -1 }
  ];
  const shapeNames = { I: 'straight', C: 'corner', T: 'tee' };
  const description = { I: '직선', C: '굽은 길', T: '세 갈래 길' };
  const keyAt = (r, c) => r * data.cols + c;
  const startKey = keyAt(data.start.row, data.start.col);
  const goalKey = keyAt(data.goal.row, data.goal.col);
  const buttons = [];
  let overlay;
  let board;
  let labels;
  let layout = { x: 142, y: 16, width: 356, height: 328 };
  let pulse = null;
  let done = false;
  api.status('농장에서 미향중까지 길을 이어요.');

  function mask(row, col) {
    const rotation = turns[row][col];
    const base = data.baseMasks[data.types[row][col]];
    return ((base << rotation) | (base >>> (4 - rotation))) & 15;
  }

  function mapConnections() {
    const parents = new Map();
    const links = new Map();
    if (!(mask(data.start.row, data.start.col) & data.bits[data.start.side])) return { parents, links };
    const queue = [startKey];
    parents.set(startKey, null);
    for (let index = 0; index < queue.length; index++) {
      const key = queue[index];
      const row = Math.floor(key / data.cols);
      const col = key % data.cols;
      const sides = [];
      for (const dir of directions) {
        const nextRow = row + dir.dr;
        const nextCol = col + dir.dc;
        if (!(mask(row, col) & data.bits[dir.side])) continue;
        if (nextRow < 0 || nextRow >= data.rows || nextCol < 0 || nextCol >= data.cols) {
          if ((key === startKey && dir.side === data.start.side) ||
              (key === goalKey && dir.side === data.goal.side)) sides.push(dir);
          continue;
        }
        if (!(mask(nextRow, nextCol) & data.bits[dir.opposite])) continue;
        sides.push(dir);
        const next = keyAt(nextRow, nextCol);
        if (parents.has(next)) continue;
        parents.set(next, key);
        queue.push(next);
      }
      links.set(key, sides);
    }
    return { parents, links };
  }
  let { parents, links } = mapConnections();
  let path = [];

  function label(row, col) {
    return (row + 1) + '행 ' + (col + 1) + '열, ' + description[data.types[row][col]] +
      ', 방향 ' + (turns[row][col] + 1) + ' / 4';
  }

  function rotate(row, col) {
    if (done) return;
    const before = turns[row][col];
    turns[row][col] = (before + 1) % 4;
    pulse = { row, col, before, age: 0 };
    buttons[keyAt(row, col)].setAttribute('aria-label', label(row, col));
    ({ parents, links } = mapConnections());
    if (!parents.has(goalKey) || !(mask(data.goal.row, data.goal.col) & data.bits[data.goal.side])) return;
    for (let key = goalKey; key !== null; key = parents.get(key)) path.unshift(key);
    done = true;
    api.status('길이 이어졌어요. 미향중으로 출발!');
    api.finish();
  }

  function placeLabel(label, x, y) {
    const left = (Math.round(x / W * 10000) / 100) + '%';
    const top = (Math.round(y / H * 10000) / 100) + '%';
    if (label.style.left !== left) label.style.left = left;
    if (label.style.top !== top) label.style.top = top;
  }

  function draw(g, outcome = null) {
    drawMap(g);
    if (overlay && board) layout = boxGeometry(overlay, board, layout);
    const p = g.palette;
    const tileW = layout.width / data.cols;
    const tileH = layout.height / data.rows;
    const center = key => [layout.x + (key % data.cols + 0.5) * tileW,
      layout.y + (Math.floor(key / data.cols) + 0.5) * tileH];
    const farmX = layout.x / 2;
    const schoolX = (layout.x + layout.width + W) / 2;
    const farmY = center(startKey)[1];
    const schoolY = center(goalKey)[1];
    g.rect(farmX - 3, farmY - 8, layout.x - farmX + 5, 17, p.asphalt);
    g.rect(layout.x + layout.width - 3, schoolY - 8, schoolX - layout.x - layout.width + 7, 17, p.asphalt);
    const iconScale = Math.min(1.7, (layout.x - 8) / 64);
    spriteAt(g, sheet, 'map_farm', farmX, farmY - 12, iconScale);
    spriteAt(g, sheet, 'map_school', schoolX, schoolY - 13, iconScale);
    if (labels) {
      const below = 29 * iconScale - 4;
      placeLabel(labels.farm, farmX, farmY + below);
      placeLabel(labels.school, schoolX, schoolY + below);
    }
    g.rect(layout.x - 6, layout.y - 6, layout.width + 12, layout.height + 12, '#526d51');
    g.rect(layout.x - 3, layout.y - 3, layout.width + 6, layout.height + 6, p.ink);
    const tileScale = [tileW / 32, tileH / 32];
    for (let row = 0; row < data.rows; row++) {
      for (let col = 0; col < data.cols; col++) {
        const [x, y] = center(keyAt(row, col));
        const base = 'road_' + shapeNames[data.types[row][col]] + '_';
        const selected = pulse && pulse.row === row && pulse.col === col && pulse.age < 0.24;
        const rotationAge = selected && !api.reducedMotion ? pulse.age : 1;
        const left = x - tileW / 2;
        const top = y - tileH / 2;
        if (rotationAge < 0.13) {
          g.rect(left, top, tileW, tileH, p.grass);
          g.ctx.save();
          g.ctx.beginPath();
          g.ctx.rect(left, top, tileW, tileH);
          g.ctx.clip();
          g.ctx.translate(x, y);
          g.ctx.scale(tileScale[0], tileScale[1]);
          g.ctx.rotate(Math.PI * 0.5 * smooth(rotationAge / 0.13));
          g.sprite(sheet, base + pulse.before, -16, -16);
          g.ctx.restore();
        } else {
          g.sprite(sheet, base + turns[row][col], left, top, tileScale);
        }
        g.rect(left, top, tileW, 2, '#344536');
        g.rect(left, top, 2, tileH, '#344536');
        const connected = links.get(keyAt(row, col));
        if (connected) {
          const dotScale = Math.min(tileW, tileH) / 44;
          spriteAt(g, sheet, 'route_dot', x, y, dotScale);
          for (const dir of connected) {
            for (const step of [0.21, 0.42]) {
              spriteAt(g, sheet, 'route_dot', x + dir.dc * tileW * step, y + dir.dr * tileH * step, dotScale);
            }
          }
        }
        if (selected && outcome === null) {
          g.sprite(sheet, 'tile_selected', left, top, tileScale);
          spriteAt(g, sheet, 'rotate_icon', x + tileW * 0.26, y - tileH * 0.25, 0.65);
        }
      }
    }
    if (outcome !== null && path.length) {
      const route = [[farmX, farmY], ...path.map(center), [schoolX, schoolY]];
      const index = clamp(outcome / 1.08, 0, 1) * (route.length - 1);
      const segment = Math.min(route.length - 2, Math.floor(index));
      const offset = index - segment;
      const from = route[segment];
      const to = route[segment + 1];
      spriteAt(g, sheet, 'map_truck', mix(from[0], to[0], offset), mix(from[1], to[1], offset), iconScale);
    } else {
      spriteAt(g, sheet, 'map_truck', farmX + iconScale * 8, farmY + iconScale * 8, iconScale * 0.9);
    }
  }

  return {
    draw,
    finishSeconds: 1.12,
    outcome: draw,
    update(dt) { if (pulse) pulse.age += dt; },
    mount(node) {
      overlay = node;
      installBoardStyles();
      board = element('div', 'early-road-board', node);
      labels = {
        farm: element('span', 'early-road-label', node),
        school: element('span', 'early-road-label', node)
      };
      labels.farm.textContent = '농장';
      labels.school.textContent = '미향중';
      board.setAttribute('role', 'group');
      board.setAttribute('aria-label', '배달길 5열 4행');
      for (let row = 0; row < data.rows; row++) {
        for (let col = 0; col < data.cols; col++) {
          const button = element('button', 'early-road-tile', board);
          button.type = 'button';
          button.dataset.row = row;
          button.dataset.col = col;
          button.setAttribute('aria-label', label(row, col));
          button.addEventListener('click', () => rotate(row, col));
          buttons.push(button);
        }
      }
    }
  };
}

function truck(api, data) {
  const sheet = data.art;
  const roadHalf = 0.235;
  const normalLateralSpeed = 0.30;
  const brakingSpeed = 0.43;
  const horizon = 110;
  const carY = 286;
  const curves = data.curves;
  const course = data.courseLength;
  let distance = 0;
  let position = curves[0][1];
  let lateral = 0;
  let held = false;
  let braking = 0;
  let age = 0;
  let complete = false;
  api.status('미향중 하역장까지 도로를 따라가요.');
  api.action?.('누르면 오른쪽으로', '떼면 왼쪽으로 움직여요 · 스페이스바');

  function centerAt(d) {
    const next = curves.findIndex(curve => curve[0] > d);
    if (next < 0) return curves[curves.length - 1][1];
    if (!next) return curves[0][1];
    const [fromD, fromX] = curves[next - 1];
    const [toD, toX] = curves[next];
    return mix(fromX, toX, smooth((d - fromD) / (toD - fromD)));
  }

  function draw(g) {
    const p = g.palette;
    const cameraX = position * 0.72;
    const baseDepth = (carY - horizon) / (H - horizon);
    function project(y) {
      const depth = Math.max(0.04, (y - horizon) / (H - horizon));
      const scale = 24 + 1220 * depth ** 1.7;
      const d = distance + 53 * (1 / depth - 1 / baseDepth);
      const x = W / 2 + (centerAt(d) - cameraX) * scale;
      return { d, x, scale, half: roadHalf * scale };
    }
    function heightAt(d) {
      const depth = 1 / ((d - distance) / 53 + 1 / baseDepth);
      return horizon + (H - horizon) * depth;
    }
    hills(g, horizon);
    const schoolY = heightAt(course + 23);
    const schoolProjection = project(schoolY);
    const schoolScale = 0.66 + clamp((distance - course + 360) / 360, 0, 1) * 0.85;
    g.rect(0, horizon + 4, W, H - horizon, '#a6b672');
    for (let y = 118; y < H; y += y >= 250 ? 39 : 23) {
      const scale = y < 174 ? 0.73 : y < 250 ? 1.15 : 1.65;
      const step = 32 * scale;
      const drift = Math.floor(cameraX * (-y / 13));
      for (let x = -step + drift % step; x < W; x += step) {
        g.sprite(sheet, 'paddy_tile', x, y, [scale, (y >= 250 ? 39 : 23) / 32]);
      }
    }
    for (let y = horizon + 2; y < H; y += 2) {
      const { d, x, half, scale } = project(y);
      const left = x - half;
      const right = x + half;
      const ditch = Math.max(2, scale * 0.048);
      const bank = Math.max(1, scale * 0.021);
      const edge = 1 + Math.floor(scale * 0.008);
      g.rect(left - ditch - bank - 2, y, ditch + bank, 2, '#3e777d');
      g.rect(left - ditch - 2, y, ditch, 2, '#74acaa');
      if (Math.floor(d / 5) % 4 === 0) g.rect(left - ditch, y, ditch * 0.33, 2, '#9fd1be');
      g.rect(left - bank, y, (right - left) + bank * 2, 2, '#c7af76');
      g.rect(left, y, right - left, 2, p.asphalt);
      g.rect(left, y, edge, 2, '#f1dcac');
      g.rect(right - edge, y, edge, 2, '#f1dcac');
      if (Math.floor(d / 17) % 2 === 0) {
        g.rect(x - edge * 0.26, y, Math.max(1, edge * 0.52), 2, '#afa7aa');
      }
      if (Math.floor(d / 2) % 11 === 0) {
        g.rect(x - half * 0.51, y, Math.max(1, edge * 0.29), 1, '#686277');
        g.rect(x + half * 0.33, y, Math.max(1, edge * 0.42), 1, '#686277');
      }
    }
    if (schoolY < carY + 5) {
      spriteAt(g, sheet, 'delivery_school', clamp(schoolProjection.x + schoolProjection.half * 0.25, 100, 540),
        schoolY - 22 * schoolScale, schoolScale);
    }
    for (const [index, curve] of curves.entries()) {
      if (!index || index === curves.length - 1 || curve[0] <= distance + 2 || curve[0] - distance > 280) continue;
      const y = heightAt(curve[0]);
      const { x, half } = project(y);
      const signScale = 0.42 + (y - horizon) / (H - horizon) * 1.3;
      const side = curve[1] > curves[index - 1][1] ? 1 : -1;
      spriteAt(g, sheet, side > 0 ? 'right_sign' : 'left_sign',
        x + side * (half + 12 * signScale), y - 10 * signScale, signScale);
    }
    const truckX = W / 2 + (position - cameraX) * project(carY).scale;
    const stance = braking ? 'brake' : Math.abs(lateral) < 0.055 ? 'neutral' : lateral > 0 ? 'right' : 'left';
    g.rect(truckX - 35, carY + 31, 70, 5, '#494355');
    if (braking || Math.abs(lateral) > 0.2) {
      spriteAt(g, sheet, 'tire_skid', truckX - Math.sign(lateral) * 14, carY + 36, 1.3);
      const dust = Math.floor(age * 9) % 3;
      spriteAt(g, sheet, 'tire_dust_' + dust, truckX + (held ? -42 : 40), carY + 29, 1.11);
    }
    spriteAt(g, sheet, 'truck_' + stance, truckX, carY, 1.8);
  }

  return {
    draw,
    finishSeconds: 1.16,
    outcome(g, t) {
      const p = g.palette;
      hills(g, 180);
      g.rect(0, 176, W, 98, '#82a164');
      g.rect(0, 267, W, 93, '#696c82');
      g.rect(0, 263, W, 9, '#c1b69b');
      for (let x = 0; x < W; x += 36) g.rect(x, 320, 23, 3, '#9c9aa4');
      spriteAt(g, sheet, 'delivery_school', 426, 198, 3.1);
      g.text('미향중', 424, 143, { size: 17, align: 'center', color: p.ink, weight: 900 });
      const x = mix(129, 242, smooth(clamp(t / 0.37, 0, 1)));
      spriteAt(g, sheet, 'truck_brake', x, 258, 2);
      if (t > 0.37) {
        const drop = smooth(clamp((t - 0.37) / 0.53, 0, 1));
        const boxX = mix(239, 329, drop);
        const boxY = mix(257, 290, drop) - 49 * drop * (1 - drop);
        spriteAt(g, '01-crane', 'crate_open', boxX, boxY, 1.2);
        spriteAt(g, '01-crane', 'hero_idle', boxX, boxY - 11, 0.98);
      }
    },
    press() { held = true; },
    release() { held = false; },
    cancel() { held = false; },
    update(dt) {
      if (complete) return;
      age += dt;
      distance = Math.min(course, distance + dt * data.normalSpeed * (braking ? brakingSpeed : 1));
      const center = centerAt(distance);
      if (braking) {
        lateral *= Math.exp(-9 * dt);
        position = mix(position, center, 1 - Math.exp(-7 * dt));
        braking = Math.max(0, braking - dt);
        if (!braking) api.status('미향중 하역장까지 도로를 따라가요.');
      } else {
        lateral = mix(lateral, normalLateralSpeed * (held ? 1 : -1), 1 - Math.exp(-7 * dt));
        position += lateral * dt;
        if (Math.abs(position - center) > roadHalf) {
          position = center + Math.sign(position - center) * roadHalf;
          braking = data.recoverySeconds;
          api.status('길 가장자리예요. 트럭을 도로 안으로 돌려요.');
        }
      }
      api.setMeter(distance / course);
      if (distance >= course) {
        complete = true;
        api.status('미향중 하역장에 도착했어요.');
        api.finish();
      }
    }
  };
}

function drawSortingDepot(g) {
  const p = g.palette;
  const sheet = '04-sort';
  g.rect(0, 0, W, H, '#d8cfbc');
  g.rect(0, 0, W, 8, '#626278');
  g.rect(0, 9, W, 8, '#eeead3');
  g.rect(0, 91, W, 113, '#b8b6b5');
  for (let y = 98; y < 221; y += 20) {
    g.rect(0, y, W, 1, '#9293a0');
    for (let x = y % 3 * 6 - 9; x < W; x += 22) g.rect(x, y, 1, 20, '#9fa1aa');
  }
  g.rect(0, 216, W, 9, '#787989');
  tileArea(g, sheet, 'loading_floor_tile', 226, H);
  g.rect(13, 5, 189, 177, p.ink);
  g.rect(22, 14, 171, 148, '#c6e1d7');
  g.rect(23, 74, 169, 89, '#9aaf78');
  g.rect(21, 125, 174, 39, p.slate);
  for (let i = 0; i < 14; i++) {
    const x = 24 + i * 12;
    g.rect(x, 86 + (i * 3) % 11, 12, 28, '#528159');
    g.rect(x + 3, 81 + (i * 2) % 12, 8, 14, '#719a62');
  }
  spriteAt(g, '03-truck', 'delivery_school', 142, 78, 1.27);
  spriteAt(g, sheet, 'loading_truck', 79, 122, 1.91);
  for (let y = 17; y < 168; y += 16) {
    g.rect(14, y, 5, 8, p.gold);
    g.rect(195, y, 5, 8, p.gold);
  }
  spriteAt(g, sheet, 'loading_door', 553, 100, 2.25);
  g.rect(511, 118, 104, 5, '#71667b');
  g.rect(509, 152, 108, 6, '#71667b');
  g.rect(535, 98, 47, 20, '#bb8c5d');
  g.rect(539, 100, 39, 3, p.card);
  g.rect(530, 130, 37, 22, '#58856a');
  g.rect(572, 132, 36, 19, '#bb8c5d');
  g.rect(244, 31, 149, 37, '#9b7763');
  g.rect(247, 34, 143, 31, p.milk);
  g.text('미향중 급식실', 318, 53, { size: 17, align: 'center', color: p.ink, weight: 900 });
}

function sort(api, data) {
  const sheet = data.art;
  const grid = data.boxes.map(box => box.slice());
  const locked = grid.map(() => false);
  const buttons = grid.map(() => []);
  const itemFrame = {
    potato: 'ingredient_potato', hero_potato: 'ingredient_hero',
    carrot: 'ingredient_carrot', onion: 'ingredient_onion'
  };
  const itemName = { potato: '감자', hero_potato: '감자', carrot: '당근', onion: '양파' };
  const kind = value => value === 'hero_potato' ? 'potato' : value;
  const cells = [];
  let overlay;
  let board;
  let selected = null;
  let gesture = null;
  let done = false;
  let geometry = [];
  api.status('재료를 끌거나 한 번씩 눌러 옮겨요.');

  function refreshButtons() {
    for (let b = 0; b < grid.length; b++) {
      for (let s = 0; s < grid[b].length; s++) {
        const button = buttons[b][s];
        const value = grid[b][s];
        const active = selected?.box === b && selected?.slot === s;
        button.disabled = locked[b] || done;
        button.dataset.empty = String(!value);
        button.setAttribute('aria-label', '상자 ' + (b + 1) + ', ' + (s + 1) + '번 칸, ' +
          (locked[b] ? '정리 완료, ' : '') + (value ? itemName[value] : '빈칸'));
        if (value) button.setAttribute('aria-pressed', String(active));
        else button.removeAttribute('aria-pressed');
      }
    }
  }

  function relocate(from, to) {
    if (!to || from.box === to.box || locked[from.box] || locked[to.box] ||
        !grid[from.box][from.slot] || grid[to.box][to.slot]) {
      api.status('다른 상자의 빈칸으로 옮겨요. 재료는 원래 칸에 있어요.');
      return;
    }
    const amount = grid[from.box][from.slot];
    grid[from.box][from.slot] = null;
    grid[to.box][to.slot] = amount;
    const completedKind = kind(amount);
    if (grid[to.box].length === data.boxCapacity && grid[to.box].every(value => kind(value) === completedKind)) {
      locked[to.box] = true;
    }
    const count = locked.filter(Boolean).length;
    api.setMeter(count / 3);
    if (count === 3) {
      done = true;
      api.status('세 상자의 재료를 모두 정리했어요.');
      api.finish();
    } else {
      api.status('정리한 상자 ' + count + ' / 3');
    }
  }

  function activate(cell) {
    if (!cell || done || locked[cell.box]) return;
    if (grid[cell.box][cell.slot]) {
      selected = selected?.box === cell.box && selected?.slot === cell.slot ? null : cell;
      if (selected) api.status(itemName[grid[cell.box][cell.slot]] + ' 옮기기. 다른 상자의 빈칸을 골라요.');
    } else if (selected) {
      const from = selected;
      selected = null;
      relocate(from, cell);
    }
    refreshButtons();
  }

  function cellOf(element) {
    const button = element?.closest('.early-sort-slot');
    return button && board.contains(button) ? { box: Number(button.dataset.box), slot: Number(button.dataset.slot) } : null;
  }

  function resize() {
    if (!board) return;
    board.classList.toggle('early-sort-compact', overlay.clientWidth < 620);
  }

  function cancel() {
    if (!gesture) return;
    const { pointerId } = gesture;
    gesture = null;
    if (board.hasPointerCapture(pointerId)) board.releasePointerCapture(pointerId);
  }

  function draw(g, outcome = null) {
    drawSortingDepot(g);
    const p = g.palette;
    resize();
    const defaultCoords = grid.map((_, box) => ({ x: box * 154 + 13, y: 201, width: 146, height: 61 }));
    geometry = cells.length ? cells.map((box, index) => boxGeometry(overlay, box, geometry[index] || defaultCoords[index])) : defaultCoords;
    const low = Math.min(...geometry.map(box => box.y));
    const high = Math.max(...geometry.map(box => box.y + box.height));
    const first = Math.min(...geometry.map(box => box.x));
    const last = Math.max(...geometry.map(box => box.x + box.width));
    const tableX = Math.max(0, first - 11);
    const tableW = Math.min(W, last + 11) - tableX;
    const tableTop = low - 18;
    const tableBottom = high + 12;
    g.ctx.save();
    g.ctx.beginPath();
    g.ctx.rect(tableX, tableTop, tableW, tableBottom - tableTop);
    g.ctx.clip();
    for (let y = tableTop; y < tableBottom; y += 32) {
      for (let x = tableX; x < tableX + tableW; x += 32) g.sprite(sheet, 'workbench_tile', x, y);
    }
    g.ctx.restore();
    g.rect(tableX, tableTop - 3, tableW, 5, '#ffe0a5');
    g.rect(tableX, tableBottom, tableW, 8, p.woodEdge);
    g.rect(tableX, tableBottom + 9, tableW, 4, p.ink);
    g.rect(tableX + 12, tableBottom + 13, 13, H - tableBottom, p.woodEdge);
    g.rect(tableX + tableW - 24, tableBottom + 13, 13, H - tableBottom, p.woodEdge);
    const frame = g.frame(sheet, 'sort_box_open');
    geometry.forEach((box, b) => {
      const slotW = box.width / grid[b].length;
      const y = box.y + box.height / 2;
      const sx = slotW / (frame.points.slot_1.x - frame.points.slot_0.x);
      const sy = Math.min(sx, box.height / 40);
      const left = box.x + slotW / 2 - frame.points.slot_0.x * sx;
      const top = y - frame.points.slot_0.y * sy;
      if (locked[b]) {
        g.sprite(sheet, 'sort_box_closed', left, top, [sx, sy]);
        spriteAt(g, sheet, 'sort_complete', box.x + box.width / 2, y, Math.min(1.5, sx * 0.93));
        return;
      }
      g.sprite(sheet, 'sort_box_open', left, top, [sx, sy]);
      const heldItem = gesture?.dragging ? gesture.cell : selected;
      for (let s = 0; s < grid[b].length; s++) {
        const value = grid[b][s];
        const point = frame.points['slot_' + s];
        const x = left + point.x * sx;
        const centerY = top + point.y * sy;
        const isHeld = heldItem?.box === b && heldItem?.slot === s;
        if ((!value && heldItem && heldItem.box !== b) || isHeld) {
          g.sprite(sheet, 'sort_slot_target', x - 15 * sx, centerY - 15 * sy, [sx * 0.95, sy * 0.95]);
        }
        if (value && !(isHeld && gesture?.dragging)) {
          g.sprite(sheet, itemFrame[value], x - 14 * sx, centerY - 14 * sy, [sx * 0.88, sy * 0.88]);
        }
      }
    });
    if (gesture?.dragging) {
      const bounds = overlay.getBoundingClientRect();
      const x = (gesture.x - bounds.left) * W / bounds.width;
      const y = (gesture.y - bounds.top) * H / bounds.height;
      const value = grid[gesture.cell.box][gesture.cell.slot];
      if (value) spriteAt(g, sheet, itemFrame[value], x, y - 15, 1.48);
    }
    if (outcome !== null) {
      const n = clamp(outcome / 0.5, 0, 1);
      const size = 24 + n * 6;
      g.rect(320 - size, 101 - size, size * 2, size * 2, 'rgba(65, 43, 55, 0.75)');
      spriteAt(g, sheet, 'sort_complete', 320, 101, 1.5);
    }
  }

  return {
    draw,
    finishSeconds: 0.63,
    outcome: draw,
    cancel,
    resize,
    mount(node) {
      overlay = node;
      installBoardStyles();
      board = element('div', 'early-sort-board', node);
      board.setAttribute('role', 'group');
      board.setAttribute('aria-label', '식재료 분류 상자');
      for (let b = 0; b < grid.length; b++) {
        const box = element('div', 'early-sort-box', board);
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', '상자 ' + (b + 1));
        cells.push(box);
        for (let s = 0; s < grid[b].length; s++) {
          const button = element('button', 'early-sort-slot', box);
          button.type = 'button';
          button.dataset.box = b;
          button.dataset.slot = s;
          buttons[b].push(button);
        }
      }
      resize();
      refreshButtons();
      board.addEventListener('click', event => {
        if (event.detail === 0) activate(cellOf(event.target));
      });
      board.addEventListener('pointerdown', event => {
        const cell = cellOf(event.target);
        if (!cell || gesture || done || !event.isPrimary || event.button !== 0 || locked[cell.box]) return;
        gesture = {
          pointerId: event.pointerId, cell, dragging: false, x: event.clientX, y: event.clientY,
          downX: event.clientX, downY: event.clientY
        };
        board.setPointerCapture(event.pointerId);
      });
      board.addEventListener('pointermove', event => {
        if (gesture?.pointerId !== event.pointerId) return;
        gesture.x = event.clientX;
        gesture.y = event.clientY;
        if (grid[gesture.cell.box][gesture.cell.slot] &&
            Math.hypot(gesture.x - gesture.downX, gesture.y - gesture.downY) > 7) gesture.dragging = true;
      });
      board.addEventListener('pointerup', event => {
        if (gesture?.pointerId !== event.pointerId) return;
        const from = gesture;
        const to = cellOf(document.elementFromPoint(event.clientX, event.clientY));
        gesture = null;
        if (from.dragging) {
          selected = null;
          relocate(from.cell, to);
          refreshButtons();
        } else if (to?.box === from.cell.box && to?.slot === from.cell.slot) {
          activate(from.cell);
        }
      });
      for (const type of ['pointercancel', 'lostpointercapture']) {
        board.addEventListener(type, event => {
          if (gesture?.pointerId === event.pointerId) cancel();
        });
      }
    }
  };
}

const stages = { crane, roads, truck, sort };

export function createEarly(api, id, data) {
  return stages[id](api, data);
}
