// ============================================================
// GlobeGame v2.0 — Floating Text & Score Popups
// ============================================================

class FloatingText {
  constructor() {
    this.texts = [];
  }

  add(config) {
    this.texts.push({
      x: config.x || 0,
      y: config.y || 0,
      text: config.text || '',
      color: config.color || 'white',
      size: config.size || 16,
      vy: config.vy || -60,
      vx: config.vx || 0,
      life: 0,
      maxLife: config.duration || 1.0,
      scale: 0,
      targetScale: 1,
      font: config.font || 'Fredoka, sans-serif',
      bold: config.bold !== false,
      outline: config.outline || null,
      shadow: config.shadow || false,
    });
  }

  // --- Preset Helpers ---

  scorePopup(x, y, points) {
    this.add({
      x, y,
      text: `+${points}`,
      color: '#FFD700',
      size: points >= 50 ? 22 : 16,
      vy: -70,
      vx: Utils.random(-15, 15),
      duration: 0.8,
      bold: true,
      shadow: true,
    });
  }

  comboPopup(x, y, combo) {
    const colors = ['#FFD700', '#FF6B6B', '#64FFDA', '#FF4081', '#7C4DFF'];
    const color = colors[Math.min(Math.floor(combo / 5), colors.length - 1)];
    this.add({
      x, y: y - 30,
      text: `x${combo} COMBO!`,
      color: color,
      size: 18 + Math.min(combo, 20),
      vy: -50,
      duration: 1.2,
      bold: true,
      shadow: true,
      outline: 'rgba(0,0,0,0.5)',
    });
  }

  nearMissPopup(x, y) {
    this.add({
      x, y,
      text: 'NEAR MISS! +5',
      color: '#64FFDA',
      size: 15,
      vy: -60,
      vx: Utils.random(-10, 10),
      duration: 1.0,
      bold: true,
      shadow: true,
    });
  }

  powerUpPopup(x, y, name) {
    this.add({
      x, y: y - 20,
      text: name,
      color: '#81D4FA',
      size: 16,
      vy: -40,
      duration: 1.2,
      bold: true,
      outline: 'rgba(0,0,0,0.4)',
    });
  }

  bossHitPopup(x, y) {
    this.add({
      x: x + Utils.random(-20, 20), y,
      text: '¡HIT!',
      color: '#FF4444',
      size: 20,
      vy: -80,
      vx: Utils.random(-30, 30),
      duration: 0.6,
      bold: true,
    });
  }

  bossDefeatedPopup(x, y) {
    this.add({
      x, y,
      text: '¡JEFE DERROTADO!',
      color: '#FFD700',
      size: 28,
      vy: -30,
      duration: 2.0,
      bold: true,
      shadow: true,
      outline: 'rgba(0,0,0,0.5)',
    });
  }

  wavePopup(waveNumber) {
    this.add({
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.4,
      text: `OLEADA ${waveNumber}`,
      color: 'white',
      size: 32,
      vy: -20,
      duration: 2.5,
      bold: true,
      shadow: true,
      outline: 'rgba(0,0,0,0.4)',
    });
  }

  bonusStartPopup() {
    this.add({
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.35,
      text: '🎁 ¡RONDA BONUS! 🎁',
      color: '#FFD700',
      size: 30,
      vy: -15,
      duration: 3.0,
      bold: true,
      shadow: true,
      outline: 'rgba(0,0,0,0.5)',
    });
  }

  zonePopup(zoneName) {
    this.add({
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.3,
      text: `ZONA: ${zoneName}`,
      color: 'rgba(255,255,255,0.9)',
      size: 22,
      vy: -10,
      duration: 3.0,
      bold: true,
      shadow: true,
      outline: 'rgba(0,0,0,0.3)',
    });
  }

  // --- Update & Draw ---

  update(dt) {
    this.texts = this.texts.filter(t => {
      t.life += dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;

      // Scale animation
      const lifeRatio = t.life / t.maxLife;
      if (lifeRatio < 0.15) {
        t.scale = Utils.easeOutBack(lifeRatio / 0.15);
      } else if (lifeRatio > 0.7) {
        t.scale = 1 - Utils.easeOutCubic((lifeRatio - 0.7) / 0.3);
      } else {
        t.scale = 1;
      }

      return t.life < t.maxLife;
    });
  }

  draw(ctx) {
    ctx.save();
    this.texts.forEach(t => {
      if (t.scale <= 0) return;

      const alpha = Math.min(1, t.scale);
      ctx.globalAlpha = alpha;

      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale, t.scale);

      const fontWeight = t.bold ? 'bold ' : '';
      ctx.font = `${fontWeight}${t.size}px ${t.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Shadow
      if (t.shadow) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
      }

      // Outline
      if (t.outline) {
        ctx.strokeStyle = t.outline;
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeText(t.text, 0, 0);
      }

      // Main text
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);

      ctx.shadowBlur = 0;
      ctx.restore();
    });
    ctx.restore();
  }

  clear() {
    this.texts = [];
  }
}
