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

    // Draw floor & walls with conditional solid stone edges
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = ox + x * ts;
        const py = oy + y * ts;
        const tile = maze.grid[y][x];
        const isVisited = visitedCells[y] && visitedCells[y][x];

        const distToPlayer = Math.hypot(px + ts/2 - player.pixelX, py + ts/2 - player.pixelY);
        const inLight = isTitle || distToPlayer <= player.lightRadius + ts * 2.5;

        if (tile === 0) {
          // Wall: solid indigo-stone
          this.ctx.fillStyle = '#1e293b';
          this.ctx.fillRect(px, py, ts, ts);
          this.ctx.fillStyle = '#2b3a5f';
          this.ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);

          // Conditional edge highlights only where wall faces open floor
          const topOpen = (y === 0 || maze.grid[y - 1][x] !== 0);
          const leftOpen = (x === 0 || maze.grid[y][x - 1] !== 0);
          const bottomOpen = (y === rows - 1 || maze.grid[y + 1][x] !== 0);
          const rightOpen = (x === cols - 1 || maze.grid[y][x + 1] !== 0);

          if (topOpen) {
            this.ctx.fillStyle = '#38bdf8';
            this.ctx.fillRect(px, py, ts, Math.max(2, Math.floor(ts * 0.15)));
          }
          if (leftOpen) {
            this.ctx.fillStyle = '#38bdf8';
            this.ctx.fillRect(px, py, Math.max(2, Math.floor(ts * 0.15)), ts);
          }
          if (bottomOpen) {
            this.ctx.fillStyle = '#0f172a';
            this.ctx.fillRect(px, py + ts - 2, ts, 2);
          }
          if (rightOpen) {
            this.ctx.fillStyle = '#0f172a';
            this.ctx.fillRect(px + ts - 2, py, 2, ts);
          }
        } else {
          // Floor: brighter warm indigo when visited vs unvisited
          if (isVisited || inLight || isTitle) {
            this.ctx.fillStyle = isVisited ? '#1d2f6e' : '#0f172a';
            this.ctx.fillRect(px, py, ts, ts);
            this.ctx.fillStyle = isVisited ? '#3b82f6' : '#1e293b';
            this.ctx.fillRect(px + ts/2 - 1, py + ts/2 - 1, 2, 2);
          } else {
            this.ctx.fillStyle = '#080c14';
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
      this.ctx.arc(sx, sy, Math.max(5, ts * 0.3), 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  drawEmbersAndPortals(maze) {
    const ts = CONFIG.tileSize;
    const ox = CONFIG.offsetX;
    const oy = CONFIG.offsetY;

    // Draw Embers
    for (const ember of maze.embers) {
      if (ember.collected) continue;
      const ex = ox + ember.x * ts + ts/2;
      const ey = oy + ember.y * ts + ts/2;

      const grad = this.ctx.createRadialGradient(ex, ey, 2, ex, ey, ts * 0.8);
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.9)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, ts * 0.8, 0, Math.PI * 2);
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

    // Draw Exit Portal
    const pxExit = ox + maze.exit.x * ts + ts/2;
    const pyExit = oy + maze.exit.y * ts + ts/2;
    const allEmbersCollected = maze.embers.every(e => e.collected);

    const grad = this.ctx.createRadialGradient(pxExit, pyExit, 4, pxExit, pyExit, ts * 1.8);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
    grad.addColorStop(0.5, 'rgba(16, 185, 129, 0.7)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    this.ctx.fillStyle = grad;
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, ts * 1.8, 0, Math.PI * 2);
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
    const halo = this.ctx.createRadialGradient(player.pixelX, player.pixelY, 2, player.pixelX, player.pixelY, player.lightRadius * 1.3);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.5)');
    halo.addColorStop(0.5, 'rgba(253, 224, 71, 0.2)');
    halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
    this.ctx.fillStyle = halo;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, player.lightRadius * 1.3, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = 'rgba(254, 240, 138, 0.6)';
    this.ctx.beginPath();
    this.ctx.ellipse(player.pixelX - 8, player.pixelY - 4, 7, 4, -0.4, 0, Math.PI * 2);
    this.ctx.ellipse(player.pixelX + 8, player.pixelY - 4, 7, 4, 0.4, 0, Math.PI * 2);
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
      const grad = this.ctx.createRadialGradient(wisp.pixelX, wisp.pixelY, 2, wisp.pixelX, wisp.pixelY, ts * 1.2);
      grad.addColorStop(0, 'rgba(168, 85, 247, 0.8)');
      grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, ts * 1.2, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = CONFIG.colors.wisp;
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, Math.max(6, ts * 0.42), 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = CONFIG.colors.wispCore;
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, Math.max(2, ts * 0.18), 0, Math.PI * 2);
      this.ctx.fill();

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
    grad.addColorStop(0, 'rgba(8, 12, 20, 0)');
    grad.addColorStop(0.5, 'rgba(8, 12, 20, 0.2)');
    grad.addColorStop(1, 'rgba(8, 12, 20, 0.55)');

    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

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
          this.ctx.fillStyle = isWall ? '#080c14' : '#162032';
          this.ctx.fillRect(gridOffsetX + x * ts, gridOffsetY + y * ts, Math.max(1, ts), Math.max(1, ts));
        }
      }
    }

    this.ctx.fillStyle = '#10b981';
    this.ctx.fillRect(gridOffsetX + maze.exit.x * ts, gridOffsetY + maze.exit.y * ts, Math.max(2, ts * 1.2), Math.max(2, ts * 1.2));

    this.ctx.fillStyle = '#fde047';
    this.ctx.beginPath();
    this.ctx.arc(gridOffsetX + player.x * ts + ts/2, gridOffsetY + player.y * ts + ts/2, Math.max(2, ts * 0.6), 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.restore();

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

  drawHUD(level, timeSeconds, steps, embersCount, totalEmbers, mapPercent, score, message, isTitle = false) {
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    this.ctx.fillRect(24, 16, 900, 64);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(24, 16, 900, 64);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 22px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';

    if (isTitle) {
      // Clean status text for title bar without stats overlap
      this.ctx.fillText(`LUMEN LABYRINTH   •   PRESS ENTER TO START`, 44, 48);
    } else {
      const mins = String(Math.floor(timeSeconds / 60)).padStart(2, '0');
      const secs = String(Math.floor(timeSeconds % 60)).padStart(2, '0');
      const text = `LEVEL: ${level}   TIME: ${mins}:${secs}   STEPS: ${steps}   EMBERS: ${embersCount}/${totalEmbers}   MAP%: ${mapPercent}%`;
      this.ctx.fillText(text, 44, 48);
    }

    if (message) {
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 22px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(message, CONFIG.width / 2, CONFIG.height / 2);
    }
  }

  drawTitleScreen() {
    const pw = 900;
    const ph = 64;
    const px = 24;
    const py = 16;

    this.ctx.fillStyle = 'rgba(11, 15, 25, 0.92)';
    this.ctx.fillRect(px, py, pw, ph);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(px, py, pw, ph);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 22px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('LUMEN LABYRINTH', px + 24, py + ph / 2 - 10);

    this.ctx.fillStyle = '#fde047';
    this.ctx.font = '13px sans-serif';
    this.ctx.fillText('Guide firefly through labyrinth • Collect embers • Unlock exit portal', px + 24, py + ph / 2 + 12);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 15px sans-serif';
    this.ctx.textAlign = 'right';
    this.ctx.fillText('PRESS ENTER OR CLICK TO START', px + pw - 24, py + ph / 2);
  }

  drawWinScreen(level, timeSeconds, steps, embersCount, totalEmbers, mapPercent, isFinalVictory) {
    const pw = 680;
    const ph = 260;
    const px = 24 + (900 - pw) / 2;
    const py = 96 + (600 - ph) / 2;

    this.ctx.fillStyle = 'rgba(11, 15, 25, 0.95)';
    this.ctx.fillRect(px, py, pw, ph);
    this.ctx.strokeStyle = '#10b981';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(px, py, pw, ph);

    this.ctx.fillStyle = '#10b981';
    this.ctx.font = 'bold 32px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(isFinalVictory ? 'VICTORY - MAZE CONQUERED!' : `LEVEL ${level} COMPLETE!`, px + pw / 2, py + 50);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '18px sans-serif';
    const mins = String(Math.floor(timeSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(timeSeconds % 60)).padStart(2, '0');
    this.ctx.fillText(`Time: ${mins}:${secs}   Steps: ${steps}   Embers: ${embersCount}/${totalEmbers}   Map%: ${mapPercent}%`, px + pw / 2, py + 110);

    this.ctx.fillStyle = '#fde047';
    this.ctx.font = 'bold 24px sans-serif';
    this.ctx.fillText('★ ★ ★ (3 STARS)', px + pw / 2, py + 165);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 18px sans-serif';
    this.ctx.fillText(isFinalVictory ? 'PRESS ENTER TO RESTART GAME' : 'PRESS ENTER FOR NEXT LEVEL', px + pw / 2, py + 215);
  }
}
