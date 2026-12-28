// Core Engine: Input, Physics, Camera, Monsoon Atmosphere

class InputHandler {
  constructor() {
    this.keys = {};
    this.justPressed = {};

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys[code]) {
        this.justPressed[code] = true;
      }
      this.keys[code] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  isDown(code) {
    return !!this.keys[code];
  }

  wasPressed(code) {
    return !!this.justPressed[code];
  }

  endFrame() {
    this.justPressed = {};
  }
}

class RainSystem {
  constructor(width, height, count = 140) {
    this.width = width;
    this.height = height;
    this.drops = [];
    for (let i = 0; i < count; i++) {
      this.drops.push(this.spawn(true));
    }
  }

  spawn(randomY = false) {
    return {
      x: Math.random() * (this.width + 120),
      y: randomY ? Math.random() * this.height : -20,
      len: 10 + Math.random() * 14,
      speed: 380 + Math.random() * 220,
      alpha: 0.14 + Math.random() * 0.22,
    };
  }

  update(dt) {
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      d.x -= d.speed * 0.18 * dt;
      d.y += d.speed * dt;
      if (d.y > this.height + 20 || d.x < -40) {
        this.drops[i] = this.spawn(false);
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.lineWidth = 1.2;
    for (const d of this.drops) {
      ctx.strokeStyle = `rgba(185, 220, 232, ${d.alpha})`;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.18, d.y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}
