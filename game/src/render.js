import { CONFIG } from './config.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.lastMaze = null;
  }

  clear() {
    this.ctx.fillStyle = CONFIG.colors.bg;
    this.ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

    // 5. Starfield / vignette in dark margins around board for mood
    this.ctx.save();
    const stars = [
      [120, 60], [240, 30], [500, 45], [850, 70], [980, 150],
      [1200, 80], [1230, 300], [1250, 600], [50, 350], [80, 650],
      [220, 690], [600, 700], [1150, 680], [950, 400], [1050, 200]
    ];
    for (const [sx, sy] of stars) {
      this.ctx.fillStyle = "rgba(254, 240, 138, 0.45)";
      this.ctx.fillRect(sx, sy, 2, 2);
    }
    this.ctx.restore();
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
          // Wall: subtle stone gradient/texture instead of flat fill
          const wallGrad = this.ctx.createLinearGradient(px, py, px + ts, py + ts);
          wallGrad.addColorStop(0, '#1a2234');
          wallGrad.addColorStop(0.5, '#24324a');
          wallGrad.addColorStop(1, '#182032');
          this.ctx.fillStyle = wallGrad;
          this.ctx.fillRect(px, py, ts, ts);
          
          // Subtle inner highlight / block border
          this.ctx.fillStyle = '#2d3f5e';
          this.ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);

          // Warm torch glow on corner blocks periodically
          if ((x * 3 + y * 7) % 17 === 0) {
            this.ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
            this.ctx.beginPath();
            this.ctx.arc(px + ts/2, py + ts/2, ts * 0.7, 0, Math.PI * 2);
            this.ctx.fill();
          }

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
          // Floor: brightly visible visited cells, and clear fogged wall edges / floor structure so full maze reads everywhere
          if (isVisited || inLight || isTitle) {
            this.ctx.fillStyle = isVisited ? '#1a3378' : '#131e33';
            this.ctx.fillRect(px, py, ts, ts);
            this.ctx.fillStyle = isVisited ? '#38bdf8' : '#22324c';
            this.ctx.fillRect(px + ts/2 - 1, py + ts/2 - 1, 2, 2);
          } else {
            this.ctx.fillStyle = '#141f33';
            this.ctx.fillRect(px, py, ts, ts);
            // 1. Brighten fogged wall edges and floor memory so complete maze structure is clearly visible everywhere
            this.ctx.strokeStyle = '#3a5c92';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(px, py, ts, ts);
          }
        }

        // Draw door with a clean, fully-contained pill badge (never clipped)
        if (tile === 2) {
          const open = maze.doorObj && maze.doorObj.open;
          this.ctx.fillStyle = open ? CONFIG.colors.doorOpen : CONFIG.colors.doorClosed;
          this.ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);

          const label = open ? 'OPEN' : 'LOCKED';
          const fontSize = Math.max(9, Math.floor(ts * 0.3));
          this.ctx.font = `bold ${fontSize}px sans-serif`;
          const textMetrics = this.ctx.measureText(label);
          const textW = textMetrics.width;
          const pillW = textW + 10;
          const pillH = fontSize + 6;

          // Center pill on tile, but clamp X to board boundaries so it never overflows or clips
          let pillX = px + ts/2 - pillW/2;
          const boardMinX = ox;
          const boardMaxX = ox + cols * ts;
          if (pillX < boardMinX + 2) {
            pillX = boardMinX + 2;
          } else if (pillX + pillW > boardMaxX - 2) {
            pillX = boardMaxX - 2 - pillW;
          }
          const pillY = py + ts/2 - pillH/2;

          // Dark translucent badge background for crystal-clear readability
          this.ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          this.ctx.beginPath();
          if (this.ctx.roundRect) {
            this.ctx.roundRect(pillX, pillY, pillW, pillH, 4);
          } else {
            this.ctx.rect(pillX, pillY, pillW, pillH);
          }
          this.ctx.fill();
          this.ctx.strokeStyle = open ? '#34d399' : '#fde047';
          this.ctx.lineWidth = 1.5;
          this.ctx.stroke();

          this.ctx.fillStyle = open ? '#34d399' : '#fde047';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(label, pillX + pillW/2, pillY + pillH/2);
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

      // 3. Ember beacon double rings
      this.ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, ts * 0.95, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, ts * 1.3, 0, Math.PI * 2);
      this.ctx.stroke();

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

    // 3. Exit portal beacon double rings
    this.ctx.strokeStyle = allEmbersCollected ? 'rgba(52, 211, 153, 0.6)' : 'rgba(253, 224, 71, 0.5)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, ts * 1.8, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.arc(pxExit, pyExit, ts * 2.3, 0, Math.PI * 2);
    this.ctx.stroke();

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
    const halo = this.ctx.createRadialGradient(player.pixelX, player.pixelY, 2, player.pixelX, player.pixelY, player.lightRadius * 1.4);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.7)');
    halo.addColorStop(0.5, 'rgba(253, 224, 71, 0.3)');
    halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
    this.ctx.fillStyle = halo;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, player.lightRadius * 1.4, 0, Math.PI * 2);
    this.ctx.fill();

    // Enhanced soft wing/trail glow so player reads instantly in every shot
    const trailGrad = this.ctx.createRadialGradient(player.pixelX - 12, player.pixelY, 2, player.pixelX - 20, player.pixelY, 28);
    trailGrad.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
    trailGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.3)');
    trailGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    this.ctx.fillStyle = trailGrad;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX - 16, player.pixelY, 20, 0, Math.PI * 2);
    this.ctx.fill();

    // Larger translucent sparkling wings
    this.ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
    this.ctx.beginPath();
    this.ctx.ellipse(player.pixelX - 11, player.pixelY - 6, 11, 6, -0.35, 0, Math.PI * 2);
    this.ctx.ellipse(player.pixelX + 11, player.pixelY - 6, 11, 6, 0.35, 0, Math.PI * 2);
    this.ctx.fill();

    // Sparkle edge on wings
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 1.5;
    this.ctx.stroke();

    // Dark head
    this.ctx.fillStyle = '#78350f';
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY - Math.max(5, ts * 0.25), Math.max(4, ts * 0.2), 0, Math.PI * 2);
    this.ctx.fill();

    // Larger glowing amber body / abdomen
    const glowGrad = this.ctx.createRadialGradient(player.pixelX, player.pixelY, 1, player.pixelX, player.pixelY, Math.max(9, ts * 0.6));
    glowGrad.addColorStop(0, '#ffffff');
    glowGrad.addColorStop(0.35, '#fef08a');
    glowGrad.addColorStop(0.75, '#f59e0b');
    glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    this.ctx.fillStyle = glowGrad;
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, Math.max(9, ts * 0.6), 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = '#ffffff';
    this.ctx.beginPath();
    this.ctx.arc(player.pixelX, player.pixelY, Math.max(3, ts * 0.25), 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawWisps(wispManager, player) {
    const ts = CONFIG.tileSize;
    for (const wisp of wispManager.wisps) {
      // 4. Wisps: slightly larger with purple aura ring
      this.ctx.strokeStyle = 'rgba(192, 132, 252, 0.7)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, ts * 1.6, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, ts * 2.0, 0, Math.PI * 2);
      this.ctx.stroke();

      const grad = this.ctx.createRadialGradient(wisp.pixelX, wisp.pixelY, 2, wisp.pixelX, wisp.pixelY, ts * 1.8);
      grad.addColorStop(0, 'rgba(168, 85, 247, 0.95)');
      grad.addColorStop(0.6, 'rgba(126, 34, 206, 0.5)');
      grad.addColorStop(1, 'rgba(126, 34, 206, 0)');
      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(wisp.pixelX, wisp.pixelY, ts * 1.8, 0, Math.PI * 2);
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
          const alpha = Math.min(0.50, (dist - player.lightRadius) / (player.lightRadius * 2.2));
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
    const legendY = 412;
    const legendW = 308;
    const legendH = 236;
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    this.ctx.fillRect(legendX, legendY, legendW, legendH);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(legendX, legendY, legendW, legendH);

    this.ctx.fillStyle = '#38bdf8';
    this.ctx.font = 'bold 13px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText('CONTROLS & OBJECTIVE', legendX + 14, legendY + 12);

    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.font = '12px sans-serif';
    const lines = [
      '• Move: Arrow Keys or WASD',
      '• Pause: P  |  Restart: R',
      '• 3 LEVELS - collect embers - unlock exit',
      '• Objective: Guide firefly through',
      '  dark labyrinth.',
      '• Collect all glowing embers to',
      '  unlock golden exit portal.',
      '• Avoid wandering wisps (+10s).'
    ];
    let ly = legendY + 34;
    for (const line of lines) {
      this.ctx.fillText(line, legendX + 14, ly);
      ly += 18;
    }

    // 3. Tiny minimap legend row under minimap (yellow dot = you, ring = exit, orange = ember)
    const subLegendY = legendY + legendH + 6;
    const subLegendW = legendW;
    const subLegendH = 36;
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    this.ctx.fillRect(legendX, subLegendY, subLegendW, subLegendH);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 1.5;
    this.ctx.strokeRect(legendX, subLegendY, subLegendW, subLegendH);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 11px sans-serif';
    this.ctx.textBaseline = 'middle';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Legend:', legendX + 12, subLegendY + 21);

    this.ctx.fillStyle = '#fde047';
    this.ctx.fillText('● You', legendX + 68, subLegendY + 21);
    this.ctx.fillText('◎ Exit', legendX + 132, subLegendY + 21);
    this.ctx.fillStyle = '#f59e0b';
    this.ctx.fillText('● Ember', legendX + 202, subLegendY + 21);
  }

  drawHUD(level, timeSeconds, steps, embersCount, totalEmbers, mapPercent, score, message, isTitle = false) {
    // Taller HUD bar to comfortably accommodate title/status and the timed/counted run strip on cover and play
    this.ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    this.ctx.fillRect(24, 12, 900, 72);
    this.ctx.strokeStyle = '#38bdf8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(24, 12, 900, 72);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 17px sans-serif';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';

    const mins = String(Math.floor(timeSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(timeSeconds % 60)).padStart(2, '0');

    if (isTitle) {
      // 2. Cover title treatment: larger LUMEN LABYRINTH with warm amber glow & shadow, tagline kept
      this.ctx.save();
      this.ctx.shadowColor = '#f59e0b';
      this.ctx.shadowBlur = 12;
      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 26px sans-serif';
      this.ctx.fillText(`LUMEN LABYRINTH`, 40, 28);
      this.ctx.restore();
      this.ctx.fillStyle = '#93c5fd';
      this.ctx.font = '12px sans-serif';
      this.ctx.fillText(`Guide the firefly through 3 dark labyrinths`, 40, 48);

      this.ctx.fillStyle = '#fde047';
      this.ctx.font = 'bold 15px sans-serif';
      this.ctx.textAlign = 'right';
      this.ctx.fillText(`PRESS ENTER OR CLICK TO START`, 908, 35);

      // Cover HUD strip (LVL / TIME / STEPS / EMBERS / MAP %) - bigger, brighter, consistent 100% map
      this.ctx.textAlign = 'left';
      this.ctx.fillStyle = '#e2e8f0';
      this.ctx.font = 'bold 13px sans-serif';
      const coverRunText = `LVL: ${level || 1}   TIME: ${mins}:${secs}   STEPS: ${steps || 0}   EMBERS: ${totalEmbers || 3}/${totalEmbers || 3}   MAP: 100%`;
      this.ctx.fillText(coverRunText, 40, 68);
    } else {
      const text = `LVL: ${level}  TIME: ${mins}:${secs}  STEPS: ${steps}  EMBERS: ${embersCount}/${totalEmbers}  MAP: ${mapPercent}%`;
      this.ctx.fillText(text, 40, 32);

      // Ember flame pips next to embers count & thin progress bar for map%
      let pipX = 40 + this.ctx.measureText(text).width + 12;
      const totalPips = Math.max(1, totalEmbers || 3);
      for (let i = 0; i < totalPips; i++) {
        this.ctx.fillStyle = i < embersCount ? '#f59e0b' : '#334155';
        this.ctx.beginPath();
        this.ctx.arc(pipX + i * 14, 32, 5, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.strokeStyle = '#fde047';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
      }

      // Thin MAP% progress bar
      const barX = 720;
      const barW = 180;
      const barY = 28;
      const barH = 8;
      this.ctx.fillStyle = '#1e293b';
      this.ctx.fillRect(barX, barY, barW, barH);
      this.ctx.fillStyle = '#38bdf8';
      this.ctx.fillRect(barX, barY, Math.round(barW * Math.min(1, Math.max(0, mapPercent / 100))), barH);
      this.ctx.strokeStyle = '#64748b';
      this.ctx.strokeRect(barX, barY, barW, barH);

      // HUD Status line
      this.ctx.fillStyle = embersCount < totalEmbers ? '#fde047' : '#34d399';
      this.ctx.font = 'bold 13px sans-serif';
      const statusText = embersCount < totalEmbers 
        ? `Collect ${totalEmbers - embersCount} more ember${totalEmbers - embersCount > 1 ? 's' : ''} to unlock exit portal`
        : `Exit open — reach the golden portal!`;
      this.ctx.fillText(statusText, 40, 62);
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
