// Keyboard and mouse, sampled once per frame. Held keys give a move vector
// (most recent direction wins, so corridors turn crisply); single presses
// are queued as actions for the main loop to interpret per screen.

export class Input {
  constructor(canvas, view) {
    this.keys = new Set();
    this.order = [];
    this.actions = [];
    this.clicks = [];
    this.view = view;
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
      if (!e.repeat) {
        this.actions.push(key);
        if (!this.keys.has(key)) this.order.push(key);
      }
      this.keys.add(key);
    });
    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      this.keys.delete(key);
      this.order = this.order.filter((k) => k !== key);
    });
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (view.width / rect.width);
      const y = (e.clientY - rect.top) * (view.height / rect.height);
      this.clicks.push({ x, y });
    });
  }

  get sprint() { return this.keys.has('shift'); }
  get compass() { return this.keys.has('c'); }

  moveVector() {
    const map = {
      w: { dx: 0, dy: -1 }, arrowup: { dx: 0, dy: -1 },
      s: { dx: 0, dy: 1 }, arrowdown: { dx: 0, dy: 1 },
      a: { dx: -1, dy: 0 }, arrowleft: { dx: -1, dy: 0 },
      d: { dx: 1, dy: 0 }, arrowright: { dx: 1, dy: 0 },
    };
    for (let i = this.order.length - 1; i >= 0; i--) {
      if (map[this.order[i]]) return map[this.order[i]];
    }
    return null;
  }

  takeActions() {
    const out = this.actions;
    this.actions = [];
    return out;
  }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }
}
