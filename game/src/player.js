import { CONFIG } from './config.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    const ts = CONFIG.tileSize;
    this.pixelX = CONFIG.offsetX + x * ts + ts / 2;
    this.pixelY = CONFIG.offsetY + y * ts + ts / 2;
    this.steps = 0;
    this.lightRadius = ts * 3.5;
    this.invulnerableTimer = 0;
  }

  setTile(x, y) {
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    const ts = CONFIG.tileSize;
    this.pixelX = CONFIG.offsetX + x * ts + ts / 2;
    this.pixelY = CONFIG.offsetY + y * ts + ts / 2;
  }

  update(dt, maze) {
    const ts = CONFIG.tileSize;
    const targetPxX = CONFIG.offsetX + this.targetX * ts + ts / 2;
    const targetPxY = CONFIG.offsetY + this.targetY * ts + ts / 2;
    const speed = 15;
    this.pixelX += (targetPxX - this.pixelX) * Math.min(1, speed * dt);
    this.pixelY += (targetPxY - this.pixelY) * Math.min(1, speed * dt);

    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
    }
  }

  isMoving() {
    const ts = CONFIG.tileSize;
    const targetPxX = CONFIG.offsetX + this.targetX * ts + ts / 2;
    const targetPxY = CONFIG.offsetY + this.targetY * ts + ts / 2;
    return Math.abs(this.pixelX - targetPxX) > 0.5 ||
           Math.abs(this.pixelY - targetPxY) > 0.5;
  }

  moveTo(nx, ny, maze) {
    if (nx < 0 || nx >= maze.width || ny < 0 || ny >= maze.height) return false;
    const tile = maze.grid[ny][nx];
    if (tile === 0) return false; // wall
    if (tile === 2 && maze.doorObj && !maze.doorObj.open) return false;

    this.targetX = nx;
    this.targetY = ny;
    this.x = nx;
    this.y = ny;
    this.steps++;
    return true;
  }
}
