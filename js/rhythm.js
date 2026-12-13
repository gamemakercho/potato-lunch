const BEAT = 0.5;
const INTRO = 2;
const LENGTH = 18.65;
const TRAVEL = 1.95;
const HIT_WINDOW = 0.29;
const PERFECT_WINDOW = 0.13;
const TRANSFORM_TIME = 0.15;
const DELIVERY_TIME = 0.74;
const CLEAR_HITS = 7;

const LANE_WIDTH = 144;
const BOARD_X = 104;
const NOTE_TOP = 40;
const HIT_Y = 210;
const MUSCLE_Y = 323;
const laneColors = [
  { main: '#ffc667', light: '#fff0ba', shade: '#da9445', outline: '#8a5039' },
  { main: '#ed967d', light: '#ffe0ce', shade: '#c97167', outline: '#8b4650' },
  { main: '#a4c98d', light: '#e7f5c9', shade: '#7ca46e', outline: '#4b6752' },
];
const keyboards = { KeyA: 0, KeyS: 1, KeyD: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 };
const potatoShape = new Path2D('M-11 0h1v-3h2v-2h3v-1h3v-2h7v1h3v2h2v2h1v6h-1v2H8v2H5v1H1v1h-6V8h-3V6h-2V4h-1Z');
const potatoShade = new Path2D('M-10 3h2v2h3v1h6V5h4V4h2V2h2v-4h1v5H9v2H7v2H5v1H1v1h-6V8h-3V6h-2Z');
const potatoGlint = new Path2D('M-8 -1h1v-2h2v-1h3v-1h4v1H0v1h-3v1h-2v2h-3Z');
let sharedVoiceKeys;

export const CHART = [
  [0, 1], [2, 1], [4, 0], [6, 2], [8, 1], [10, 0], [12, 1],
  [14, 2], [16, 1], [18, 2], [23, 0],
].map(([beat, lane]) => ({ time: INTRO + beat * BEAT, lane })).concat([
  { time: 16.4, lane: 0 }, // 포
  { time: 16.7, lane: 1 }, // 도
  { time: 17, lane: 2 },   // 당
]);

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const laneX = lane => BOARD_X + (lane + 0.5) * LANE_WIDTH;

function drawPotato(g, x, y, lane, filled, lit = false) {
  const { ctx } = g;
  const color = laneColors[lane];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(3.4, 1.6);
  if (filled) {
    ctx.fillStyle = color.main;
    ctx.fill(potatoShape);
    ctx.fillStyle = color.shade;
    ctx.fill(potatoShade);
    ctx.fillStyle = color.light;
    ctx.fill(potatoGlint);
    ctx.fillStyle = color.outline;
    ctx.fillRect(-5, 2, 2, 2);
    ctx.fillRect(4, -5, 2, 2);
  }
  ctx.strokeStyle = color.outline;
  ctx.lineWidth = filled ? .8 : 2.25;
  ctx.stroke(potatoShape);
  if (!filled || lit) {
    ctx.strokeStyle = lit ? '#fffae6' : color.light;
    ctx.lineWidth = 1.25;
    ctx.stroke(potatoShape);
  }
  ctx.restore();
}

function drawGlucose(g, x, y) {
  const { ctx } = g;
  const beads = [[0, -7], [12, -3.5], [12, 3.5], [0, 7], [-12, 3.5], [-12, -3.5]];
  ctx.beginPath();
  ctx.moveTo(x, y - 7);
  for (const [dx, dy] of beads.slice(1)) ctx.lineTo(x + dx, y + dy);
  ctx.closePath();
  ctx.strokeStyle = '#9a614d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#ffd787';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  for (const [dx, dy] of beads) {
    g.rect(x + dx - 4, y + dy - 2, 8, 4, '#3d776d');
    g.rect(x + dx - 3, y + dy - 1, 6, 2, '#a9ebe1');
  }
}

function createVoiceKeys() {
  const sources = ['po', 'do', 'dang'].map(word =>
    new URL(`../assets/sound/rhythm-${word}.mp3?v=10`, import.meta.url));
  const clips = sources.map(url => {
    const audio = new Audio(url);
    audio.preload = 'auto';
    return audio;
  });
  const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
  const decoded = [];
  let context;

  function unlock() {
    if (!AudioContext) return;
    if (!context) {
      context = new AudioContext();
      for (const [lane, url] of sources.entries()) {
        fetch(url).then(response => {
          if (!response.ok) throw new Error('Voice sample unavailable');
          return response.arrayBuffer();
        }).then(bytes => context.decodeAudioData(bytes)).then(buffer => {
          decoded[lane] = buffer;
        }).catch(() => { /* The media element can play the original clip. */ });
      }
    }
    if (context.state === 'suspended' || context.state === 'interrupted') {
      context.resume().catch(() => {});
    }
  }

  return {
    unlock,
    play(lane) {
      if (context?.state === 'running' && decoded[lane]) {
        const source = context.createBufferSource();
        source.buffer = decoded[lane];
        source.connect(context.destination);
        source.start();
        return;
      }
      const clip = clips[lane];
      clip.currentTime = 0;
      clip.play().catch(() => {});
    },
  };
}

function createTransport() {
  const audio = new Audio(new URL('../assets/sound/body-groove.mp3', import.meta.url));
  audio.preload = 'auto';
  audio.volume = 0.36;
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
  const voiceKeys = sharedVoiceKeys ??= createVoiceKeys();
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
    api.status('근육에 포도당 ' + CLEAR_HITS + '개를 보내요.');
    api.beginTiming();
    voiceKeys.unlock();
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
    flights.push({ lane: note.lane, time: elapsed });
    feedbackUntil = elapsed + .42;
    api.rhythmFeedback(note.lane, exact ? 'perfect' : 'good');
    api.status('포도당으로 변했어요! 근육으로 이동 중.');
  }

  function hitLane(lane) {
    if (mode !== 'running') return;
    voiceKeys.play(lane);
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
    for (let i = 0; i < 3; i++) {
      const x = laneX(i);
      for (let y = NOTE_TOP + 8; y < 290; y += 7) {
        g.rect(x - 1, y, 2, 2.5, '#fff2df88');
      }
      const aligned = flights.some(flight => flight.lane === i && elapsed - flight.time < TRANSFORM_TIME);
      drawPotato(g, x, HIT_Y, i, aligned, aligned);
    }

    g.rect(16, 13, 120, 21, '#70334dd9');
    g.text('포도당 ' + delivered + '개', 76, 27, { size: 15, align: 'center', color: '#fff3de' });
    if (combo > 1) g.text(combo + ' 콤보', 618, 27, { size: 15, align: 'right', color: '#662e49' });

    if (mode === 'running') {
      for (let i = next; i < notes.length; i++) {
        const note = notes[i];
        const remaining = note.time - elapsed;
        if (remaining > TRAVEL) break;
        if (note.judged || remaining < -HIT_WINDOW) continue;
        const y = HIT_Y - (HIT_Y - NOTE_TOP) * (remaining / TRAVEL);
        drawPotato(g, laneX(note.lane), y, note.lane, true);
      }
    } else if (mode === 'ready') {
      drawPotato(g, laneX(0), 147, 0, true);
      drawPotato(g, laneX(1), 107, 1, true);
      drawPotato(g, laneX(2), 70, 2, true);
    }

    for (let i = 0; i < 3; i++) {
      const pulsing = pulses.some(pulse => pulse.lane === i);
      if (pulsing || celebration) {
        const x = laneX(i);
        g.rect(x - 24, MUSCLE_Y - 2, 48, 4, '#ffd59dbb');
        g.rect(x - 8, MUSCLE_Y - 4, 16, 8, '#fff4c5');
      }
    }

    for (const flight of flights) {
      const age = elapsed - flight.time;
      const x = laneX(flight.lane);
      if (age < TRANSFORM_TIME) {
        g.rect(x - 42, HIT_Y - 12, 6, 3, '#fff7d7');
        g.rect(x + 39, HIT_Y + 5, 6, 3, '#fff7d7');
      } else {
        const progress = clamp((age - TRANSFORM_TIME) / (DELIVERY_TIME - TRANSFORM_TIME), 0, 1);
        const y = HIT_Y + (MUSCLE_Y - HIT_Y) * progress;
        if (y > HIT_Y + 25) {
          g.rect(x - 2, y - 16, 4, 2, '#ffe2a6');
          g.rect(x - 3, y - 10, 6, 3, '#fff3c9');
        }
        drawGlucose(g, x, y);
      }
    }
  }

  api.action('음악 시작', '');
  api.status('포도당을 근육에 ' + CLEAR_HITS + '개 보내면 통과예요.');
  return {
    draw,
    finishSeconds: 0.85,
    outcome(g, time) { draw(g, time); },
    release(point) {
      if (point.source === 'action' || point.source === 'keyboard') start();
    },
    hitLane,
    pause() { track.pause(); },
    resume() {
      if (mode !== 'running') return;
      voiceKeys.unlock();
      track.resume();
    },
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
