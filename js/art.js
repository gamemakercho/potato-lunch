const project = new URL("../", import.meta.url);
const atlasRoot = new URL("assets/sprites/", project);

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
  const [levels, education, catalog] = await Promise.all([
    readJson(new URL("content/levels.json", project)),
    readJson(new URL("content/education.json", project)),
    readJson(new URL("catalog.json", atlasRoot)),
  ]);
  const sheets = await Promise.all(catalog.sheets.map(async ({ id, atlas, sheet }) => {
    const [metadata, image] = await Promise.all([
      readJson(new URL(atlas, atlasRoot)),
      readImage(new URL(sheet, atlasRoot)),
    ]);
    return [id, { metadata, image }];
  }));
  return { levels, education, palette: catalog.colorPalette, sheets: Object.fromEntries(sheets) };
}

export function graphics(canvas, assets) {
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;
  function frame(sheet, name) {
    const bounds = assets.sheets[sheet]?.metadata.frames[name];
    if (!bounds) throw new Error(`스프라이트 프레임을 찾을 수 없음 · ${sheet}/${name}`);
    return bounds;
  }
  return {
    ctx,
    palette: assets.palette,
    frame,
    sprite(sheet, name, x, y, scale = 1) {
      const { image } = assets.sheets[sheet];
      const { x: u, y: v, w, h } = frame(sheet, name);
      const [sx, sy] = Array.isArray(scale) ? scale : [scale, scale];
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
  ctx.drawImage(image, x, y, w, h, (canvas.width - w * scale) / 2, (canvas.height - h * scale) / 2, w * scale, h * scale);
}

function polygon(g, color, points) {
  const { ctx } = g;
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function cloud(g, x, y, size) {
  g.rect(x, y + 12 * size, 60 * size, 12 * size, "#f7f7d9");
  g.rect(x + 10 * size, y + 6 * size, 39 * size, 15 * size, "#f7f7d9");
  g.rect(x + 20 * size, y, 20 * size, 15 * size, "#f7f7d9");
  g.rect(x + 5 * size, y + 24 * size, 47 * size, 4 * size, "#d5dec4");
}

function spark(g, x, y, color, scale = 1) {
  g.rect(x - 7 * scale, y - 2 * scale, 14 * scale, 4 * scale, color);
  g.rect(x - 2 * scale, y - 7 * scale, 4 * scale, 14 * scale, color);
}

export function drawTitle(g, time, still) {
  const { palette: p } = g;
  g.rect(0, 0, 640, 360, "#a1d7cd");
  g.rect(0, 146, 640, 57, "#bfe0bc");
  g.rect(507, 29, 65, 65, "#e0e9b7");
  g.rect(517, 39, 45, 45, p.sun);
  cloud(g, 74, 35, 1.15);
  cloud(g, 214, 66, .65);
  cloud(g, 405, 50, .85);
  polygon(g, "#77a77b", [[0, 180], [0, 141], [34, 141], [34, 126], [77, 126], [77, 109], [124, 109], [124, 123], [152, 123], [152, 135], [188, 135], [188, 155], [272, 155], [272, 142], [317, 142], [317, 123], [358, 123], [358, 110], [426, 110], [426, 123], [465, 123], [465, 135], [502, 135], [502, 153], [574, 153], [574, 143], [640, 143], [640, 180]]);
  polygon(g, "#508364", [[0, 206], [0, 171], [52, 171], [52, 159], [100, 159], [100, 170], [163, 170], [163, 182], [262, 182], [262, 171], [308, 171], [308, 161], [383, 161], [383, 173], [444, 173], [444, 181], [536, 181], [536, 165], [640, 165], [640, 206]]);
  g.rect(0, 195, 640, 165, "#95573f");
  for (let x = 0; x < 640; x += 32) {
    g.sprite("01-crane", "grass_tile", x, 184);
    for (let y = 214; y < 360; y += 32) g.sprite("01-crane", "soil_tile", x, y);
  }
  polygon(g, "#603f40", [[0, 289], [76, 281], [171, 277], [277, 273], [399, 280], [541, 275], [640, 265], [640, 360], [0, 360]]);
  polygon(g, "#b77b52", [[0, 294], [76, 287], [171, 283], [277, 279], [399, 286], [541, 281], [640, 271], [640, 333], [0, 351]]);
  for (let x = 10; x < 640; x += 41) {
    g.rect(x, 318 + (x % 5) * 2, 12, 3, "#dea16a");
    g.rect(x + 9, 296 + (x % 4) * 2, 6, 3, "#8d5542");
  }
  g.sprite("01-crane", "farm_shed", 28, 107, 1.45);
  g.sprite("02-roads", "map_school", 496, 112, 1.22);
  g.sprite("01-crane", "crate_open", 87, 230, 1.5);
  g.sprite("03-truck", "truck_map_side", 428, 218, 2.05);
  g.rect(230, 286, 170, 9, "#8d5144");
  g.rect(251, 281, 128, 5, "#a55c46");
  const bob = still ? 0 : Math.round(Math.sin(time * 2.5) * 4);
  const face = !still && time % 4.8 > 4.65 ? "hero_blink" : "hero_idle";
  g.sprite("01-crane", face, 209, 77 + bob, 6.4);
  spark(g, 214, 150, p.sun, 1.2);
  spark(g, 412, 116, "#f9efbb", .8);
  spark(g, 420, 171, p.sun, 1.3);
  g.rect(180, 185, 5, 5, p.sun);
  g.rect(442, 150, 5, 5, p.sun);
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
