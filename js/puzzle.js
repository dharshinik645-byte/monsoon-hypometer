// Mechanical Puzzle Rings Overlay

class MechanicalRingPuzzle {
  constructor() {
    this.active = false;
    this.rings = 2;
    this.values = [0, 0];
    this.targetCode = [3, 5];
    this.selectedRing = 0;
    this.onSolve = null;
    this.hintText = '';
    this.feedback = '';
    this.feedbackColor = '#9ec0c7';
  }

  open(rings, targetCode, hintText, onSolve) {
    this.active = true;
    this.rings = rings;
    this.values = new Array(rings).fill(0);
    this.targetCode = targetCode.slice();
    this.selectedRing = 0;
    this.hintText = hintText;
    this.onSolve = onSolve;
    this.feedback = '';
    this.feedbackColor = '#9ec0c7';
  }

  close() {
    this.active = false;
  }

  handleInput(input) {
    if (!this.active) return;

    if (input.wasPressed('Escape') || input.wasPressed('KeyE')) {
      this.close();
      return;
    }

    if (input.wasPressed('ArrowLeft') || input.wasPressed('KeyA')) {
      this.selectedRing = (this.selectedRing - 1 + this.rings) % this.rings;
    }
    if (input.wasPressed('ArrowRight') || input.wasPressed('KeyD')) {
      this.selectedRing = (this.selectedRing + 1) % this.rings;
    }
    if (input.wasPressed('ArrowUp') || input.wasPressed('KeyW')) {
      this.rotateRing(this.selectedRing, 1);
      this.feedback = '';
      this.checkSolved(false);
    }
    if (input.wasPressed('ArrowDown') || input.wasPressed('KeyS')) {
      this.rotateRing(this.selectedRing, -1);
      this.feedback = '';
      this.checkSolved(false);
    }
    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      this.checkSolved(true);
    }
  }

  rotateRing(index, delta) {
    sound.playRingClick();
    this.values[index] = (this.values[index] + delta + 10) % 10;
    // Coupled gear system in 3-ring mode (Level 2): rotating a ring nudges its neighbor
    if (this.rings === 3 && index + 1 < this.rings) {
      this.values[index + 1] = (this.values[index + 1] + delta + 10) % 10;
    }
  }

  checkSolved(explicitSubmit = false) {
    const match = this.values.every((v, i) => v === this.targetCode[i]);
    if (match) {
      sound.playPuzzleSuccess();
      this.feedback = 'CALIBRATED — SLUICE UNLOCKED!';
      this.feedbackColor = '#6ee7b7';
      this.active = false;
      if (this.onSolve) this.onSolve();
    } else if (explicitSubmit) {
      sound.playPuzzleError();
      this.feedback = 'Incorrect configuration — verify Δh from the boiled tubes.';
      this.feedbackColor = '#f87171';
    }
  }

  draw(ctx, width, height) {
    if (!this.active) return;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 18, 22, 0.82)';
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2 - 10;

    // Panel frame
    ctx.fillStyle = '#16262b';
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - 250, cy - 200, 500, 400, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f0d89e';
    ctx.font = 'bold 20px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLUICE MECHANICAL RING LOCK', cx, cy - 162);

    ctx.fillStyle = '#9ec0c7';
    ctx.font = '14px Segoe UI, sans-serif';
    const coupledNote = this.rings === 3 ? ' (Coupled Gears: Ring 1→2, Ring 2→3)' : '';
    ctx.fillText(this.hintText + coupledNote, cx, cy - 136);

    // Draw concentric brass rings
    const baseRadius = 112;
    const step = 28;
    for (let i = 0; i < this.rings; i++) {
      const r = baseRadius - i * step;
      const isSelected = i === this.selectedRing;

      ctx.beginPath();
      ctx.arc(cx, cy + 10, r, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? '#ffd166' : '#6c5a37';
      ctx.lineWidth = isSelected ? 10 : 7;
      ctx.stroke();

      // Draw notch marker at top-ish angle based on digit 0..9
      const angle = -Math.PI / 2 + (this.values[i] / 10) * Math.PI * 2;
      const nx = cx + Math.cos(angle) * r;
      const ny = cy + 10 + Math.sin(angle) * r;

      ctx.beginPath();
      ctx.arc(nx, ny, 7, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#fff3c4' : '#d4a34f';
      ctx.fill();
    }

    // Center readout
    ctx.fillStyle = '#0e191d';
    ctx.beginPath();
    ctx.arc(cx, cy + 10, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffe599';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(this.values.join(''), cx, cy + 18);

    // Digit selector boxes below
    const boxW = 46;
    const gap = 14;
    const totalW = this.rings * boxW + (this.rings - 1) * gap;
    const startX = cx - totalW / 2;
    for (let i = 0; i < this.rings; i++) {
      const bx = startX + i * (boxW + gap);
      const by = cy + 135;
      const isSel = i === this.selectedRing;
      ctx.fillStyle = isSel ? '#27424a' : '#111e22';
      ctx.strokeStyle = isSel ? '#ffd166' : '#4a646b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, 38, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSel ? '#ffd166' : '#d0e2e6';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(String(this.values[i]), bx + boxW / 2, by + 26);
    }

    if (this.feedback) {
      ctx.fillStyle = this.feedbackColor;
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      ctx.fillText(this.feedback, cx, cy + 126);
    }

    ctx.fillStyle = '#89aab0';
    ctx.font = '13px Segoe UI, sans-serif';
    ctx.fillText('←/→ Select Ring • ↑/↓ Rotate • Enter Test • E/Esc Close', cx, cy + 190);
    ctx.restore();
  }
}
