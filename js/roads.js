export const ROAD_DIRECTIONS = [
  { side: 'N', opposite: 'S', dr: -1, dc: 0 },
  { side: 'E', opposite: 'W', dr: 0, dc: 1 },
  { side: 'S', opposite: 'N', dr: 1, dc: 0 },
  { side: 'W', opposite: 'E', dr: 0, dc: -1 }
];

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function tilePoint(key, cols) {
  return { row: Math.floor(key / cols), col: key % cols };
}

export function roadLayout(data, routeIndex, flipVertically) {
  const { cols, rows, bits, baseMasks } = data;
  const template = data.routes[routeIndex];
  const route = template.path.map(key => {
    const { row, col } = tilePoint(key, cols);
    return { row: flipVertically ? rows - 1 - row : row, col };
  });
  const rowsInOrder = flipVertically ? template.tiles.slice().reverse() : template.tiles;
  const types = rowsInOrder.map(row => [...row]);
  const turns = types.map(row => row.map(type => Math.floor(Math.random() * (type === 'I' ? 2 : 4))));
  const directionTo = (from, to) => ROAD_DIRECTIONS.find(({ dr, dc }) =>
    from.row + dr === to.row && from.col + dc === to.col).side;
  const corners = [];

  route.forEach((cell, index) => {
    const entrance = index === 0 ? 'W' : directionTo(cell, route[index - 1]);
    const exit = index === route.length - 1 ? 'E' : directionTo(cell, route[index + 1]);
    const mask = bits[entrance] | bits[exit];
    const type = mask === 5 || mask === 10 ? 'I' : 'C';
    if (type === 'C') corners.push(cell);
    let rotation = 0;
    const base = baseMasks[type];
    while ((((base << rotation) | (base >>> (4 - rotation))) & 15) !== mask) rotation++;
    turns[cell.row][cell.col] = rotation;
  });

  // Every map takes ten clockwise turns when solved without mistakes.
  const doubleTurns = shuffle(corners).slice(0, 2);
  const singleTurns = shuffle(route.filter(cell => !doubleTurns.includes(cell))).slice(0, 6);
  singleTurns.forEach(({ row, col }) => {
    const cycle = types[row][col] === 'I' ? 2 : 4;
    turns[row][col] = (turns[row][col] + cycle - 1) % cycle;
  });
  doubleTurns.forEach(({ row, col }) => { turns[row][col] = (turns[row][col] + 2) % 4; });

  return {
    types, turns,
    start: { ...route[0], side: 'W' },
    goal: { ...route.at(-1), side: 'E' }
  };
}

let previous = null;
let bag = [];

export function chooseRoadLayout(data) {
  const storageKey = 'potato-lunch:last-road-v3';
  if (previous === null) {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved !== null) previous = Number(saved);
    } catch { /* The active game can still avoid repeats. */ }
  }
  if (!bag.length) {
    bag = shuffle(Array.from({ length: data.routes.length * 2 }, (_, i) => i));
    if (bag.at(-1) === previous) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
  }
  previous = bag.pop();
  try { sessionStorage.setItem(storageKey, String(previous)); } catch { /* Storage is optional. */ }
  return roadLayout(data, Math.floor(previous / 2), previous % 2 === 1);
}
