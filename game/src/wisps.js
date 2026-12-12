import { RNG } from './random.js';
import { CONFIG } from './config.js';

export class WispManager {
  constructor(count, maze, seed) {
    this.rng = new RNG(seed + 999);
    this.wisps = [];
    const ts = CONFIG.tileSize;
    
    const openCells = [];
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        if (maze.grid[y][x] === 1 && (Math.abs(x - maze.start.x) + Math.abs(y - maze.start.y) > 5)) {
          openCells.push({x, y});
        }
      }
    }
    this.rng.shuffle(openCells);

    for (let i = 0; i < count && openCells.length > 0; i++) {
      const pos = openCells.pop();
      this.wisps.push({
        x: pos.x,
        y: pos.y,
        pixelX: CONFIG.offsetX + pos.x * ts + ts / 2,
        pixelY: CONFIG.offsetY + pos.y * ts + ts / 2,
        targetX: pos.x,
        targetY: pos.y,
        timer: this.rng.range(0, 2),
        speed: 3.5
      });
    }
  }

  update(dt, player, maze) {
    const ts = CONFIG.tileSize;
    for (const wisp of this.wisps) {
      wisp.timer -= dt;
      const targetPxX = CONFIG.offsetX + wisp.targetX * ts + ts / 2;
      const targetPxY = CONFIG.offsetY + wisp.targetY * ts + ts / 2;
      wisp.pixelX += (targetPxX - wisp.pixelX) * Math.min(1, 8 * dt);
      wisp.pixelY += (targetPxY - wisp.pixelY) * Math.min(1, 8 * dt);

      if (wisp.timer <= 0) {
        wisp.timer = 1.2;
        const dist = Math.abs(wisp.x - player.x) + Math.abs(wisp.y - player.y);
        if (dist <= 6) {
          const neighbors = [];
          const dirs = [{x:0, y:-1}, {x:0, y:1}, {x:-1, y:0}, {x:1, y:0}];
          for (const d of dirs) {
            const nx = wisp.x + d.x;
            const ny = wisp.y + d.y;
            if (nx >= 0 && nx < maze.width && ny >= 0 && ny < maze.height && maze.grid[ny][nx] !== 0) {
              const dPlayer = Math.abs(nx - player.x) + Math.abs(ny - player.y);
              neighbors.push({nx, ny, dPlayer});
            }
          }
          if (neighbors.length > 0) {
            neighbors.sort((a, b) => a.dPlayer - b.dPlayer);
            wisp.x = neighbors[0].nx;
            wisp.y = neighbors[0].ny;
            wisp.targetX = wisp.x;
            wisp.targetY = wisp.y;
          }
        } else {
          const neighbors = [];
          const dirs = [{x:0, y:-1}, {x:0, y:1}, {x:-1, y:0}, {x:1, y:0}];
          for (const d of dirs) {
            const nx = wisp.x + d.x;
            const ny = wisp.y + d.y;
            if (nx >= 0 && nx < maze.width && ny >= 0 && ny < maze.height && maze.grid[ny][nx] !== 0) {
              neighbors.push({nx, ny});
            }
          }
          if (neighbors.length > 0) {
            const next = this.rng.choice(neighbors);
            wisp.x = next.nx;
            wisp.y = next.ny;
            wisp.targetX = wisp.x;
            wisp.targetY = wisp.y;
          }
        }
      }
    }
  }
}
