import { drawCard, drawTitle, graphics, icon, loadGame } from "./art.js?v=11";
import { createEarly } from "./early.js?v=3";
import { createTrayJump, drawChoice, middleStory, prepareTrayLineup } from "./middle.js?v=11";
import { createServe } from "./serve.js?v=11";
import { createEndings, endingStory } from "./endings.js?v=10";

const byId = (id) => document.getElementById(id);
const ui = {
  app: byId("app"), hud: byId("hud"), clock: byId("clock"), pause: byId("pause"),
  progress: byId("progress"), heading: byId("stage-heading"), panel: byId("panel"),
  canvas: byId("game-canvas"), overlay: byId("board-overlay"), message: byId("visual-message"),
  rhythmKeys: byId("rhythm-keys"), serveTiming: byId("serve-timing"),
  status: byId("status"), action: byId("action"), hint: byId("action-hint"),
  meter: byId("action-meter"), start: byId("start"),
};
const screens = {
  title: byId("title-screen"), playing: byId("controls"), education: byId("education-screen"),
  cutscene: byId("story-screen"), choice: byId("choice-screen"), paused: byId("pause-screen"),
  results: byId("results-screen"),
};
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const boardStages = new Set(["roads", "sort"]);
const readySeconds = 1.07;
const keyPoint = { x: 320, y: 180, source: "keyboard" };
const rhythmButtons = [...ui.rhythmKeys.querySelectorAll("button")];

loadGame().then(run).catch((error) => {
  console.error(error);
  ui.panel.setAttribute("aria-busy", "false");
  ui.start.textContent = "불러오기 실패";
  byId("load-error").hidden = false;
  byId("load-error").textContent = "게임 자료를 불러오지 못했어요. HTTP 주소로 접속해 새로고침해 주세요.";
});

function run(assets) {
  const { levels, education } = assets;
  const g = graphics(ui.canvas, assets);
  const trayLineup = prepareTrayLineup(assets.redraw.atlases.jumpWalkers.frames);
  const lastIndex = levels.commonOrder.length;
  const scores = new Map();
  const progressMarks = [];
  let state = { name: "title" };
  let suspended = null;
  let current = null;
  let route = null;
  let practice = false;
  let practiceTime = 0;
  let actionAllowed = true;
  let input = null;
  let clockValue = "";
  let lastFrame = null;
  let titleTime = 0;
  let redraw = true;

  for (let index = 0; index <= lastIndex; index++) {
    const mark = document.createElement("i");
    mark.setAttribute("aria-hidden", "true");
    progressMarks.push(mark);
    ui.progress.append(mark);
  }
  icon(byId("brand-icon"), assets, "01-crane", "hero_idle");
  icon(byId("choose-body").querySelector("canvas"), assets, "07a-body", "glucose_idle");
  icon(byId("choose-waste").querySelector("canvas"), assets, "07b-waste", "residue_leaf");
  ui.panel.setAttribute("aria-busy", "false");
  ui.start.textContent = "출발!";
  ui.start.disabled = false;

  function focus(element) {
    element?.focus({ preventScroll: true });
  }

  function formatTime(ms) {
    const hundredths = Math.max(0, Math.floor(ms / 10));
    const pad = (value) => String(value).padStart(2, "0");
    return `${pad(Math.floor(hundredths / 6000))}:${pad(Math.floor(hundredths / 100) % 60)}.${pad(hundredths % 100)}`;
  }

  function updateClock(now) {
    const past = practice ? practiceTime : Array.from(scores.values()).reduce((sum, time) => sum + time, 0);
    const active = current && !current.finished ? current.accumulated + (
      current.activeSince === null ? 0 : Math.max(0, now - current.activeSince)
    ) : 0;
    const value = formatTime(past + active);
    if (clockValue !== value) {
      clockValue = value;
      ui.clock.textContent = value;
    }
  }

  function setMeter(value) {
    ui.meter.hidden = value === null || value === undefined;
    if (!ui.meter.hidden) ui.meter.style.setProperty("--meter", Math.min(1, Math.max(0, value)));
  }

  function setStatus(text) {
    if (ui.status.textContent !== (text || "")) ui.status.textContent = text || "";
  }

  function updateInputAvailability() {
    const playing = state.name === "playing";
    const active = playing && state.phase === "active";
    const board = current && boardStages.has(current.id);
    ui.app.dataset.active = String(active);
    ui.app.dataset.mode = board ? "board" : "action";
    screens.playing.dataset.mode = board ? "board" : "action";
    ui.overlay.inert = !active || !board;
    if (ui.overlay.inert) ui.overlay.setAttribute("inert", "");
    else ui.overlay.removeAttribute("inert");
    ui.action.disabled = !active || !actionAllowed;
    const rhythmActive = current?.id === "body" && ui.app.dataset.rhythmMode === "running";
    ui.action.hidden = Boolean(board || rhythmActive);
    ui.rhythmKeys.hidden = !playing || !rhythmActive;
    for (const button of rhythmButtons) button.disabled = !active || !rhythmActive;
  }

  function show(next, focusTarget) {
    state = next;
    const visual = next.name === "paused" ? suspended : next;
    const serveVisual = current?.id === "serve" &&
      (visual.name === "playing" || Boolean(visual.story?.serveVisual));
    const showStage = next.name === "playing" || next.name === "paused" && Boolean(current) ||
      next.name === "cutscene" && (next.story.keepBoard || serveVisual);
    ui.app.dataset.state = next.name;
    ui.app.dataset.serveVisual = String(serveVisual);
    ui.serveTiming.hidden = !serveVisual;
    ui.app.dataset.bodyVisual = String(current?.id === "body" &&
      (visual.name === "playing" || Boolean(visual.story?.bodyVisual)));
    ui.app.dataset.boardVisual = String(
      (visual.name === "playing" && boardStages.has(current?.id)) ||
      Boolean(visual.story?.keepBoard),
    );
    ui.heading.hidden = !showStage;
    ui.hud.hidden = next.name === "title";
    byId("title-masthead").hidden = next.name !== "title";
    ui.pause.hidden = !["playing", "cutscene"].includes(next.name);
    for (const [name, element] of Object.entries(screens)) element.hidden = name !== next.name;
    const activeIndex = current?.index ?? (next.name === "results" ? lastIndex + 1 : 0);
    progressMarks.forEach((mark, index) => {
      mark.classList.toggle("now", index === activeIndex);
      mark.classList.toggle("done", index < activeIndex);
    });
    ui.progress.setAttribute("aria-label", `진행 ${Math.min(activeIndex + 1, lastIndex + 1)} / ${lastIndex + 1}`);
    ui.message.hidden = next.name !== "playing" || next.phase !== "ready";
    if (!ui.message.hidden) ui.message.textContent = "준비";
    updateInputAvailability();
    redraw = true;
    focus(focusTarget);
  }

  function stopClock(now = performance.now()) {
    if (!current || current.activeSince === null) return;
    current.accumulated += Math.max(0, now - current.activeSince);
    current.activeSince = null;
    updateClock(now);
  }

  function startPlay(now) {
    state.phase = "active";
    if (current.id !== "body") {
      current.timingStarted = true;
      current.activeSince = now;
    }
    ui.message.hidden = true;
    updateInputAvailability();
    if (boardStages.has(current.id)) focus(ui.overlay.querySelector("button"));
    else focus(ui.action);
  }

  function startRun() {
    clearInput();
    scores.clear();
    route = null;
    practice = false;
    practiceTime = 0;
    suspended = null;
    window.scrollTo(0, 0);
    beginStage(levels.commonOrder[0]);
  }

  function beginStage(id) {
    clearInput();
    ui.overlay.replaceChildren();
    const data = levels.stages[id];
    const index = levels.commonOrder.indexOf(id);
    const stage = {
      id, index: index >= 0 ? index : lastIndex, scene: null,
      accumulated: 0, activeSince: null, timingStarted: false, finished: false,
    };
    current = stage;
    actionAllowed = true;
    setStatus("");
    setMeter(null);
    byId("stage-title").textContent = data.title;
    byId("stage-instruction").textContent = data.instruction;
    byId("action-label").textContent = "누르고 떼기";
    ui.hint.textContent = "스페이스바로도 조작할 수 있어요";
    ui.hint.hidden = boardStages.has(id);
    ui.app.dataset.stage = id;
    delete ui.app.dataset.rhythmMode;
    showRhythmFeedback(-1);

    const api = {
      overlay: ui.overlay,
      get reducedMotion() { return motionQuery.matches; },
      finish() { finishStage(stage); },
      status: setStatus,
      beginTiming() {
        if (!stage.timingStarted) {
          stage.timingStarted = true;
          stage.activeSince = performance.now();
        }
      },
      rhythmMode(mode) {
        ui.app.dataset.rhythmMode = mode;
        updateInputAvailability();
        if (mode === "running") focus(rhythmButtons[0]);
        if (mode === "retry") focus(ui.action);
      },
      rhythmFeedback: showRhythmFeedback,
      rhythmResult(stats) { stage.rhythmStats = stats; },
      serveGauge(position, window, feedback) {
        ui.serveTiming.style.setProperty("--serve-position", `${position * 100}%`);
        ui.serveTiming.style.setProperty("--serve-window", `${window * 100}%`);
        ui.serveTiming.dataset.feedback = feedback;
      },
      action(label, hint) {
        byId("action-label").textContent = label;
        if (hint !== undefined) ui.hint.textContent = hint;
      },
      setMeter,
      setActionEnabled(enabled) {
        actionAllowed = enabled;
        updateInputAvailability();
      },
    };
    if (stage.index === lastIndex) stage.scene = createEndings(api, id, data);
    else if (stage.index < 4) stage.scene = createEarly(api, id, data);
    else if (id === "serve") stage.scene = createServe(api, data);
    else stage.scene = createTrayJump(api, data, trayLineup);
    show({ name: "playing", phase: "ready", elapsed: 0 });
    stage.scene.mount?.(ui.overlay);
    stage.scene.resize?.();
    updateClock(performance.now());
  }

  function finishStage(stage) {
    if (stage !== current || stage.finished || state.name !== "playing" || state.phase !== "active") return;
    stopClock();
    stage.finished = true;
    if (practice) practiceTime = stage.accumulated;
    else scores.set(stage.id, stage.accumulated);
    clearInput();
    const { scene } = stage;
    if (!scene.outcome || !scene.finishSeconds) {
      advance(stage);
      return;
    }
    playStory({
      duration: scene.finishSeconds,
      draw: (surface, time) => scene.outcome(surface, time),
      caption: () => ui.status.textContent,
      keepBoard: boardStages.has(stage.id),
      bodyVisual: stage.id === "body",
      serveVisual: stage.id === "serve",
    }, () => advance(stage));
  }

  function advance(stage) {
    ui.overlay.replaceChildren();
    if (stage.index === lastIndex) {
      showResults(stage.id, stage.rhythmStats);
      return;
    }
    const next = levels.commonOrder[stage.index + 1];
    if (!next) {
      show({ name: "choice", elapsed: 0 }, byId("choose-body"));
      return;
    }
    showCard(stage.id, next, () => {
      const story = stage.id === "sort" ? "cook" : stage.id === "serve" ? "imagine" : null;
      if (story) playStory(middleStory(story, trayLineup), () => beginStage(next));
      else beginStage(next);
    });
  }

  function showCard(after, before, onNext) {
    const card = education.cards.find((entry) => entry.after === after && entry.before === before);
    const button = byId("education-next");
    const title = byId("education-title");
    title.textContent = card.title;
    const copy = byId("education-copy");
    copy.replaceChildren(...card.text.map((sentence) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = sentence;
      return paragraph;
    }));
    button.textContent = card.nextLabel;
    show({ name: "education", card, onNext }, title);
  }

  function playStory(story, onNext) {
    byId("story-caption").textContent = story.caption(0);
    show({ name: "cutscene", story, onNext, elapsed: 0 });
    if (story.keepBoard && current) current.scene.resize?.();
  }

  function choose(id) {
    if (state.name !== "choice" || !levels.routes.includes(id)) return;
    startEnding(id);
  }

  function startEnding(id, asPractice = false) {
    practice = asPractice;
    practiceTime = 0;
    route = id;
    ui.overlay.replaceChildren();
    window.scrollTo(0, 0);
    showCard("fork", id, () => playStory(endingStory(id), () => beginStage(id)));
  }

  function readBest(key) {
    try {
      const value = Number(localStorage.getItem(key));
      return Number.isFinite(value) && value > 0 ? value : null;
    } catch {
      return null;
    }
  }

  function showResults(id, rhythmStats) {
    const ending = education.endings[id];
    byId("ending-title").textContent = ending.title;
    byId("ending-copy").textContent = ending.text;
    byId("common-row").hidden = practice;
    byId("total-row").hidden = practice;
    byId("best-row").hidden = practice;
    byId("route-score-label").textContent = practice ? "체험 기록" : "엔딩 구간 기록";
    if (practice) {
      byId("route-score").textContent = formatTime(practiceTime);
    } else {
      const common = levels.commonOrder.reduce((sum, stage) => sum + scores.get(stage), 0);
      const endingTime = scores.get(id);
      const total = common + endingTime;
      const key = `potato-lunch:${levels.courseId}:${id}`;
      const previous = readBest(key);
      const best = previous === null ? total : Math.min(total, previous);
      if (best !== previous) {
        try { localStorage.setItem(key, String(best)); } catch { /* The current record still works. */ }
      }
      byId("common-score").textContent = formatTime(common);
      const displayedSplit = (Math.floor(total / 10) - Math.floor(common / 10)) * 10;
      byId("route-score").textContent = formatTime(displayedSplit);
      byId("total-score").textContent = formatTime(total);
      byId("best-score").textContent = formatTime(best);
    }
    const rhythmResult = byId("rhythm-result");
    rhythmResult.hidden = !rhythmStats;
    if (rhythmStats) {
      const { hits, perfect, bestCombo, total } = rhythmStats;
      rhythmResult.textContent = `포도당 ${hits}/${total} · 퍼펙트 ${perfect} · 최고 ${bestCombo}콤보`;
    }
    const other = byId("other-ending");
    other.textContent = id === "body" ? "잔반 굴리기 체험하기" : "전분 소화 리듬 체험하기";
    byId("learning").open = false;
    const cards = education.cards.filter((card) => card.after !== "fork" || card.before === id);
    byId("learning-copy").replaceChildren(...[...cards, ending].map(learningEntry));
    current = null;
    delete ui.app.dataset.stage;
    delete ui.app.dataset.rhythmMode;
    show({ name: "results" }, other);
  }

  function learningEntry(item) {
    const block = document.createElement("section");
    const heading = document.createElement("h3");
    const text = document.createElement("p");
    const sources = document.createElement("p");
    heading.textContent = item.title;
    text.textContent = Array.isArray(item.text) ? item.text.join(" ") : item.text;
    sources.className = "sources";
    item.sources.forEach((id, index) => {
      const source = education.sources[id];
      const link = document.createElement("a");
      link.href = source.url;
      link.textContent = source.title;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      if (index) sources.append(" · ");
      sources.append(link);
    });
    block.append(heading, text, sources);
    return block;
  }

  function showRhythmFeedback(lane, rating = "") {
    for (const [index, button] of rhythmButtons.entries()) {
      button.dataset.feedback = index === lane ? rating : "";
    }
  }

  function canControl() {
    return state.name === "playing" && state.phase === "active" &&
      !boardStages.has(current.id) && actionAllowed;
  }

  function point(event, target) {
    if (target !== ui.canvas) return { x: 320, y: 180, source: "action" };
    const box = ui.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) * 640 / box.width,
      y: (event.clientY - box.top) * 360 / box.height,
      source: "canvas",
      clientX: event.clientX,
      clientY: event.clientY,
    };
  }

  function removeCapture(held) {
    if (held?.target?.hasPointerCapture(held.id)) held.target.releasePointerCapture(held.id);
  }

  function dropInput() {
    const held = input;
    input = null;
    ui.action.dataset.held = "false";
    removeCapture(held);
  }

  function clearInput() {
    dropInput();
    current?.scene?.cancel?.();
  }

  for (const [lane, button] of rhythmButtons.entries()) {
    const hit = () => {
      if (canControl() && current.id === "body" && !ui.rhythmKeys.hidden) current.scene.hitLane(lane);
    };
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      hit();
    });
    button.addEventListener("click", (event) => {
      if (event.detail === 0) hit();
    });
  }

  for (const target of [ui.canvas, ui.action]) {
    target.addEventListener("pointerdown", (event) => {
      if (!canControl() || input || !event.isPrimary || event.button !== 0 || (target === ui.canvas && current.id === "body")) return;
      event.preventDefault();
      input = { id: event.pointerId, target };
      target.setPointerCapture(event.pointerId);
      ui.action.dataset.held = "true";
      current.scene.press?.(point(event, target));
    });
    target.addEventListener("pointermove", (event) => {
      if (input?.target === target && input.id === event.pointerId) current.scene.move?.(point(event, target));
    });
    target.addEventListener("pointerup", (event) => {
      if (input?.target !== target || input.id !== event.pointerId) return;
      event.preventDefault();
      dropInput();
      current.scene.release?.(point(event, target));
    });
    for (const eventName of ["lostpointercapture", "pointercancel"]) {
      target.addEventListener(eventName, (event) => {
        if (input?.target === target && input.id === event.pointerId) clearInput();
      });
    }
    target.addEventListener("contextmenu", (event) => {
      if (canControl()) event.preventDefault();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.name === "paused") resume();
      else pause();
      return;
    }
    if (!canControl()) return;
    const button = event.target.closest?.("button");
    const rhythmKey = button && ui.rhythmKeys.contains(button);
    if (button && button !== ui.action && !rhythmKey) return;
    if (event.code === "Space") {
      if (rhythmKey) return;
      event.preventDefault();
      if (input || event.repeat) return;
      input = { id: "space" };
      ui.action.dataset.held = "true";
      current.scene.press?.(keyPoint);
    } else if (current.scene.key?.(event.key, event.code, event.repeat)) {
      event.preventDefault();
    }
  });
  document.addEventListener("keyup", (event) => {
    if (event.code !== "Space" || input?.id !== "space") return;
    event.preventDefault();
    dropInput();
    current.scene.release?.(keyPoint);
  });
  ui.action.addEventListener("click", (event) => {
    if (event.detail !== 0 || !canControl() || input) return;
    current.scene.press?.(keyPoint);
    current.scene.release?.(keyPoint);
  });

  function pause(automatic = false) {
    if (state.name === "paused" || state.name === "title" || state.name === "results") return;
    if (!automatic && !["playing", "cutscene"].includes(state.name)) return;
    suspended = state;
    current?.scene?.pause?.();
    stopClock();
    clearInput();
    show({ name: "paused" }, byId("resume"));
  }

  function resume() {
    if (state.name !== "paused" || document.hidden) return;
    const previous = suspended;
    suspended = null;
    show(previous);
    lastFrame = null;
    if (previous.name === "playing" && previous.phase === "active") {
      if (current.timingStarted) current.activeSince = performance.now();
      current.scene.resume?.();
      if (boardStages.has(current.id)) focus(ui.overlay.querySelector("button:not(:disabled)"));
      else focus(ui.action.hidden ? rhythmButtons[0] : ui.action);
    } else if (previous.name === "education") focus(byId("education-title"));
    else if (previous.name === "choice") focus(byId("choose-body"));
  }

  function update(dt, now) {
    switch (state.name) {
      case "title":
        titleTime += dt;
        break;
      case "playing":
        if (state.phase === "ready") {
          state.elapsed += dt;
          if (state.elapsed >= readySeconds) startPlay(now);
        } else {
          // Small substeps preserve timing windows and contact-line crossings on slow frames.
          const tickState = state;
          let remaining = dt;
          while (remaining > 0 && state === tickState) {
            const step = Math.min(remaining, 1 / 120);
            current.scene.update?.(step);
            remaining -= step;
          }
        }
        break;
      case "cutscene": {
        state.elapsed += dt;
        if (state.elapsed >= state.story.duration) state.onNext();
        else {
          const caption = state.story.caption(state.elapsed);
          if (byId("story-caption").textContent !== caption) byId("story-caption").textContent = caption;
        }
        break;
      }
      case "choice":
        state.elapsed += dt;
        break;
    }
  }

  function draw(frameState = state) {
    switch (frameState.name) {
      case "title":
        drawTitle(g, titleTime, motionQuery.matches);
        break;
      case "playing":
        current.scene.draw(g);
        break;
      case "education":
        drawCard(g, frameState.card.art, frameState.card.after === "fork" ? route : null);
        break;
      case "cutscene":
        frameState.story.draw(g, frameState.elapsed);
        break;
      case "choice":
        drawChoice(g, motionQuery.matches ? 0 : frameState.elapsed);
        break;
      case "paused":
        draw(suspended);
        g.rect(0, 0, 640, 360, "#301c3559");
        break;
      case "results":
        drawCard(g, route === "body" ? [
          { sheet: "07a-body", frame: "glucose_idle" },
          { sheet: "07a-body", frame: "muscle_complete" },
        ] : [
          { sheet: "07b-waste", frame: "scrap_large_roll_0" },
          { sheet: "07b-waste", frame: "digester_tank" },
        ], route);
        break;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { lastFrame = null; return; }
    const dt = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    update(dt, now);
    updateClock(now);
    if (redraw || ["title", "playing", "cutscene", "choice"].includes(state.name)) {
      redraw = false;
      draw();
    }
  }

  function bindTap(button, action) {
    button.addEventListener("click", () => action());
    // A recent swipe can suppress the compatibility click on touch devices.
    button.addEventListener("pointerup", (event) => {
      if (event.isPrimary && event.pointerType === "touch") action();
    });
  }

  bindTap(ui.start, () => { if (state.name === "title") startRun(); });
  bindTap(byId("other-ending"), () => {
    if (state.name === "results") startEnding(route === "body" ? "waste" : "body", true);
  });
  bindTap(byId("restart"), () => { if (state.name === "results") startRun(); });
  bindTap(ui.pause, pause);
  bindTap(byId("resume"), resume);
  bindTap(byId("education-next"), () => { if (state.name === "education") state.onNext(); });
  bindTap(byId("choose-body"), () => choose("body"));
  bindTap(byId("choose-waste"), () => choose("waste"));
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(true); });
  window.addEventListener("blur", () => pause(true));
  window.addEventListener("pagehide", () => pause(true));
  window.addEventListener("pageshow", () => { lastFrame = null; redraw = true; });
  new ResizeObserver(() => {
    current?.scene?.resize?.();
    redraw = true;
  }).observe(byId("stage-visual"));
  show({ name: "title" });
  requestAnimationFrame(frame);
}
