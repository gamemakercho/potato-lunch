const BEAT = 0.5;
const INTRO = 2;
const LENGTH = 18.65;
const TRAVEL = 1.95;
const HIT_WINDOW = 0.29;
const PERFECT_WINDOW = 0.13;
const DELIVERY_TIME = 0.64;
const CLEAR_HITS = 7;

const LANE_WIDTH = 144;
const BOARD_X = 104;
const NOTE_TOP = 56;
const HIT_Y = 214;
const MUSCLE_Y = 320;
const palette = ['#ffd091', '#ffe6a0', '#a9eac0'];
const keyboards = { KeyA: 0, KeyS: 1, KeyD: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 };

export const CHART = [
  [0, 1], [2, 1], [4, 0], [6, 2], [8, 1], [10, 0], [12, 1],
  [14, 2], [16, 1], [18, 2], [20, 0], [23, 1], [26, 0], [30, 2],
].map(([beat, lane]) => ({ time: INTRO + beat * BEAT, lane }));

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const laneX = lane => BOARD_X + (lane + 0.5) * LANE_WIDTH;

function drawStarch(g, x, y, lane) {
  const width = 54;
  const left = x - width / 2;
  g.rect(left + 4, y - 12, width - 8, 24, '#4c3945');
  g.rect(left, y - 8, width, 16, '#4c3945');
  g.rect(left + 4, y - 7, width - 8, 14, palette[lane]);
  for (const dx of [-13, 0, 13]) {
    g.rect(x + dx - 4, y - 3, 8, 6, '#fff8df');
    g.rect(x + dx - 2, y - 5, 4, 10, '#fff8df');
  }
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

  function fallBackToClock() {
    if (!live || !audioActive) return;
    offset = audio.currentTime;
    started = performance.now();
    audioActive = false;
  }
  audio.addEventListener('error', fallBackToClock);
  audio.addEventListener('ended', fallBackToClock);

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
  const track = createTransport();
  let mode = 'ready';
  let elapsed = 0;
  let notes = [];
  let next = 0;
  let hits = 0;
  let delivered = 0;
  let perfect = 0;
  let combo = 0;
  let bestCombo = 0;
  let feedbackUntil = 0;
  let flights = [];
  let pulses = [];

  function start() {
    if (mode === 'running' || mode === 'complete') return;
    mode = 'running';
    elapsed = next = hits = delivered = perfect = combo = bestCombo = 0;
    feedbackUntil = 0;
    flights = [];
    pulses = [];
    notes = CHART.map(note => ({ ...note, judged: false }));
    api.rhythmMode(mode);
    api.rhythmFeedback(-1);
    api.status('전분이 선에 닿으면 해당 건반을 눌러요.');
    api.beginTiming();
    track.start();
  }

  function grade(note, hitAt) {
    note.judged = true;
    if (hitAt === null) {
      combo = 0;
      return;
    }
    const exact = Math.abs(note.time - hitAt) <= PERFECT_WINDOW;
    if (exact) perfect++;
    hits++;
    combo++;
    bestCombo = Math.max(bestCombo, combo);
    flights.push({ lane: note.lane, time: elapsed, exact });
    feedbackUntil = elapsed + .42;
    api.rhythmFeedback(note.lane, exact ? 'perfect' : 'good');
    api.status('포도당으로 변했어요! 근육으로 이동 중.');
  }

  function hitLane(lane) {
    if (mode !== 'running') return;
    elapsed = track.position();
    for (let i = next; i < notes.length && notes[i].time <= elapsed + HIT_WINDOW; i++) {
      const note = notes[i];
      if (note.lane === lane && !note.judged && Math.abs(note.time - elapsed) <= HIT_WINDOW) {
        grade(note, elapsed);
        return;
      }
    }
  }

  function draw(g, celebration = 0) {
    g.background(data.art);
    g.rect(0, 0, 640, 360, '#452c4c8c');
    g.rect(BOARD_X - 5, 43, LANE_WIDTH * 3 + 10, 260, '#403049');
    for (let i = 0; i < 3; i++) {
      const x = BOARD_X + i * LANE_WIDTH;
      g.rect(x + 1, 49, LANE_WIDTH - 2, 248, i === 1 ? '#59425e' : '#584055');
      g.rect(x + 1, 49, LANE_WIDTH - 2, 4, palette[i]);
    }

    g.text('포도당 ' + delivered + ' / ' + CHART.length, BOARD_X, 30, { size: 21, color: '#fff1d2' });
    g.text(CLEAR_HITS + '개 전달하면 통과', 536, 29, { size: 17, align: 'right', color: '#fff1d2' });
    if (combo > 1) g.text(combo + ' 콤보', 625, 82, { size: 18, align: 'right', color: '#fce8a3' });

    if (mode === 'running') {
      for (let i = next; i < notes.length; i++) {
        const note = notes[i];
        const remaining = note.time - elapsed;
        if (remaining > TRAVEL) break;
        if (note.judged || remaining < -HIT_WINDOW) continue;
        const y = HIT_Y - (HIT_Y - NOTE_TOP) * (remaining / TRAVEL);
        drawStarch(g, laneX(note.lane), y, note.lane);
      }
    } else if (mode === 'ready') {
      drawStarch(g, laneX(1), 94, 1);
      g.text('감자 전분', laneX(1), 128, { size: 20, align: 'center', color: '#fff8df' });
    }

    for (let i = 0; i < 3; i++) {
      const x = BOARD_X + i * LANE_WIDTH;
      g.rect(x + 1, HIT_Y - 2, LANE_WIDTH - 2, 4, palette[i]);
    }
    g.text('근육', 69, 325, { size: 19, align: 'center', color: '#ffe6e8' });
    for (let i = 0; i < 3; i++) {
      const x = laneX(i);
      const pulsing = pulses.some(pulse => pulse.lane === i);
      if (pulsing || celebration) g.rect(x - 58, MUSCLE_Y - 17, 116, 34, '#ffce8490');
      g.prop('lunchProps', 'muscle', x - 53, MUSCLE_Y - 20, 106, 40);
    }

    for (const flight of flights) {
      const age = elapsed - flight.time;
      const x = laneX(flight.lane);
      if (age < .24) {
        const y = HIT_Y - 20 + 5 * age / .24;
        g.text(flight.exact ? '퍼펙트!' : '좋아요!', x, y - 23, { size: 18, align: 'center', color: '#fff0a5' });
        g.prop('lunchProps', 'glucose', x - 17, y - 15, 34, 30);
      } else {
        const travel = clamp((age - .24) / (DELIVERY_TIME - .24), 0, 1);
        const y = 277 + (MUSCLE_Y - 277) * travel;
        g.rect(x - 3, y - 20, 6, 22, '#fff0a7');
        g.prop('lunchProps', 'glucose', x - 15, y - 14, 30, 28);
      }
    }
  }

  api.action('음악 시작', '휴대폰은 건반 터치 · PC는 A / S / D');
  api.status('감자 전분을 포도당으로 바꿔 근육에 보내요.');
  return {
    draw,
    finishSeconds: 0.85,
    outcome(g, time) { draw(g, time); },
    release(point) {
      if (point.source === 'action' || point.source === 'keyboard') start();
    },
    hitLane,
    pause() { track.pause(); },
    resume() { if (mode === 'running') track.resume(); },
    key(_key, code, repeat) {
      if (!Object.hasOwn(keyboards, code)) return false;
      if (!repeat) hitLane(keyboards[code]);
      return true;
    },
    update() {
      if (mode !== 'running') return;
      elapsed = track.position();
      while (notes[next] && (notes[next].judged || notes[next].time < elapsed - HIT_WINDOW)) {
        if (!notes[next].judged) grade(notes[next], null);
        next++;
      }
      pulses = pulses.filter(pulse => elapsed - pulse.time < .36);
      flights = flights.filter(flight => {
        if (elapsed - flight.time < DELIVERY_TIME) return true;
        delivered++;
        pulses.push({ lane: flight.lane, time: elapsed });
        api.status('근육에 전해진 포도당 ' + delivered + '개');
        return false;
      });
      if (feedbackUntil && elapsed >= feedbackUntil) {
        feedbackUntil = 0;
        api.rhythmFeedback(-1);
      }
      if (elapsed < LENGTH) return;
      track.pause();
      if (hits < CLEAR_HITS) {
        mode = 'retry';
        api.rhythmMode(mode);
        api.action('음악 다시 시작');
        api.status(hits + '개를 전달했어요. ' + CLEAR_HITS + '개를 전달하면 통과예요.');
      } else {
        mode = 'complete';
        api.rhythmMode(mode);
        api.rhythmResult({ hits, perfect, bestCombo, total: CHART.length });
        api.status('근육에 포도당 ' + delivered + '개 전달 완료!');
        api.finish();
      }
    },
  };
}
