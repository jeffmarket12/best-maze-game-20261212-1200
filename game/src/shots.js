import { generateMaze } from './maze.js';
import { Player } from './player.js';
import { WispManager } from './wisps.js';
import { LEVELS } from './levels.js';
import { CONFIG } from './config.js';

export function setupShot(shotName, seedNum, game) {
  const seed = seedNum || 1;
  const state = game.state;

  if (shotName === 'start') {
    state.screen = 'title';
    state.levelIdx = 0;
    const lvl = LEVELS[0];
    CONFIG.tileSize = Math.floor(Math.min(900 / lvl.width, 600 / lvl.height));
    CONFIG.offsetX = 24 + Math.floor((900 - CONFIG.tileSize * lvl.width) / 2);
    CONFIG.offsetY = 96 + Math.floor((600 - CONFIG.tileSize * lvl.height) / 2);

    game.maze = generateMaze(lvl.width, lvl.height, lvl.seed, lvl.level);
    game.player = new Player(game.maze.start.x, game.maze.start.y);
    game.wispManager = new WispManager(lvl.wisps, game.maze, lvl.seed);
    state.timeSeconds = 0;
    game.visited = Array(game.maze.height).fill(0).map(() => Array(game.maze.width).fill(true));
  } else if (shotName === 'play') {
    state.screen = 'play';
    state.levelIdx = 0;
    const lvl = LEVELS[0];
    CONFIG.tileSize = Math.floor(Math.min(900 / lvl.width, 600 / lvl.height));
    CONFIG.offsetX = 24 + Math.floor((900 - CONFIG.tileSize * lvl.width) / 2);
    CONFIG.offsetY = 96 + Math.floor((600 - CONFIG.tileSize * lvl.height) / 2);

    game.maze = generateMaze(lvl.width, lvl.height, lvl.seed, lvl.level);
    game.player = new Player(game.maze.start.x, game.maze.start.y);
    let openX = game.maze.start.x + 1;
    let openY = game.maze.start.y;
    if (openX < game.maze.width && game.maze.grid[openY][openX] !== 0) {
      game.player.setTile(openX, openY);
    } else {
      game.player.setTile(game.maze.start.x, game.maze.start.y);
    }
    game.player.steps = 132;

    game.wispManager = new WispManager(lvl.wisps, game.maze, lvl.seed);
    state.timeSeconds = 47;
    if (game.maze.embers.length > 0) {
      game.maze.embers[0].collected = true;
    }

    game.visited = Array(game.maze.height).fill(0).map(() => Array(game.maze.width).fill(false));
    for (let y = 0; y < game.maze.height; y++) {
      for (let x = 0; x < game.maze.width; x++) {
        if (game.maze.grid[y][x] !== 0 && (Math.hypot(x - game.player.x, y - game.player.y) <= 4 || (x <= 6 && y <= 6))) {
          game.visited[y][x] = true;
        }
      }
    }
  } else if (shotName === 'chase') {
    state.screen = 'play';
    state.levelIdx = 1;
    const lvl = LEVELS[1]; // Level 2: 21x21
    CONFIG.tileSize = Math.floor(Math.min(900 / lvl.width, 600 / lvl.height));
    CONFIG.offsetX = 24 + Math.floor((900 - CONFIG.tileSize * lvl.width) / 2);
    CONFIG.offsetY = 96 + Math.floor((600 - CONFIG.tileSize * lvl.height) / 2);

    game.maze = generateMaze(lvl.width, lvl.height, lvl.seed, lvl.level);
    game.player = new Player(game.maze.start.x, game.maze.start.y);
    let px = game.maze.start.x + 2;
    let py = game.maze.start.y;
    if (px < game.maze.width && game.maze.grid[py][px] !== 0) {
      game.player.setTile(px, py);
    }
    game.player.steps = 195;

    game.wispManager = new WispManager(lvl.wisps, game.maze, lvl.seed);
    // Wisp 2 cells from player (approx 2 tiles away)
    if (game.wispManager.wisps.length > 0) {
      const wx = Math.min(game.maze.width - 1, game.player.x + 2);
      const wy = game.player.y;
      game.wispManager.wisps[0].x = wx;
      game.wispManager.wisps[0].y = wy;
      const ts = CONFIG.tileSize;
      game.wispManager.wisps[0].pixelX = CONFIG.offsetX + wx * ts + ts / 2;
      game.wispManager.wisps[0].pixelY = CONFIG.offsetY + wy * ts + ts / 2;
    }

    state.timeSeconds = 74;
    if (game.maze.embers.length > 1) {
      game.maze.embers[0].collected = true;
      game.maze.embers[1].collected = true;
    }

    // Set visited such that MAP% is 55-70% (~62% of open cells visited)
    game.visited = Array(game.maze.height).fill(0).map(() => Array(game.maze.width).fill(false));
    let openCount = 0;
    let visitedCount = 0;
    for (let y = 0; y < game.maze.height; y++) {
      for (let x = 0; x < game.maze.width; x++) {
        if (game.maze.grid[y][x] !== 0) {
          openCount++;
          const dist = Math.hypot(x - game.player.x, y - game.player.y);
          if (dist <= 10 || (x + y * 7) % 3 !== 0) {
            game.visited[y][x] = true;
            visitedCount++;
          }
        }
      }
    }
  } else if (shotName === 'end') {
    state.screen = 'win';
    state.levelIdx = 0;
    const lvl = LEVELS[0];
    CONFIG.tileSize = Math.floor(Math.min(900 / lvl.width, 600 / lvl.height));
    CONFIG.offsetX = 24 + Math.floor((900 - CONFIG.tileSize * lvl.width) / 2);
    CONFIG.offsetY = 96 + Math.floor((600 - CONFIG.tileSize * lvl.height) / 2);

    game.maze = generateMaze(lvl.width, lvl.height, lvl.seed, lvl.level);
    game.player = new Player(game.maze.start.x, game.maze.start.y);
    game.player.steps = 210;
    game.wispManager = new WispManager(lvl.wisps, game.maze, lvl.seed);
    state.timeSeconds = 88;
    game.visited = Array(game.maze.height).fill(0).map(() => Array(game.maze.width).fill(true));
    game.maze.embers.forEach(e => e.collected = true);
  }
}
