const BEAT = 0.5;
const INTRO = 2;
const LENGTH = 18.65;
const HIT_WINDOW = 0.18;
const PERFECT_WINDOW = 0.085;
const TAU = Math.PI * 2;
const directions = [
  ['오른쪽', '→', '#ffe08d'], ['오른쪽 아래', '↘', '#bfe8a0'],
  ['아래', '↓', '#ffe08d'], ['왼쪽 아래', '↙', '#bfe8a0'],
  ['왼쪽', '←', '#ffe08d'], ['왼쪽 위', '↖', '#bfe8a0'],
  ['위', '↑', '#ffe08d'], ['오른쪽 위', '↗', '#bfe8a0'],
];

export const CHART = [
  [0, 0], [1, 4], [2, 6], [3, 2], [4, 0], [5, 2], [6, 4], [7, 6],
  [8, 7], [9, 3], [10, 5], [11, 1], [12, 6], [13, 0], [14, 5], [15, 2],
  [16, 1], [17, 4], [18, 7], [18.5, 2], [20, 5], [21, 0], [22, 3], [22.5, 6],
  [24, 0], [25, 7], [26, 4], [27, 3], [28, 6], [29, 5], [29.5, 1], [31, 0],
].map(([beat, direction]) => ({ time: INTRO + beat * BEAT, direction }));

const CLEAR_HITS = 20;
const keys = {
  ArrowRight: 0, KeyD: 0, Numpad6: 0,
  KeyC: 1, Numpad3: 1,
  ArrowDown: 2, KeyX: 2, Numpad2: 2,
  KeyZ: 3, Numpad1: 3,
  ArrowLeft: 4, KeyA: 4, Numpad4: 4,
  KeyQ: 5, Numpad7: 5,
  ArrowUp: 6, KeyW: 6, Numpad8: 6,
  KeyE: 7, Numpad9: 7,
};

const midpoint = [320, 178];
const anchors = directions.map((_, index) => {
  const angle = index * TAU / 8;
  return [Math.round(midpoint[0] + 174 * Math.cos(angle)), Math.round(midpoint[1] + 107 * Math.sin(angle))];
});

function circle(g, x, y, radius, color, lineWidth = 0) {
  const { ctx } = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  if (lineWidth) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = color;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function arrow(g, x, y, size, direction, color) {
  const { ctx } = g;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(direction * TAU / 8);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-9, -3.5);
  ctx.lineTo(1, -3.5);
  ctx.lineTo(1, -8.5);
  ctx.lineTo(12, 0);
  ctx.lineTo(1, 8.5);
  ctx.lineTo(1, 3.5);
  ctx.lineTo(-9, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function createTransport() {
  const audio = new Audio(new URL('../assets/sound/body-groove.mp3', import.meta.url));
  audio.preload = 'auto';
  audio.volume = 0.7;
  let playbackId = 0;
  let live = false;
  let audioActive = false;
  let offset = 0;
  let started = 0;

  function position() {
    if (!live) return offset;
    return audioActive ? audio.currentTime : offset + (performance.now() - started) / 1000;
  }

  function resume() {
    const id = ++playbackId;
    live = true;
    started = performance.now();
    audioActive = true;
    audio.play().catch(() => {
      if (id !== playbackId || !live) return;
      audioActive = false;
    });
  }

  function pause() {
    if (!live) return;
    offset = position();
    live = false;
    ++playbackId;
    audio.pause();
  }

  audio.addEventListener('error', () => {
    if (!live || !audioActive) return;
    offset = audio.currentTime;
    started = performance.now();
    audioActive = false;
  });

  return {
    position, resume, pause,
    start() {
      audio.currentTime = 0;
      offset = 0;
      resume();
    },
  };
}

export function createRhythm(api, data) {
  const beatTrack = createTransport();
  let mode = 'ready';
  let elapsed = 0;
  let next = 0;
  let hits = 0;
  let perfect = 0;
  let combo = 0;
  let bestCombo = 0;
  let feedback = null;
  let gesture = null;
  let countIn = 0;
  let notes = [];

  function start() {
    if (mode === 'running' || mode === 'complete') return;
    mode = 'running';
    elapsed = 0;
    next = 0;
    hits = 0;
    perfect = 0;
    combo = 0;
    bestCombo = 0;
    countIn = 0;
    feedback = null;
    notes = CHART.map(note => ({ ...note, judged: false }));
    api.rhythmMode(mode);
    api.status('음악에 맞춰 준비!');
    api.beginTiming();
    beatTrack.start();
  }

  function grade(note, direction, eventTime) {
    note.judged = true;
    if (!Number.isInteger(direction) || note.direction !== direction) {
      combo = 0;
      feedback = { text: direction === null ? '놓쳤어요' : '방향을 확인해요', kind: 'miss', at: elapsed };
    } else {
      const exact = Math.abs(note.time - eventTime) <= PERFECT_WINDOW;
      hits++;
      combo++;
      if (exact) perfect++;
      bestCombo = Math.max(bestCombo, combo);
      feedback = { text: exact ? '퍼펙트!' : '좋아요!', kind: exact ? 'perfect' : 'good', direction, at: elapsed };
    }
    while (notes[next]?.judged) next++;
  }

  function submit(direction) {
    if (mode !== 'running') return;
    elapsed = beatTrack.position();
    if (elapsed < INTRO - HIT_WINDOW) return;
    let closest = null;
    for (let i = next; i < notes.length && notes[i].time <= elapsed + HIT_WINDOW; i++) {
      const note = notes[i];
      if (note.judged || note.time < elapsed - HIT_WINDOW) continue;
      if (!closest || Math.abs(note.time - elapsed) < Math.abs(closest.time - elapsed)) closest = note;
    }
    if (closest) grade(closest, direction, elapsed);
    else feedback = { text: '박자에 맞춰요', kind: 'miss', at: elapsed };
  }

  function readSwipe(point) {
    if (!gesture || point.source !== 'canvas') return;
    const x = point.clientX - gesture.clientX;
    const y = point.clientY - gesture.clientY;
    if (x * x + y * y < 24 * 24) return;
    gesture = null;
    submit((Math.round(Math.atan2(y, x) / (TAU / 8)) + 8) % 8);
  }

  function draw(g, celebration = 0) {
    g.background(data.art, api.reducedMotion ? 0 : Math.sin(elapsed) * 5);
    g.rect(0, 0, 640, 360, '#3d244d80');
    g.rect(17, 13, 181, 40, '#3a283f');
    g.text('에너지  ' + hits + ' / ' + CHART.length, 29, 39, { size: 21, color: '#fff2cc' });
    const track = Math.min(1, elapsed / LENGTH);
    g.rect(17, 55, 181, 5, '#462d48');
    g.rect(17, 55, track * 181, 5, '#fbe195');
    if (combo > 1) g.text(combo + ' 콤보', 618, 39, { size: 21, align: 'right', color: '#fff0aa' });

    const active = notes[next];
    const future = mode === 'running' && active ? active.direction : -1;
    for (const [direction, [x, y]] of anchors.entries()) {
      const color = directions[direction][2];
      circle(g, x, y, 23, direction === future ? '#fff7d9' : '#46344f');
      circle(g, x, y, 23, direction === future ? color : '#e0adc4', 2);
      arrow(g, x, y, 1.18, direction, direction === future ? '#493046' : color);
    }
    if (mode === 'running') {
      for (let i = next + 4; i >= next; i--) {
        const note = notes[i];
        if (!note || note.judged) continue;
        const remaining = note.time - elapsed;
        if (remaining > .95 || remaining < -HIT_WINDOW) continue;
        const [x, y] = anchors[note.direction];
        const fraction = Math.max(0, remaining / .95);
        const color = directions[note.direction][2];
        const radius = 23 + fraction * 27;
        circle(g, x, y, radius, '#53304e', 6);
        circle(g, x, y, radius, color, i === next ? 4 : 2);
        if (Math.abs(remaining) <= HIT_WINDOW) circle(g, x, y, 25, '#fffad2', 4);
      }
    }

    const bounce = api.reducedMotion ? 0 : Math.max(0, 1 - (elapsed % BEAT) * 6) * 6;
    const [cx, cy] = midpoint;
    g.prop('lunchProps', 'glucose', cx - 38, cy - 35 - bounce, 76, 70);
    if (celebration) {
      for (let i = 0; i < 9; i++) {
        const angle = i * TAU / 9;
        circle(g, cx + Math.cos(angle) * (52 + 96 * celebration),
          cy + Math.sin(angle) * (43 + 85 * celebration), 3 + i % 3, directions[i % 8][2]);
      }
    }
    if (mode === 'running' && elapsed < INTRO - .2) {
      g.rect(cx - 20, cy + 45, 40, 33, '#382a41');
      g.text(String(Math.max(1, Math.ceil((INTRO - elapsed) / BEAT))), cx, cy + 71,
        { size: 27, align: 'center', color: '#fff2a5' });
    } else if (mode === 'running' && feedback && elapsed - feedback.at <= .38) {
      g.rect(cx - 79, cy + 43, 158, 31, '#382a41');
      g.text(feedback.text, cx, cy + 65, {
        size: 21, align: 'center', color: feedback.kind === 'miss' ? '#ffb9bd' : '#fff19e',
      });
    }
  }

  api.action('음악 시작', 'PC는 Q W E / A D / Z X C 또는 숫자 키패드');
  api.status('화살표에 고리가 닿으면 그 방향으로 밀어요.');
  return {
    draw,
    finishSeconds: 0.85,
    outcome(g, elapsed) { draw(g, elapsed); },
    press(point) {
      if (mode === 'running' && point.source === 'canvas') gesture = point;
    },
    move: readSwipe,
    release(point) {
      if (point.source === 'action' || point.source === 'keyboard') start();
      else readSwipe(point);
      gesture = null;
    },
    cancel() { gesture = null; },
    pause() { beatTrack.pause(); },
    resume() { if (mode === 'running') beatTrack.resume(); },
    key(_key, code, repeat) {
      if (!Object.hasOwn(keys, code)) return false;
      if (!repeat) submit(keys[code]);
      return true;
    },
    update() {
      if (mode !== 'running') return;
      elapsed = beatTrack.position();
      const beatCount = Math.min(4, Math.floor(elapsed / BEAT) + 1);
      if (beatCount !== countIn) {
        countIn = beatCount;
        api.status('준비! 첫 화살표는 오른쪽이에요.');
      }
      while (notes[next] && notes[next].time < elapsed - HIT_WINDOW) grade(notes[next], null);
      const note = notes[next];
      if (elapsed >= INTRO - .2 && note) {
        api.status(directions[note.direction][1] + ' ' + directions[note.direction][0] + ' · ' + hits + '개 성공');
      }
      if (elapsed < LENGTH) return;
      beatTrack.pause();
      if (hits < CLEAR_HITS) {
        mode = 'retry';
        api.rhythmMode(mode);
        api.action('음악 다시 시작');
        api.status(hits + '개 성공! ' + CLEAR_HITS + '개를 맞추면 통과해요.');
      } else {
        mode = 'complete';
        api.rhythmMode(mode);
        api.rhythmResult({ hits, perfect, bestCombo, total: CHART.length });
        api.status('에너지 배송 완료! ' + hits + '개 성공 · ' + bestCombo + ' 콤보');
        api.finish();
      }
    },
  };
}
