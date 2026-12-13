const ATLAS = 'serveTiming';
const TRAY = { x: 78, y: 145, width: 484, height: 130 };
const SLOTS = {
  rice: { x: 218, y: 236, w: 177, h: 44 },
  soup: { x: 436, y: 236, w: 174, h: 44 },
  potato: { x: 320, y: 182, w: 108, h: 32 },
};
const LADLE_WIDTH = 227;
const LADLE_HEIGHT = 105;
const LADLE_Y = 116;
const POUR_SECONDS = 0.57;
const LAND_SECONDS = 0.36;
const MISS_SECONDS = 0.45;
const START_POSITION = 0.09;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const lerp = (from, to, amount) => from + (to - from) * amount;

function drawPortion(g, food, x, y, width, height) {
  g.prop(ATLAS, food, x - width / 2, y - height / 2, width, height);
}

function drawTarget(g, slot, pouring) {
  const { ctx } = g;
  const width = slot.w + 8;
  const height = slot.h + 5;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(slot.x - width / 2, slot.y - height / 2, width, height, [12, 12, 8, 8]);
  ctx.fillStyle = pouring ? '#c6ffd647' : '#89dfb135';
  ctx.fill();
  ctx.strokeStyle = pouring ? '#e6ffca' : '#a7f5bd';
  ctx.lineWidth = 2.1;
  ctx.stroke();
  ctx.restore();
}

function drawLadle(g, food, slot, pour, reduced) {
  const { ctx } = g;
  const tipping = pour === null || reduced ? 0 : Math.sin(Math.PI * pour / POUR_SECONDS);
  const y = LADLE_Y + tipping * 7;
  ctx.save();
  ctx.translate(slot.x, y);
  ctx.rotate(tipping * -0.13);
  g.prop(ATLAS, 'ladle', -LADLE_WIDTH * .305, -LADLE_HEIGHT * .74, LADLE_WIDTH, LADLE_HEIGHT);
  if (pour === null || pour < .085 && !reduced) {
    drawPortion(g, food, -1, -6, 103, food === 'potato' ? 35 : 28);
  }
  ctx.restore();
  if (pour === null || pour < .085 || pour >= LAND_SECONDS || reduced) return;
  const drop = clamp((pour - .085) / (LAND_SECONDS - .085), 0, 1);
  const height = lerp(y - 6, slot.y, drop * drop);
  if (food === 'soup' && drop > .08) {
    g.rect(slot.x - 8, y + 6, 16, Math.max(0, height - y - 6), '#c87531');
    g.rect(slot.x - 3, y + 6, 5, Math.max(0, height - y - 6), '#ffbc68');
  }
  const width = lerp(101, slot.w * .77, drop);
  drawPortion(g, food, slot.x, height, width, lerp(28, slot.h * .8, drop));
}

export function createServe(api, data) {
  let roundIndex = 0;
  let sweep = data.sweepSeconds * START_POSITION;
  let pour = null;
  let miss = 0;

  const { rounds, sweepSeconds } = data;
  const cursor = () => 1 - Math.abs(1 - sweep / sweepSeconds);
  const setRoundLabel = () => {
    const { label } = rounds[roundIndex];
    api.action(`${label} 담기`, '');
    api.status(`${roundIndex + 1}/${rounds.length} · ${label}`);
  };
  setRoundLabel();

  function draw(g) {
    const complete = roundIndex === rounds.length;
    const round = rounds[Math.min(roundIndex, rounds.length - 1)];
    const slot = SLOTS[round.food];
    const landed = pour !== null && (pour >= LAND_SECONDS || api.reducedMotion);
    g.background(data.art);
    g.ctx.save();
    g.ctx.fillStyle = '#6d3c3156';
    g.ctx.beginPath();
    g.ctx.roundRect(TRAY.x + 5, TRAY.y + 8, TRAY.width - 5, TRAY.height, 25);
    g.ctx.fill();
    g.ctx.restore();
    g.prop(ATLAS, 'tray', TRAY.x, TRAY.y, TRAY.width, TRAY.height);

    for (let index = 0; index < roundIndex; index++) {
      const food = rounds[index].food;
      const filled = SLOTS[food];
      drawPortion(g, food, filled.x, filled.y, filled.w, filled.h);
    }
    if (!complete) {
      drawTarget(g, slot, pour !== null);
      if (landed) drawPortion(g, round.food, slot.x, slot.y, slot.w, slot.h);
      drawLadle(g, round.food, slot, pour, api.reducedMotion);
    }
    const feedback = complete || pour !== null ? 'hit' : miss > 0 ? 'miss' : '';
    api.serveGauge(cursor(), round.window, feedback);
  }

  return {
    draw,
    outcome: draw,
    finishSeconds: .66,
    update(dt) {
      if (roundIndex === rounds.length) return;
      if (pour === null) {
        sweep = (sweep + dt) % (sweepSeconds * 2);
        if (miss > 0) {
          miss = Math.max(0, miss - dt);
          if (miss === 0) setRoundLabel();
        }
        return;
      }
      pour += dt;
      if (pour < POUR_SECONDS) return;
      pour = null;
      roundIndex++;
      if (roundIndex === rounds.length) {
        api.status('한 끼 배식 완료!');
        api.finish();
      } else {
        sweep = sweepSeconds * START_POSITION;
        setRoundLabel();
      }
    },
    press() {
      if (pour !== null || roundIndex === rounds.length) return;
      const round = rounds[roundIndex];
      if (Math.abs(cursor() - .5) > round.window / 2) {
        miss = MISS_SECONDS;
        api.status('아깝다! 초록 칸에 들어올 때 다시 눌러요.');
        return;
      }
      miss = 0;
      pour = 0;
      api.status(`${round.label} 담는 중…`);
    }
  };
}
