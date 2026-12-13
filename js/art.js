const project = new URL("../", import.meta.url);
const atlasRoot = new URL("assets/sprites/", project);
const WIDTH = 640;
const HEIGHT = 360;

async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} · ${url.pathname}`);
  return response.json();
}

async function readImage(url) {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
  return image;
}

export async function loadGame() {
  const [levels, education, catalog, redraw] = await Promise.all([
    readJson(new URL("content/levels.json?v=11", project)),
    readJson(new URL("content/education.json?v=6", project)),
    readJson(new URL("catalog.json", atlasRoot)),
    readJson(new URL("assets/redraw/art-manifest.json?v=11", project)),
  ]);
  const imagesByPath = async (entries, refresh = false) => Object.fromEntries(await Promise.all(
    Object.entries(entries).map(async ([id, { image }]) => {
      const url = new URL(image, project);
      if (refresh) url.searchParams.set("v", "3");
      return [id, await readImage(url)];
    })
  ));
  const [sheets, redrawnImages, backgrounds] = await Promise.all([
    Promise.all(catalog.sheets.map(async ({ id, atlas, sheet }) => {
      const [metadata, image] = await Promise.all([
        readJson(new URL(atlas, atlasRoot)),
        readImage(new URL(sheet, atlasRoot)),
      ]);
      return [id, { metadata, image }];
    })),
    imagesByPath(redraw.atlases),
    imagesByPath(redraw.backgrounds, true),
  ]);
  return { levels, education, palette: catalog.colorPalette, sheets: Object.fromEntries(sheets),
    redraw, redrawnImages, backgrounds };
}

function replacement(assets, sheet, name) {
  const change = assets.redraw.overrides[sheet]?.[name];
  if (!change) return null;
  return {
    ...change,
    source: assets.redraw.atlases[change.atlas].frames[change.frame].content,
    image: assets.redrawnImages[change.atlas],
  };
}

function renderReplacement(ctx, art, x, y, width, height, allowEnlargement = true) {
  const { source, image, rotationDeg, visualScale, frame } = art;
  const scale = Math.min(Math.abs(width) / source.w, Math.abs(height) / source.h)
    * (allowEnlargement ? visualScale : 1);
  const w = source.w * scale;
  const h = source.h * scale;
  const bottomAligned = allowEnlargement && frame.startsWith("spiral_");
  ctx.save();
  ctx.translate(Math.round(x + width / 2), Math.round(bottomAligned ? y + height * .91 - h / 2 : y + height / 2));
  if (rotationDeg) ctx.rotate(rotationDeg * Math.PI / 180);
  ctx.drawImage(image, source.x, source.y, source.w, source.h, -w / 2, -h / 2, w, h);
  ctx.restore();
}

export function graphics(canvas, assets) {
  const ctx = canvas.getContext("2d", { alpha: false });
  function resizeCanvas() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.max(WIDTH, Math.round(canvas.clientWidth * pixelRatio));
    const height = Math.max(HEIGHT, Math.round(canvas.clientHeight * pixelRatio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  resizeCanvas();
  const sizeObserver = new ResizeObserver(resizeCanvas);
  sizeObserver.observe(canvas);
  function frame(sheet, name) {
    const bounds = assets.sheets[sheet]?.metadata.frames[name];
    if (!bounds) throw new Error(`스프라이트 프레임을 찾을 수 없음 · ${sheet}/${name}`);
    return bounds;
  }
  return {
    ctx,
    palette: assets.palette,
    frame,
    background(id, pan = 0) {
      const pad = Math.abs(pan);
      ctx.drawImage(assets.backgrounds[id], -pad + pan, 0, WIDTH + 2 * pad, HEIGHT);
    },
    repeatBackground(id, offset) {
      const tile = Math.floor(offset / WIDTH);
      const shift = offset - tile * WIDTH;
      for (let i = 0; i < 2; i++) {
        const x = Math.round(i * WIDTH - shift);
        const flipped = (tile + i) % 2 !== 0;
        ctx.save();
        ctx.translate(x + (flipped ? WIDTH : 0), 0);
        if (flipped) ctx.scale(-1, 1);
        ctx.drawImage(assets.backgrounds[id], 0, 0, WIDTH, HEIGHT);
        ctx.restore();
      }
    },
    prop(atlas, name, x, y, width, height) {
      const { x: u, y: v, w, h } = assets.redraw.atlases[atlas].frames[name].content;
      ctx.drawImage(assets.redrawnImages[atlas], u, v, w, h, Math.round(x), Math.round(y),
        Math.round(width), Math.round(height));
    },
    sprite(sheet, name, x, y, scale = 1) {
      const { image } = assets.sheets[sheet];
      const { x: u, y: v, w, h } = frame(sheet, name);
      const [sx, sy] = Array.isArray(scale) ? scale : [scale, scale];
      const art = replacement(assets, sheet, name);
      if (art) {
        renderReplacement(ctx, art, x, y, w * sx, h * sy);
        return;
      }
      ctx.drawImage(image, u, v, w, h, Math.round(x), Math.round(y), Math.round(w * sx), Math.round(h * sy));
    },
    rect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },
    text(value, x, y, { size = 16, color = "#fff1d2", align = "left", weight = 800 } = {}) {
      ctx.fillStyle = color;
      ctx.font = `${weight} ${size}px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
      ctx.textAlign = align;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(value, Math.round(x), Math.round(y));
    },
  };
}

export function icon(canvas, assets, sheet, name) {
  const ctx = canvas.getContext("2d");
  const { metadata, image } = assets.sheets[sheet];
  const { x, y, w, h } = metadata.frames[name];
  const scale = Math.min(canvas.width / w, canvas.height / h);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const art = replacement(assets, sheet, name);
  if (art) {
    renderReplacement(ctx, art, 0, 0, canvas.width, canvas.height, false);
    return;
  }
  ctx.drawImage(image, x, y, w, h, (canvas.width - w * scale) / 2, (canvas.height - h * scale) / 2, w * scale, h * scale);
}

function spark(g, x, y, color, scale = 1) {
  g.rect(x - 7 * scale, y - 2 * scale, 14 * scale, 4 * scale, color);
  g.rect(x - 2 * scale, y - 7 * scale, 4 * scale, 14 * scale, color);
}

export function drawTitle(g, time, still) {
  const { palette: p } = g;
  g.background("01-crane");
  g.sprite("03-truck", "delivery_school", 472, 109, 1.94);
  g.sprite("03-truck", "truck_map_side", 474, 241, 2.85);
  g.ctx.fillStyle = "#64422c65";
  g.ctx.beginPath();
  g.ctx.ellipse(315, 307, 100, 6, 0, 0, Math.PI * 2);
  g.ctx.fill();
  const bob = still ? 0 : Math.round(Math.sin(time * 2.5) * 4);
  const face = !still && time % 4.8 > 4.65 ? "hero_blink" : "hero_idle";
  g.sprite("01-crane", face, 209, 118 + bob, 6.65);
  spark(g, 187, 205, p.sun, 1.15);
  spark(g, 449, 181, "#f9efbb", .8);
  spark(g, 447, 247, p.sun, 1.1);
}

export function drawCard(g, art, route) {
  const { palette: p } = g;
  const tint = route === "body" ? "#8f516d" : route === "waste" ? "#54766c" : "#605973";
  g.rect(0, 0, 640, 360, tint);
  for (let y = 10; y < 360; y += 18) {
    for (let x = 10 + (y % 4) * 5; x < 640; x += 26) g.rect(x, y, 3, 3, "#ffffff26");
  }
  g.rect(101, 60, 438, 240, "#301c357a");
  g.rect(111, 52, 418, 239, "#513650");
  g.rect(119, 60, 402, 223, "#fff1d2");
  g.rect(126, 67, 388, 209, "#f2d8a4");
  g.rect(136, 77, 368, 187, "#ffeab9");
  for (const x of [134, 497]) for (const y of [74, 260]) g.rect(x, y, 9, 9, p.toast);
  const count = art.length;
  art.forEach(({ sheet, frame }, index) => {
    const { w, h } = g.frame(sheet, frame);
    const scale = Math.min(count === 1 ? 175 / w : 152 / w, 154 / h, 5);
    const x = count === 1 ? 320 : 235 + index * 167;
    const y = 169 + index * 12;
    g.rect(x - 48, 231 + 5 * index, 96, 7, "#c39568");
    g.sprite(sheet, frame, x - w * scale / 2, y - h * scale / 2, scale);
  });
  spark(g, 163, 119, "#da9d52");
  spark(g, 468, 104, "#da9d52", .75);
  spark(g, 454, 223, "#d89a54", .55);
}
