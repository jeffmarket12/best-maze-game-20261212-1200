export class InputManager {
  constructor(canvas, onMove, onAction, onPause, onRestart) {
    this.canvas = canvas;
    this.onMove = onMove;
    this.onAction = onAction;
    this.onPause = onPause;
    this.onRestart = onRestart;
    this.clickTarget = null;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter', 'KeyP', 'KeyR', 'KeyM'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') this.onMove(0, -1);
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.onMove(0, 1);
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.onMove(-1, 0);
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.onMove(1, 0);
      if (e.code === 'Space' || e.code === 'Enter') this.onAction();
      if (e.code === 'KeyP') this.onPause();
      if (e.code === 'KeyR') this.onRestart();
    });

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      this.handleClick(x, y);
    });
  }

  handleClick(x, y) {
    // Check click for UI buttons or canvas maze navigation
    this.onAction();
  }
}
