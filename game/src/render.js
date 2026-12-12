import { CONFIG } from './config.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.lastMaze = null;
  }

  clear() {
    this.ctx.fillStyle = CONFIG.colors.bg;
    this.ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }

  drawMaze(maze, visitedCells, player, isTitle = false) {
    this.lastMaze = maze;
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
        const inLight = isTitle || distToPlayer <= player.lightRadius + ts * 2.5;

        if (tile === 0) {
          // Walls: bright structure readable everywhere
          this.ctx.fillStyle = '#22304a';
          this.ctx.fillRect(px, py, ts, ts);
          this.ctx.fillStyle = '#38bdf8';
          this.ctx.fillRect(px, py, ts, Math.max(2, Math.floor(ts * 0.2)));
        } else {
          // Floors: bright visible
          if (isVisited || inLight || isTitle) {
            this.ctx.fillStyle = isVisited ? '#1d4ed8' : '#1e293b';
            this.ctx.fillRect(px, py, ts, ts);
            this.ctx.fillStyle = '#334155';
            this.ctx.fillRect(px + ts/2 - 1, py + ts/2 - 1, 2, 2);
          } else {
            this.ctx.fillStyle = '#172033';
            this.ctx.fillRect(px, py, ts, ts);
          }
        }

        // Draw door
        if (tile === 2) {
          const open = maze.doorObj && maze.doorObj.open;
          this.ctx.fillStyle = open ? CONFIG.colors.doorOpen : CONFIG.colors.doorClosed;
          this.ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8);
          this.ctx.fillStyle = '#fde047';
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
      this.ctx.fillStyle = maze.switchObj.activated ? CONFIG.colors.switchOn : CONFIG.colors.switchOff;
      this.ctx.beginPath();
      this.ctx.arc(sx, sy, Math.max(5, ts * 0.35), 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }

    // On title screen, draw embers and portal immediately (no fog)
    if (isTitle) {
      this.drawEmbersAndPortals(maze);
    }
  }

  drawEmbersAndPortals(maze) {
    if (!maze) return;
    const ts = CONFIG.tileSize;
    const ox = CONFIG.offsetX;
    const oy = CONFIG.offsetY;

    // Draw Embers with strong orange glow
    for (const ember of maze.embers) {
      if (ember.collected) continue;
      const ex = ox + ember.x * ts + ts/2;
      const ey = oy + ember.y * ts + ts/2;

      this.ctx.fillStyle = 'rgba(245, 158, 11, 0.5)';
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, Math.max(9, ts * 0.55), 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = CONFIG.colors.ember;
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, Math.max(4, ts * 0.3), 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = CONFIG.colors.emberGlow;
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, Math.max(2, ts * 0.15), 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Draw Exit Portal with strong golden radial glow + bold EXIT/LOCKED label
    const pxExit = ox + maze.exit.x * ts + ts/2;
    const pyExit = oy + maze.exit.y * ts + ts/2;
    const allEmbersCollected = maze.embers.every(e => e.collected);

    const grad = this.ctx.createRadialGradient(pxExit, pyExit, 4, pxExit, pyExit, ts * 1.5);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
    grad.addColorStop(0.5, 'rgba(16, 185, 129, 0.7)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    this.ctx.fillStyle = grad;
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, ts * 1.5, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.fillStyle = allEmbersCollected ? CONFIG.colors.portal : CONFIG.colors.portalLocked;
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, Math.max(8, ts * 0.55), 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 3;
    this.ctx.stroke();

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = `bold ${Math.max(11, Math.floor(ts * 0.35))}px sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(allEmbersCollected ? 'EXIT' : 'LOCKED', pxExit, pyExit);
  }

  drawPlayer(player) {
    const ts = CONFIG.tileSize;
    // Bigger warm firefly halo
    const halo = this.ctx.createRadialGradient(player.pixelX, player.pixelY, 2, player.pixelX, player.pixelY, player.lightRadius * 1.3);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.4)');
    halo.addColorStop(0.5, 'rgba(253, 224, 71, 0.18)');
    halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
    this.ctx.fillStyle = halo;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, player.lightRadius * 1.3, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = CONFIG.colors.playerGlow;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, Math.max(6, ts * 0.45), 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = CONFIG.colors.player;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, Math.max(3, ts * 0.25), 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawWisps(wispManager, player) {
    const ts = CONFIG.tileSize;
    for (const wisp of wispManager.wisps) {
      this.ctx.fillStyle = CONFIG.colors.wisp;
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, Math.max(5, ts * 0.38), 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = CONFIG.colors.wispCore;
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, Math.max(2, ts * 0.18), 0, Math.PI * 2);
      this.ctx.fill();

      // Eyes on wisp
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX - 3, wisp.pixelY - 2, 2, 0, Math.PI * 2);
      this.ctx.arc(wisp.pixelX + 3, wisp.pixelY - 2, 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#000000';
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX - 3, wisp.pixelY - 2, 1, 0, Math.PI * 2);
      this.ctx.arc(wisp.pixelX + 3, wisp.pixelY - 2, 1, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  drawFogOverlay(player) {
    const grad = this.ctx.createRadialGradient(
      player.pixelX, player.pixelY, player.lightRadius * 0.4,
      player.pixelX, player.pixelY, player.lightRadius * 1.3
    );
    grad.addColorStop(0, 'rgba(11, 15, 25, 0)');
    grad.addColorStop(0.5, 'rgba(11, 15, 25, 0.15)');
    grad.addColorStop(1, 'rgba(11, 15, 25, 0.45)');

    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

    // Draw embers and portal after fog so they glow brightly through fog
    if (this.lastMaze) {
      this.drawEmbersAndPortals(this.lastMaze);
    }
  }

  drawMinimap(maze, visitedCells, player) {
    const mapWidth = 308;
    const mapHeight = 308;
    const mapX = 948;
    const mapY = 96;
    const ts = Math.min((mapWidth - 24) / maze.width, (mapHeight - 44) / maze.height);

    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    this.ctx.fillRect(mapX, mapY, mapWidth, mapHeight);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(mapX, mapY, mapWidth, mapHeight);

    // MAP label
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 14px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText('MAP', mapX + 16, mapY + 12);

    const gridOffsetX = mapX + (mapWidth - maze.width * ts) / 2;
    const gridOffsetY = mapY + 36 + (mapHeight - 36 - maze.height * ts) / 2;

    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(mapX + 8, mapY + 34, mapWidth - 16, mapHeight - 42);
    this.ctx.clip();

    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const isVisited = visitedCells[y] && visitedCells[y][x];
        const isWall = maze.grid[y][x] === 0;
        if (isVisited) {
          this.ctx.fillStyle = isWall ? '#1e3a8a' : '#38bdf8';
          this.ctx.fillRect(gridOffsetX + x * ts, gridOffsetY + y * ts, Math.max(1, ts), Math.max(1, ts));
        } else {
          this.ctx.fillStyle = isWall ? '#0b0f19' : '#162032';
          this.ctx.fillRect(gridOffsetX + x * ts, gridOffsetY + y * ts, Math.max(1, ts), Math.max(1, ts));
        }
      }
    }

    // Exit on minimap
    this.ctx.fillStyle = '#10b981';
    this.ctx.fillRect(gridOffsetX + maze.exit.x * ts, gridOffsetY + maze.exit.y * ts, Math.max(2, ts * 1.2), Math.max(2, ts * 1.2));

    // Player on minimap
    this.ctx.fillStyle = '#fde047';
    this.ctx.beginPath();
    this.ctx.arc(gridOffsetX + player.x * ts + ts/2, gridOffsetY + player.y * ts + ts/2, Math.max(2, ts * 0.6), 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.restore();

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
      ly += 22;
    }
  }

  drawHUD(level, timeSeconds, steps, embersCount, totalEmbers, mapPercent, score, message) {
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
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
    const pw = 724;
    const ph = 200;
    const px = (900 - pw) / 2 + 24;
    const py = 120;

    this.ctx.fillStyle = 'rgba(11, 15, 25, 0.88)';
    this.ctx.fillRect(px, py, pw, ph);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(px, py, pw, ph);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 42px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('LUMEN LABYRINTH', px + pw / 2, py + 55);

    this.ctx.fillStyle = '#fde047';
    this.ctx.font = '16px sans-serif';
    this.ctx.fillText('Guide the firefly through the dark labyrinth. Collect embers & unlock exit.', px + pw / 2, py + 110);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 20px sans-serif';
    this.ctx.fillText('PRESS ENTER OR CLICK TO START', px + pw / 2, py + 160);
  }

  drawWinScreen(level, timeSeconds, steps, embersCount, totalEmbers, mapPercent, isFinalVictory) {
    const pw = 720;
    const ph = 380;
    const px = (CONFIG.width - pw) / 2;
    const py = (CONFIG.height - ph) / 2;

    this.ctx.fillStyle = 'rgba(11, 15, 25, 0.92)';
    this.ctx.fillRect(px, py, pw, ph);
    this.ctx.strokeStyle = '#10b981';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(px, py, pw, ph);

    this.ctx.fillStyle = '#10b981';
    this.ctx.font = 'bold 40px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(isFinalVictory ? 'VICTORY - MAZE CONQUERED!' : `LEVEL ${level} COMPLETE!`, CONFIG.width / 2, py + 70);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '20px sans-serif';
    const mins = String(Math.floor(timeSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(timeSeconds % 60)).padStart(2, '0');
    this.ctx.fillText(`Time: ${mins}:${secs}   Steps: ${steps}   Embers: ${embersCount}/${totalEmbers}   Map%: ${mapPercent}%`, CONFIG.width / 2, py + 140);

    this.ctx.fillStyle = '#fde047';
    this.ctx.font = 'bold 26px sans-serif';
    this.ctx.fillText('★ ★ ★ (3 STARS)', CONFIG.width / 2, py + 205);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 20px sans-serif';
    this.ctx.fillText(isFinalVictory ? 'PRESS ENTER TO RESTART GAME' : 'PRESS ENTER FOR NEXT LEVEL', CONFIG.width / 2, py + 290);
  }
}
