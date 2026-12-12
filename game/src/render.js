import { CONFIG } from './config.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  clear() {
    this.ctx.fillStyle = CONFIG.colors.bg;
    this.ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }

  drawMaze(maze, visitedCells, player) {
    const ts = CONFIG.tileSize;
    const ox = CONFIG.offsetX;
    const oy = CONFIG.offsetY;
    const cols = maze.width;
    const rows = maze.height;

    // Draw floor & walls
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = ox + x * ts;
        const py = oy + y * ts;
        const tile = maze.grid[y][x];
        const isVisited = visitedCells[y] && visitedCells[y][x];

        const distToPlayer = Math.hypot(px + ts/2 - player.pixelX, py + ts/2 - player.pixelY);
        const inLight = distToPlayer <= player.lightRadius + ts;

        if (tile === 0) {
          if (inLight || isVisited) {
            this.ctx.fillStyle = CONFIG.colors.wallSide;
            this.ctx.fillRect(px, py, ts, ts);
            this.ctx.fillStyle = CONFIG.colors.wallTop;
            this.ctx.fillRect(px, py, ts, Math.max(2, Math.floor(ts * 0.15)));
          } else {
            this.ctx.fillStyle = '#0f172a';
            this.ctx.fillRect(px, py, ts, ts);
            this.ctx.fillStyle = '#1e293b';
            this.ctx.fillRect(px, py, ts, Math.max(2, Math.floor(ts * 0.1)));
          }
        } else {
          if (inLight) {
            this.ctx.fillStyle = isVisited ? '#172554' : CONFIG.colors.floor;
            this.ctx.fillRect(px, py, ts, ts);
            this.ctx.fillStyle = CONFIG.colors.floorGrid;
            this.ctx.fillRect(px + ts/2 - 1, py + ts/2 - 1, 2, 2);
          } else if (isVisited) {
            this.ctx.fillStyle = '#0f172a';
            this.ctx.fillRect(px, py, ts, ts);
          } else {
            this.ctx.fillStyle = '#080c14';
            this.ctx.fillRect(px, py, ts, ts);
          }
        }

        // Draw door
        if (tile === 2 && (inLight || isVisited)) {
          const open = maze.doorObj && maze.doorObj.open;
          this.ctx.fillStyle = open ? CONFIG.colors.doorOpen : CONFIG.colors.doorClosed;
          this.ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8);
          this.ctx.fillStyle = '#f59e0b';
          this.ctx.font = `bold ${Math.max(10, Math.floor(ts * 0.35))}px sans-serif`;
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(open ? 'OPEN' : 'LOCKED', px + ts/2, py + ts/2);
        }
      }
    }

    // Draw switch
    if (maze.switchObj) {
      const sx = ox + maze.switchObj.x * ts + ts/2;
      const sy = oy + maze.switchObj.y * ts + ts/2;
      const dist = Math.hypot(sx - player.pixelX, sy - player.pixelY);
      if (dist <= player.lightRadius + ts || (visitedCells[maze.switchObj.y] && visitedCells[maze.switchObj.y][maze.switchObj.x])) {
        this.ctx.fillStyle = maze.switchObj.activated ? CONFIG.colors.switchOn : CONFIG.colors.switchOff;
        this.ctx.beginPath();
        this.ctx.arc(sx, sy, Math.max(4, ts * 0.3), 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
      }
    }

    // Draw Embers
    for (const ember of maze.embers) {
      if (ember.collected) continue;
      const ex = ox + ember.x * ts + ts/2;
      const ey = oy + ember.y * ts + ts/2;
      const dist = Math.hypot(ex - player.pixelX, ey - player.pixelY);
      if (dist <= player.lightRadius + ts * 1.5 || (visitedCells[ember.y] && visitedCells[ember.y][ember.x])) {
        this.ctx.fillStyle = CONFIG.colors.ember;
        this.ctx.beginPath();
        this.ctx.arc(ex, ey, Math.max(3, ts * 0.25), 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = CONFIG.colors.emberGlow;
        this.ctx.beginPath();
        this.ctx.arc(ex, ey, Math.max(1, ts * 0.12), 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    // Draw Exit Portal - ALWAYS visible with golden pulsing glow & label
    const pxExit = ox + maze.exit.x * ts + ts/2;
    const pyExit = oy + maze.exit.y * ts + ts/2;
    const allEmbersCollected = maze.embers.every(e => e.collected);
    
    this.ctx.fillStyle = allEmbersCollected ? CONFIG.colors.portal : CONFIG.colors.portalLocked;
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, Math.max(6, ts * 0.45), 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2.5;
    this.ctx.stroke();

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = `bold ${Math.max(9, Math.floor(ts * 0.3))}px sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(allEmbersCollected ? 'EXIT' : 'LOCKED', pxExit, pyExit);
  }

  drawPlayer(player) {
    const ts = CONFIG.tileSize;
    this.ctx.fillStyle = CONFIG.colors.playerGlow;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, Math.max(4, ts * 0.35), 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = CONFIG.colors.player;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, Math.max(2, ts * 0.2), 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawWisps(wispManager, player) {
    const ts = CONFIG.tileSize;
    for (const wisp of wispManager.wisps) {
      const dist = Math.hypot(wisp.pixelX - player.pixelX, wisp.pixelY - player.pixelY);
      if (dist <= player.lightRadius + ts * 1.5) {
        this.ctx.fillStyle = CONFIG.colors.wisp;
        this.ctx.beginPath();
        this.ctx.arc(wisp.pixelX, wisp.pixelY, Math.max(3, ts * 0.3), 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = CONFIG.colors.wispCore;
        this.ctx.beginPath();
        this.ctx.arc(wisp.pixelX, wisp.pixelY, Math.max(1, ts * 0.15), 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
  }

  drawFogOverlay(player) {
    const grad = this.ctx.createRadialGradient(
      player.pixelX, player.pixelY, player.lightRadius * 0.3,
      player.pixelX, player.pixelY, player.lightRadius * 1.1
    );
    grad.addColorStop(0, 'rgba(11, 15, 25, 0)');
    grad.addColorStop(0.65, 'rgba(11, 15, 25, 0.6)');
    grad.addColorStop(1, 'rgba(11, 15, 25, 0.88)');

    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }

  drawMinimap(maze, visitedCells, player) {
    const mapWidth = 308;
    const mapHeight = 308;
    const mapX = 948;
    const mapY = 96;
    const ts = Math.min(mapWidth / maze.width, mapHeight / maze.height);

    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(mapX, mapY, mapWidth, mapHeight);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(mapX, mapY, mapWidth, mapHeight);

    // MAP label
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 14px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText('MAP', mapX + 12, mapY + 8);

    const gridOffsetX = mapX + (mapWidth - maze.width * ts) / 2;
    const gridOffsetY = mapY + 30 + (mapHeight - 30 - maze.height * ts) / 2;

    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const isVisited = visitedCells[y] && visitedCells[y][x];
        if (isVisited) {
          this.ctx.fillStyle = '#38bdf8';
          this.ctx.fillRect(gridOffsetX + x * ts, gridOffsetY + y * ts, Math.max(1, ts), Math.max(1, ts));
        } else if (maze.grid[y][x] === 1) {
          this.ctx.fillStyle = '#1e293b';
          this.ctx.fillRect(gridOffsetX + x * ts, gridOffsetY + y * ts, Math.max(1, ts), Math.max(1, ts));
        }
      }
    }

    // Player on minimap
    this.ctx.fillStyle = '#fde047';
    this.ctx.beginPath();
    this.ctx.arc(gridOffsetX + player.x * ts + ts/2, gridOffsetY + player.y * ts + ts/2, 3, 0, Math.PI * 2);
    this.ctx.fill();

    // Exit on minimap
    this.ctx.fillStyle = '#10b981';
    this.ctx.fillRect(gridOffsetX + maze.exit.x * ts, gridOffsetY + maze.exit.y * ts, Math.max(2, ts * 1.2), Math.max(2, ts * 1.2));

    // Legend & help box below minimap
    const legendX = 948;
    const legendY = 420;
    const legendW = 308;
    const legendH = 276;
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    this.ctx.fillRect(legendX, legendY, legendW, legendH);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(legendX, legendY, legendW, legendH);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 14px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText('CONTROLS & OBJECTIVE', legendX + 16, legendY + 16);

    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.font = '13px sans-serif';
    const lines = [
      '• Move: Arrow Keys or WASD',
      '• Pause: P  |  Restart: R',
      '• Objective: Guide firefly through',
      '  dark labyrinth.',
      '• Collect all glowing embers to',
      '  unlock golden exit portal.',
      '• Avoid wandering wisps (+10s).',
      '• Minimap fills as you explore.'
    ];
    let ly = legendY + 45;
    for (const line of lines) {
      this.ctx.fillText(line, legendX + 16, ly);
      this.ctx.fillText(line, legendX + 16, ly); // slight punch if needed
      ly += 22;
    }
  }

  drawHUD(level, timeSeconds, steps, embersCount, totalEmbers, mapPercent, score, message) {
    // Top bar full width-ish: x=24..924, y=16..80
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    this.ctx.fillRect(24, 16, 900, 64);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(24, 16, 900, 64);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 22px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';

    const mins = String(Math.floor(timeSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(timeSeconds % 60)).padStart(2, '0');

    const text = `LEVEL: ${level}   TIME: ${mins}:${secs}   STEPS: ${steps}   EMBERS: ${embersCount}/${totalEmbers}   MAP%: ${mapPercent}%`;
    this.ctx.fillText(text, 44, 48);

    if (message) {
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 22px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(message, CONFIG.width / 2, CONFIG.height / 2);
    }
  }

  drawTitleScreen() {
    // Semi-transparent rounded/rect panel centered so lit maze visible around it
    const pw = 720;
    const ph = 420;
    const px = (CONFIG.width - pw) / 2;
    const py = (CONFIG.height - ph) / 2;

    this.ctx.fillStyle = 'rgba(11, 15, 25, 0.85)';
    this.ctx.fillRect(px, py, pw, ph);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(px, py, pw, ph);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 46px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('LUMEN LABYRINTH', CONFIG.width / 2, py + 70);

    this.ctx.fillStyle = '#fde047';
    this.ctx.font = '18px sans-serif';
    this.ctx.fillText('Guide the firefly through the dark labyrinth.', CONFIG.width / 2, py + 140);
    this.ctx.fillText('Collect all glowing embers to unlock the golden exit portal.', CONFIG.width / 2, py + 175);
    this.ctx.fillText('Avoid wandering wisps (+10s penalty). Minimap fills as you explore.', CONFIG.width / 2, py + 210);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 22px sans-serif';
    this.ctx.fillText('PRESS ENTER OR CLICK TO START', CONFIG.width / 2, py + 320);
  }

  drawWinScreen(level, timeSeconds, steps, embersCount, totalEmbers, mapPercent, isFinalVictory) {
    const pw = 720;
    const ph = 400;
    const px = (CONFIG.width - pw) / 2;
    const py = (CONFIG.height - ph) / 2;

    this.ctx.fillStyle = 'rgba(11, 15, 25, 0.9)';
    this.ctx.fillRect(px, py, pw, ph);
    this.ctx.strokeStyle = '#10b981';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(px, py, pw, ph);

    this.ctx.fillStyle = '#10b981';
    this.ctx.font = 'bold 42px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(isFinalVictory ? 'VICTORY - MAZE CONQUERED!' : `LEVEL ${level} COMPLETE!`, CONFIG.width / 2, py + 80);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '20px sans-serif';
    const mins = String(Math.floor(timeSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(timeSeconds % 60)).padStart(2, '0');
    this.ctx.fillText(`Time: ${mins}:${secs}   Steps: ${steps}   Embers: ${embersCount}/${totalEmbers}   Map%: ${mapPercent}%`, CONFIG.width / 2, py + 150);

    this.ctx.fillStyle = '#fde047';
    this.ctx.font = 'bold 26px sans-serif';
    this.ctx.fillText('★ ★ ★ (3 STARS)', CONFIG.width / 2, py + 210);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 20px sans-serif';
    this.ctx.fillText(isFinalVictory ? 'PRESS ENTER TO RESTART GAME' : 'PRESS ENTER FOR NEXT LEVEL', CONFIG.width / 2, py + 300);
  }
}
