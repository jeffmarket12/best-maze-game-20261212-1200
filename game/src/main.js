import { CONFIG } from './config.js';
import { generateMaze } from './maze.js';
import { LEVELS } from './levels.js';
import { Player } from './player.js';
import { WispManager } from './wisps.js';
import { Renderer } from './render.js';
import { SoundSystem } from './audio.js';
import { InputManager } from './input.js';
import { HUDManager } from './hud.js';
import { setupShot } from './shots.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.renderer = new Renderer(this.ctx);
    this.sound = new SoundSystem();
    this.hudManager = new HUDManager();

    this.state = {
      screen: 'title', // title, play, win
      levelIdx: 0,
      timeSeconds: 0,
      paused: false
    };

    this.loadLevel(0);

    this.input = new InputManager(
      this.canvas,
      (dx, dy) => this.handleMove(dx, dy),
      () => this.handleAction(),
      () => this.handlePause(),
      () => this.handleRestart()
    );

    // Check URL for shot mode
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = parseInt(params.get('seed') || '1', 10);
    if (shot) {
      setupShot(shot, seed, this);
      this.shotMode = true;
    }

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  loadLevel(idx) {
    this.state.levelIdx = idx;
    const lvl = LEVELS[idx];
    CONFIG.tileSize = Math.floor(Math.min(900 / lvl.width, 600 / lvl.height));
    CONFIG.offsetX = 24 + Math.floor((900 - CONFIG.tileSize * lvl.width) / 2);
    CONFIG.offsetY = 96 + Math.floor((600 - CONFIG.tileSize * lvl.height) / 2);

    this.maze = generateMaze(lvl.width, lvl.height, lvl.seed, lvl.level);
    this.player = new Player(this.maze.start.x, this.maze.start.y);
    this.wispManager = new WispManager(lvl.wisps, this.maze, lvl.seed);
    this.visited = Array(this.maze.height).fill(0).map(() => Array(this.maze.width).fill(false));
    this.updateVisited();
    this.state.timeSeconds = 0;
  }

  updateVisited() {
    const ts = CONFIG.tileSize;
    for (let y = 0; y < this.maze.height; y++) {
      for (let x = 0; x < this.maze.width; x++) {
        const px = CONFIG.offsetX + x * ts + ts/2;
        const py = CONFIG.offsetY + y * ts + ts/2;
        const dist = Math.hypot(px - this.player.pixelX, py - this.player.pixelY);
        if (dist <= this.player.lightRadius + ts) {
          this.visited[y][x] = true;
        }
      }
    }
  }

  getMapPercentage() {
    let totalOpen = 0;
    let visitedOpen = 0;
    for (let y = 0; y < this.maze.height; y++) {
      for (let x = 0; x < this.maze.width; x++) {
        if (this.maze.grid[y][x] !== 0) {
          totalOpen++;
          if (this.visited[y][x]) visitedOpen++;
        }
      }
    }
    return Math.round((visitedOpen / (totalOpen || 1)) * 100);
  }

  handleMove(dx, dy) {
    if (this.state.screen !== 'play' || this.state.paused) return;
    this.sound.init();

    const nx = this.player.x + dx;
    const ny = this.player.y + dy;

    if (this.player.moveTo(nx, ny, this.maze)) {
      this.sound.playStep();
      this.updateVisited();

      for (const ember of this.maze.embers) {
        if (!ember.collected && ember.x === this.player.x && ember.y === this.player.y) {
          ember.collected = true;
          this.sound.playEmber();
        }
      }

      if (this.maze.switchObj && !this.maze.switchObj.activated) {
        if (this.maze.switchObj.x === this.player.x && this.maze.switchObj.y === this.player.y) {
          this.maze.switchObj.activated = true;
          if (this.maze.doorObj) {
            this.maze.doorObj.open = true;
          }
          this.sound.playEmber();
        }
      }

      if (this.maze.exit.x === this.player.x && this.maze.exit.y === this.player.y) {
        const allEmbers = this.maze.embers.every(e => e.collected);
        if (allEmbers) {
          this.sound.playWin();
          if (this.state.levelIdx + 1 < LEVELS.length) {
            this.state.screen = 'win';
            this.isFinalVictory = false;
          } else {
            this.state.screen = 'win';
            this.isFinalVictory = true;
          }
        }
      }
    }
  }

  handleAction() {
    if (this.state.screen === 'title') {
      this.sound.init();
      this.state.screen = 'play';
    } else if (this.state.screen === 'win') {
      if (this.isFinalVictory) {
        this.loadLevel(0);
        this.state.screen = 'title';
      } else {
        this.loadLevel(this.state.levelIdx + 1);
        this.state.screen = 'play';
      }
    }
  }

  handlePause() {
    if (this.state.screen === 'play') {
      this.state.paused = !this.state.paused;
    }
  }

  handleRestart() {
    if (this.state.screen === 'play') {
      this.loadLevel(this.state.levelIdx);
    }
  }

  update(dt) {
    if (this.state.screen === 'play' && !this.state.paused && !this.shotMode) {
      this.state.timeSeconds += dt;
      this.player.update(dt, this.maze);
      this.wispManager.update(dt, this.player, this.maze);
      this.updateVisited();

      for (const wisp of this.wispManager.wisps) {
        const dist = Math.hypot(wisp.pixelX - this.player.pixelX, wisp.pixelY - this.player.pixelY);
        if (dist < 25 && this.player.invulnerableTimer <= 0) {
          this.state.timeSeconds += 10;
          this.player.invulnerableTimer = 2.0;
          this.sound.playWisp();
          this.player.setTile(this.maze.start.x, this.maze.start.y);
        }
      }
    }
  }

  render() {
    this.renderer.clear();

    if (this.state.screen === 'title') {
      this.renderer.drawMaze(this.maze, this.visited, this.player, true);
      this.renderer.drawEmbersAndPortals(this.maze);
      this.renderer.drawWisps(this.wispManager, this.player);
      this.renderer.drawPlayer(this.player);
      this.renderer.drawMinimap(this.maze, this.visited, this.player);
      this.renderer.drawHUD(LEVELS[this.state.levelIdx].level, 0, 0, 0, this.maze.embers.length, 35, 0, null, true);
      this.renderer.drawTitleScreen();
    } else if (this.state.screen === 'play') {
      this.renderer.drawMaze(this.maze, this.visited, this.player);
      this.renderer.drawWisps(this.wispManager, this.player);
      this.renderer.drawPlayer(this.player);
      this.renderer.drawFogOverlay(this.player);
      this.renderer.drawMinimap(this.maze, this.visited, this.player);

      const collectedEmbers = this.maze.embers.filter(e => e.collected).length;
      const mapPct = this.getMapPercentage();
      this.renderer.drawHUD(
        LEVELS[this.state.levelIdx].level,
        this.state.timeSeconds,
        this.player.steps,
        collectedEmbers,
        this.maze.embers.length,
        mapPct,
        0,
        this.state.paused ? 'PAUSED - PRESS P TO RESUME' : null,
        false
      );
    } else if (this.state.screen === 'win') {
      this.renderer.drawMaze(this.maze, this.visited, this.player, true);
      this.renderer.drawMinimap(this.maze, this.visited, this.player);
      const collectedEmbers = this.maze.embers.filter(e => e.collected).length;
      const mapPct = this.getMapPercentage();
      this.renderer.drawHUD(
        LEVELS[this.state.levelIdx].level,
        this.state.timeSeconds,
        this.player.steps,
        collectedEmbers,
        this.maze.embers.length,
        mapPct,
        0,
        null,
        false
      );
      this.renderer.drawWinScreen(
        LEVELS[this.state.levelIdx].level,
        this.state.timeSeconds,
        this.player.steps,
        collectedEmbers,
        this.maze.embers.length,
        mapPct,
        this.isFinalVictory
      );
    }

    if (this.shotMode) {
      window.__shotReady = true;
    }
  }

  loop(timestamp) {
    const dt = Math.min(0.1, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new Game();
});
