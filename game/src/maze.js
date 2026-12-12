import { RNG } from './random.js';

export function generateMaze(width, height, seed, level = 1) {
  const rng = new RNG(seed);
  // Grid: 2*w+1 by 2*h+1 where cells are odd coords, walls even
  const cols = width;
  const rows = height;
  
  // 0 = wall, 1 = open path, 2 = door, 3 = switch, 4 = torch
  const grid = Array(rows).fill(0).map(() => Array(cols).fill(0));
  const visited = Array(rows).fill(0).map(() => Array(cols).fill(false));

  // Recursive backtracker
  const stack = [];
  const startX = 0;
  const startY = 0;
  visited[startY][startX] = true;
  grid[startY][startX] = 1;
  stack.push({x: startX, y: startY});

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbors = [];
    const dirs = [
      {x: 0, y: -2, wx: 0, wy: -1},
      {x: 2, y: 0, wx: 1, wy: 0},
      {x: 0, y: 2, wx: 0, wy: 1},
      {x: -2, y: 0, wx: -1, wy: 0}
    ];

    for (const d of dirs) {
      const nx = current.x + d.x;
      const ny = current.y + d.y;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny][nx]) {
        neighbors.push({nx, ny, wx: current.x + d.wx, wy: current.y + d.wy});
      }
    }

    if (neighbors.length > 0) {
      rng.shuffle(neighbors);
      const next = neighbors[0];
      visited[next.ny][next.nx] = true;
      grid[next.wy][next.wx] = 1;
      grid[next.ny][next.nx] = 1;
      stack.push({x: next.nx, y: next.ny});
    } else {
      stack.pop();
    }
  }

  // Braid maze (remove some dead ends) to make it more interesting and less tedious
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] === 1) {
        let walls = 0;
        if (grid[y-1][x] === 0) walls++;
        if (grid[y+1][x] === 0) walls++;
        if (grid[y][x-1] === 0) walls++;
        if (grid[y][x+1] === 0) walls++;
        if (walls >= 3 && rng.next() < 0.4) {
          // Open a random adjacent wall
          const wallDirs = [{x:0, y:-1}, {x:0, y:1}, {x:-1, y:0}, {x:1, y:0}];
          rng.shuffle(wallDirs);
          for (const wd of wallDirs) {
            const wx = x + wd.x;
            const wy = y + wd.y;
            if (wx > 0 && wx < cols - 1 && wy > 0 && wy < rows - 1 && grid[wy][wx] === 0) {
              grid[wy][wx] = 1;
              break;
            }
          }
        }
      }
    }
  }

  // Find dead ends for embers
  const deadEnds = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] === 1 && !(x === startX && y === startY)) {
        let openCount = 0;
        if (grid[y-1][x] === 1) openCount++;
        if (grid[y+1][x] === 1) openCount++;
        if (grid[y][x-1] === 1) openCount++;
        if (grid[y][x+1] === 1) openCount++;
        if (openCount === 1) {
          deadEnds.push({x, y});
        }
      }
    }
  }
  rng.shuffle(deadEnds);

  // Place exit at furthest reachable cell from start
  let furthest = {x: startX, y: startY, dist: 0};
  const distGrid = Array(rows).fill(0).map(() => Array(cols).fill(-1));
  const queue = [{x: startX, y: startY, d: 0}];
  distGrid[startY][startX] = 0;
  while(queue.length > 0) {
    const curr = queue.shift();
    if (curr.d > furthest.dist) {
      furthest = curr;
    }
    const dirs = [{x:0, y:-1}, {x:0, y:1}, {x:-1, y:0}, {x:1, y:0}];
    for (const d of dirs) {
      const nx = curr.x + d.x;
      const ny = curr.y + d.y;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && grid[ny][nx] === 1 && distGrid[ny][nx] === -1) {
        distGrid[ny][nx] = curr.d + 1;
        queue.push({x: nx, y: ny, d: curr.d + 1});
      }
    }
  }

  const exit = { x: furthest.x, y: furthest.y };

  // Place embers in dead ends or distributed cells
  const emberCount = level === 1 ? 3 : (level === 2 ? 4 : 5);
  const embers = [];
  const pool = [...deadEnds];
  // If not enough dead ends, add other random open cells
  if (pool.length < emberCount) {
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        if (grid[y][x] === 1 && !(x === startX && y === startY) && !(x === exit.x && y === exit.y)) {
          pool.push({x, y});
        }
      }
    }
  }
  rng.shuffle(pool);
  for (let i = 0; i < Math.min(emberCount, pool.length); i++) {
    embers.push({ x: pool[i].x, y: pool[i].y, collected: false });
  }

  // Place switch and gate / door
  let switchObj = null;
  let doorObj = null;
  // Find a nice spot for switch and door
  if (pool.length > emberCount + 1) {
    const sPos = pool[emberCount];
    const dPos = pool[emberCount + 1];
    switchObj = { x: sPos.x, y: sPos.y, activated: false };
    doorObj = { x: dPos.x, y: dPos.y, open: false };
    // Make door location an actual wall that blocks until opened, or a special tile
    grid[dPos.y][dPos.x] = 2; // 2 = door
  }

  return {
    width: cols,
    height: rows,
    grid,
    start: { x: startX, y: startY },
    exit,
    embers,
    switchObj,
    doorObj
  };
}
