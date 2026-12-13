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
          // Floor: raise fog floor so unexplored maze structure is faintly visible (dark indigo #111827), visited clearly brighter
          if (isVisited || inLight || isTitle) {
            this.ctx.fillStyle = isVisited ? '#1d2f6e' : '#111827';
            this.ctx.fillRect(px, py, ts, ts);
            this.ctx.fillStyle = isVisited ? '#3b82f6' : '#1e293b';
            this.ctx.fillRect(px + ts/2 - 1, py + ts/2 - 1, 2, 2);
          } else {
            this.ctx.fillStyle = '#111827';
            this.ctx.fillRect(px, py, ts, ts);
            // Faint grid structure even in fog so maze reads as a maze
            this.ctx.strokeStyle = '#1e293b';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(px, py, ts, ts);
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

    // Draw Embers as collectible flames (teardrop/flame shape with warm glow)
    for (const ember of maze.embers) {
      if (ember.collected) continue;
      const ex = ox + ember.x * ts + ts/2;
      const ey = oy + ember.y * ts + ts/2;

      const grad = this.ctx.createRadialGradient(ex, ey, 2, ex, ey, ts * 0.9);
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.95)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, ts * 0.9, 0, Math.PI * 2);
      this.ctx.fill();

      // Flame / teardrop shape
      this.ctx.fillStyle = '#f59e0b';
      this.ctx.beginPath();
      this.ctx.moveTo(ex, ey - ts * 0.35);
      this.ctx.quadraticCurveTo(ex + ts * 0.3, ey, ex, ey + ts * 0.35);
      this.ctx.quadraticCurveTo(ex - ts * 0.3, ey, ex, ey - ts * 0.35);
      this.ctx.fill();

      this.ctx.fillStyle = '#fef08a';
      this.ctx.beginPath();
      this.ctx.arc(ex, ey + ts * 0.05, Math.max(2, ts * 0.15), 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Draw Exit Portal: golden ring portal, thick gold ring, swirling/radial inner glow, padlock glyph when locked, clear label below
    const pxExit = ox + maze.exit.x * ts + ts/2;
    const pyExit = oy + maze.exit.y * ts + ts/2;
    const allEmbersCollected = maze.embers.every(e => e.collected);

    const grad = this.ctx.createRadialGradient(pxExit, pyExit, 4, pxExit, pyExit, ts * 2.0);
    if (allEmbersCollected) {
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
      grad.addColorStop(0.5, 'rgba(52, 211, 153, 0.8)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
    } else {
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.8)');
      grad.addColorStop(0.5, 'rgba(239, 68, 68, 0.6)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    }
    this.ctx.fillStyle = grad;
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, ts * 2.0, 0, Math.PI * 2);
    this.ctx.fill();

    // Thick golden ring
    this.ctx.lineWidth = Math.max(4, ts * 0.15);
    this.ctx.strokeStyle = allEmbersCollected ? '#fde047' : '#eab308';
    this.ctx.fillStyle = allEmbersCollected ? 'rgba(16, 185, 129, 0.3)' : 'rgba(15, 23, 42, 0.8)';
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, Math.max(10, ts * 0.65), 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();

    // Inner swirling glow rings
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = allEmbersCollected ? '#34d399' : '#f87171';
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, Math.max(6, ts * 0.4), 0, Math.PI * 2);
    this.ctx.stroke();

    if (!allEmbersCollected) {
      // Small padlock glyph in center
      this.ctx.fillStyle = '#fde047';
      const pw_box = Math.max(6, ts * 0.3);
      const ph_box = Math.max(5, ts * 0.25);
      this.ctx.fillRect(pxExit - pw_box/2, pyExit, pw_box, ph_box);
      this.ctx.strokeStyle = '#fde047';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(pxExit, pyExit, pw_box * 0.4, Math.PI, Math.PI * 2);
      this.ctx.stroke();
    } else {
      // Star / glow in center
      this.ctx.fillStyle = '#fef08a';
      this.ctx.beginPath();
      this.ctx.arc(pxExit, pyExit, Math.max(4, ts * 0.2), 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Label below portal (never clipped)
    this.ctx.fillStyle = allEmbersCollected ? '#34d399' : '#fde047';
    this.ctx.font = `bold ${Math.max(10, Math.floor(ts * 0.32))}px sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';
    const labelText = allEmbersCollected ? 'EXIT — OPEN!' : 'EXIT — LOCKED';
    this.ctx.fillText(labelText, pxExit, pyExit + Math.max(12, ts * 0.75));
  }

  drawPlayer(player) {
    const ts = CONFIG.tileSize;

    // Light halo
    const halo = this.ctx.createRadialGradient(player.pixelX, player.pixelY, 2, player.pixelX, player.pixelY, player.lightRadius * 1.3);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    halo.addColorStop(0.5, 'rgba(253, 224, 71, 0.25)');
    halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
    this.ctx.fillStyle = halo;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, player.lightRadius * 1.3, 0, Math.PI * 2);
    this.ctx.fill();

    // Short fading light trail behind player
    const trailGrad = this.ctx.createRadialGradient(player.pixelX - 10, player.pixelY, 2, player.pixelX - 16, player.pixelY, 22);
    trailGrad.addColorStop(0, 'rgba(253, 224, 71, 0.4)');
    trailGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    this.ctx.fillStyle = trailGrad;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX - 12, player.pixelY, 14, 0, Math.PI * 2);
    this.ctx.fill();

    // Translucent wings
    this.ctx.fillStyle = 'rgba(254, 240, 138, 0.65)';
    this.ctx.beginPath();
    this.ctx.ellipse(player.pixelX - 8, player.pixelY - 5, 8, 4, -0.3, 0, Math.PI * 2);
    this.ctx.ellipse(player.pixelX + 8, player.pixelY - 5, 8, 4, 0.3, 0, Math.PI * 2);
    this.ctx.fill();

    // Dark head
    this.ctx.fillStyle = '#78350f';
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY - Math.max(4, ts * 0.2), Math.max(3, ts * 0.16), 0, Math.PI * 2);
    this.ctx.fill();

    // Glowing amber abdomen
    const glowGrad = this.ctx.createRadialGradient(player.pixelX, player.pixelY, 1, player.pixelX, player.pixelY, Math.max(6, ts * 0.45));
    glowGrad.addColorStop(0, '#fef08a');
    glowGrad.addColorStop(0.6, '#f59e0b');
    glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    this.ctx.fillStyle = glowGrad;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, Math.max(6, ts * 0.45), 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#ffffff';
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, Math.max(2, ts * 0.2), 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawWisps(wispManager, player) {
    const ts = CONFIG.tileSize;
    for (const wisp of wispManager.wisps) {
      // Wisps: larger with clear ghost-like body, two white eyes, purple glow
      const grad = this.ctx.createRadialGradient(wisp.pixelX, wisp.pixelY, 2, wisp.pixelX, wisp.pixelY, ts * 1.6);
      grad.addColorStop(0, 'rgba(168, 85, 247, 0.85)');
      grad.addColorStop(0.6, 'rgba(126, 34, 206, 0.4)');
      grad.addColorStop(1, 'rgba(126, 34, 206, 0)');
      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, ts * 1.6, 0, Math.PI * 2);
      this.ctx.fill();

      // Ghost-like body (bell/oval shape)
      this.ctx.fillStyle = '#9333ea';
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY - 2, Math.max(9, ts * 0.55), Math.PI, Math.PI * 2, false);
      this.ctx.lineTo(wisp.pixelX + Math.max(9, ts * 0.55), wisp.pixelY + Math.max(8, ts * 0.5));
      // Wavy bottom
      this.ctx.quadraticCurveTo(wisp.pixelX + 3, wisp.pixelY + Math.max(12, ts * 0.7), wisp.pixelX, wisp.pixelY + Math.max(8, ts * 0.5));
      this.ctx.quadraticCurveTo(wisp.pixelX - 3, wisp.pixelY + Math.max(12, ts * 0.7), wisp.pixelX - Math.max(9, ts * 0.55), wisp.pixelY + Math.max(8, ts * 0.5));
      this.ctx.closePath();
      this.ctx.fill();

      // Two white glowing eyes
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX - 3, wisp.pixelY - 3, 2.5, 0, Math.PI * 2);
      this.ctx.arc(wisp.pixelX + 3, wisp.pixelY - 3, 2.5, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  drawFogOverlay(player) {
    const ts = CONFIG.tileSize;
    const ox = CONFIG.offsetX;
    const oy = CONFIG.offsetY;
    const cols = this.lastMaze ? this.lastMaze.width : 15;
    const rows = this.lastMaze ? this.lastMaze.height : 15;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = ox + x * ts;
        const py = oy + y * ts;
        const dist = Math.hypot(px + ts/2 - player.pixelX, py + ts/2 - player.pixelY);
        if (dist > player.lightRadius) {
          const alpha = Math.min(0.65, (dist - player.lightRadius) / (player.lightRadius * 2.0));
          this.ctx.fillStyle = `rgba(8, 12, 20, ${alpha})`;
          this.ctx.fillRect(px, py, ts, ts);
        }
      }
    }

    // Beacon pass: redraw exit portal, ember flames, wisps, and player at full brightness above fog
    if (this.lastMaze) {
      // Note: we need access to wispManager if available, or we can redraw what's in lastMaze.
      // But drawEmbersAndPortals draws the exit portal & embers.
      this.drawEmbersAndPortals(this.lastMaze);
      // Player and wisps are passed to render or drawn via methods if we store references or pass them.
      // Let's check what drawFogOverlay has: drawFogOverlay(player, wispManager)
    }
  }

  drawMinimap(maze, visitedCells, player) {
    const mapX = 948;
    const mapY = 96;
    const mapW = 308;
    const mapH = 308;

    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    this.ctx.fillRect(mapX, mapY, mapW, mapH);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(mapX, mapY, mapW, mapH);

    // MAP title plus percentage in panel header
    let visitedCount = 0;
    let totalOpen = 0;
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        if (maze.grid[y][x] !== 0) {
          totalOpen++;
          if (visitedCells[y] && visitedCells[y][x]) visitedCount++;
        }
      }
    }
    const pct = totalOpen > 0 ? Math.floor((visitedCount / totalOpen) * 100) : 0;

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 14px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText(`MAP   •   ${pct}% EXPLORED`, mapX + 16, mapY + 12);

    const innerX = mapX + 16;
    const innerY = mapY + 44;
    const innerSize = 276;

    const cols = maze.width;
    const rows = maze.height;
    const cellW = innerSize / cols;
    const cellH = innerSize / rows;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const tile = maze.grid[y][x];
        const isVisited = visitedCells[y] && visitedCells[y][x];
        const cx = innerX + x * cellW;
        const cy = innerY + y * cellH;

        if (tile === 0) {
          this.ctx.fillStyle = '#1e293b';
        } else if (isVisited) {
          this.ctx.fillStyle = '#0284c7'; // cyan / explored
        } else {
          this.ctx.fillStyle = '#0f172a'; // dark unvisited
        }
        this.ctx.fillRect(cx, cy, Math.max(1, cellW), Math.max(1, cellH));
      }
    }

    // Minimap markers: gold ring for exit portal (~1.5 cells), orange dots for remaining embers (~1 cell), player dot with white ring (~1 cell)
    for (const ember of maze.embers) {
      if (ember.collected) continue;
      const ex = innerX + ember.x * cellW + cellW / 2;
      const ey = innerY + ember.y * cellH + cellH / 2;
      this.ctx.fillStyle = '#f59e0b';
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, Math.max(1, cellW * 0.5), 0, Math.PI * 2);
      this.ctx.fill();
    }

    const pxExit = innerX + maze.exit.x * cellW + cellW / 2;
    const pyExit = innerY + maze.exit.y * cellH + cellH / 2;
    this.ctx.strokeStyle = '#fde047';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, Math.max(1.5, cellW * 0.75), 0, Math.PI * 2);
    this.ctx.stroke();

    const pX = innerX + player.x * cellW + cellW / 2;
    const pY = innerY + player.y * cellH + cellH / 2;
    this.ctx.fillStyle = '#fde047';
    this.ctx.beginPath();
    this.ctx.arc(pX, pY, Math.max(1, cellW * 0.5), 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    // Legend panel below minimap
    const legendX = 948;
    const legendY = 416;
    const legendW = 308;
    const legendH = 280;
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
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
    let ly = legendY + 44;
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
    this.ctx.font = 'bold 18px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';

    if (isTitle) {
      this.ctx.fillText(`LUMEN LABYRINTH   •   A Canvas 2D Maze Adventure`, 44, 48);
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 16px sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`PRESS ENTER OR CLICK TO START`, 900, 48);
    } else {
      const mins = String(Math.floor(timeSeconds / 60)).padStart(2, '0');
      const secs = String(Math.floor(timeSeconds % 60)).padStart(2, '0');
      const text = `LVL: ${level}  TIME: ${mins}:${secs}  STEPS: ${steps}  EMBERS: ${embersCount}/${totalEmbers}  MAP: ${mapPercent}%`;
      this.ctx.fillText(text, 44, 34);

      // HUD Status line (clear objective/status text in HUD bar area)
      this.ctx.fillStyle = embersCount < totalEmbers ? '#fde047' : '#34d399';
      this.ctx.font = 'bold 14px sans-serif';
      const statusText = embersCount < totalEmbers 
        ? `Collect ${totalEmbers - embersCount} more ember${totalEmbers - embersCount > 1 ? 's' : ''} to unlock the exit`
        : `Exit open — reach the golden portal!`;
      this.ctx.fillText(statusText, 44, 60);
    }

    if (message) {
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 22px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(message, CONFIG.width / 2, CONFIG.height / 2);
    }
  }

  drawTitleScreen() {
    // Title screen is rendered via drawHUD + main canvas loop
  }

  drawWinScreen(level, timeSeconds, steps, embersCount, totalEmbers, mapPercent, isFinalVictory) {
    const pw = 680;
    const ph = 280;
    const px = 24 + (900 - pw) / 2;
    const py = 96 + (600 - ph) / 2;

    // Light confetti/glow particles behind panel
    for (let i = 0; i < 25; i++) {
      const cx = px + (i * 37) % pw;
      const cy = py + (i * 23) % ph;
      this.ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.4)' : 'rgba(52, 211, 153, 0.4)';
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, 3 + (i % 4), 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.fillStyle = 'rgba(11, 15, 25, 0.96)';
    this.ctx.fillRect(px, py, pw, ph);
    this.ctx.strokeStyle = '#10b981';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(px, py, pw, ph);

    this.ctx.fillStyle = '#10b981';
    this.ctx.font = 'bold 30px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(isFinalVictory ? 'VICTORY - MAZE CONQUERED!' : `LEVEL ${level} COMPLETE!`, px + pw / 2, py + 50);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '17px sans-serif';
    const mins = String(Math.floor(timeSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(timeSeconds % 60)).padStart(2, '0');
    this.ctx.fillText(`Time: ${mins}:${secs}   Steps: ${steps}   Embers: ${embersCount}/${totalEmbers}   Map%: ${mapPercent}%`, px + pw / 2, py + 110);

    this.ctx.fillStyle = '#fde047';
    this.ctx.font = 'bold 24px sans-serif';
    this.ctx.fillText('★ ★ ★ (3 STARS)', px + pw / 2, py + 165);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 18px sans-serif';
    this.ctx.fillText(isFinalVictory ? 'PRESS ENTER TO RESTART GAME' : 'PRESS ENTER FOR NEXT LEVEL', px + pw / 2, py + 225);
  }
}
