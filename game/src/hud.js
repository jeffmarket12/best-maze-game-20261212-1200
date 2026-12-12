export class HUDManager {
  constructor() {}
  formatTime(seconds) {
    const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(seconds % 60)).padStart(2, '0');
    return `${mins}:${secs}`;
  }
  // Incremental improvement: add UI helper for progress display
  getProgressBar(val, max) {
    const width = 10;
    const filled = Math.round((val / max) * width);
    return '[' + '='.repeat(filled) + '-'.repeat(width - filled) + ']';
  }
}
