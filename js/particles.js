// ============================================================
// GlobeGame — Particle System
// ============================================================

class Particle {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.ax = 0;
    this.ay = 0;
    this.life = 0;
    this.maxLife = 1;
    this.size = 4;
    this.sizeEnd = 0;
    this.color = '255, 255, 255';
    this.alpha = 1;
    this.alphaEnd = 0;
    this.rotation = 0;
    this.rotationSpeed = 0;
    this.type = 'circle'; // circle, star, ring
    this.gravity = 0;
    this.friction = 1;
    this.active = false;
  }
}

class ParticleSystem {
  constructor() {
    this.pool = new ObjectPool(
      () => new Particle(),
      (p) => p.reset(),
      200
    );
  }

  // Emit particles with given config
  emit(config) {
    const count = config.count || 10;
    for (let i = 0; i < count; i++) {
      const p = this.pool.get();
      p.active = true;
      p.x = config.x + Utils.random(-(config.spread || 0), config.spread || 0);
      p.y = config.y + Utils.random(-(config.spread || 0), config.spread || 0);

      const angle = config.angle !== undefined 
        ? config.angle + Utils.random(-config.angleSpread || 0, config.angleSpread || 0)
        : Utils.random(0, Math.PI * 2);

      const speed = Utils.random(config.speedMin || 1, config.speedMax || 5);
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;

      p.life = 0;
      p.maxLife = config.life || Utils.random(0.3, 1.0);
      p.size = config.size || Utils.random(2, 6);
      p.sizeEnd = config.sizeEnd !== undefined ? config.sizeEnd : 0;
      p.color = config.color || '255, 255, 255';
      p.alpha = config.alpha || 1;
      p.alphaEnd = config.alphaEnd !== undefined ? config.alphaEnd : 0;
      p.rotation = Utils.random(0, Math.PI * 2);
      p.rotationSpeed = Utils.random(-3, 3);
      p.type = config.type || 'circle';
      p.gravity = config.gravity || 0;
      p.friction = config.friction || 0.98;

      if (config.colors) {
        p.color = Utils.randomChoice(config.colors);
      }
    }
  }

  update(dt) {
    this.pool.forEach((p, i) => {
      if (!p.active) return;
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.pool.release(p);
        return;
      }

      p.vy += p.gravity * dt;
      p.vx *= p.friction;
      p.vy *= p.friction;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotationSpeed * dt;
    });
  }

  draw(ctx) {
    ctx.save();
    this.pool.forEach(p => {
      if (!p.active) return;
      const t = p.life / p.maxLife;
      const alpha = Utils.lerp(p.alpha, p.alphaEnd, t);
      const size = Utils.lerp(p.size, p.sizeEnd, t);

      if (alpha <= 0 || size <= 0) return;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = `rgba(${p.color}, ${alpha})`;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.type === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'star') {
        this._drawStar(ctx, 0, 0, size, 5);
      } else if (p.type === 'ring') {
        ctx.strokeStyle = `rgba(${p.color}, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === 'square') {
        ctx.fillRect(-size, -size, size * 2, size * 2);
      }

      ctx.restore();
    });
    ctx.restore();
  }

  _drawStar(ctx, x, y, r, points) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const radius = i % 2 === 0 ? r : r * 0.4;
      if (i === 0) ctx.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      else ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
  }

  // --- Preset Effects ---
  burstExplosion(x, y, color = '255, 200, 50') {
    this.emit({
      x, y, count: 20,
      speedMin: 2, speedMax: 8,
      size: 5, sizeEnd: 0,
      life: 0.6,
      color,
      gravity: 100,
      type: 'circle'
    });
  }

  coinCollect(x, y) {
    this.emit({
      x, y, count: 12,
      speedMin: 1, speedMax: 4,
      size: 4, sizeEnd: 0,
      life: 0.5,
      colors: ['255, 215, 0', '255, 235, 100', '255, 200, 50'],
      type: 'star',
      gravity: -50
    });
  }

  powerUpCollect(x, y) {
    this.emit({
      x, y, count: 25,
      speedMin: 2, speedMax: 7,
      size: 6, sizeEnd: 0,
      life: 0.8,
      colors: ['100, 255, 100', '50, 200, 255', '255, 255, 100'],
      type: 'star',
      gravity: -30
    });
    // Ring effect
    this.emit({
      x, y, count: 3,
      speedMin: 0, speedMax: 0.5,
      size: 5, sizeEnd: 40,
      life: 0.6,
      color: '255, 255, 255',
      alpha: 0.8, alphaEnd: 0,
      type: 'ring'
    });
  }

  hitEffect(x, y) {
    this.emit({
      x, y, count: 15,
      speedMin: 3, speedMax: 10,
      size: 4, sizeEnd: 1,
      life: 0.4,
      colors: ['255, 80, 80', '255, 150, 50', '255, 50, 50'],
      type: 'circle',
      gravity: 200
    });
  }

  blowWind(x, y, angle) {
    this.emit({
      x, y, count: 8,
      angle: angle,
      angleSpread: 0.4,
      speedMin: 5, speedMax: 12,
      size: 6, sizeEnd: 2,
      life: 0.5,
      colors: ['200, 220, 255', '180, 200, 255', '220, 240, 255'],
      alpha: 0.6, alphaEnd: 0,
      type: 'circle',
      friction: 0.95
    });
  }

  deathExplosion(x, y) {
    // Big burst
    this.emit({
      x, y, count: 40,
      speedMin: 2, speedMax: 12,
      size: 8, sizeEnd: 0,
      life: 1.2,
      colors: ['255, 100, 100', '255, 150, 50', '255, 200, 80', '255, 80, 120'],
      type: 'circle',
      gravity: 150
    });
    // Confetti
    this.emit({
      x, y, count: 20,
      speedMin: 3, speedMax: 8,
      size: 5, sizeEnd: 2,
      life: 1.5,
      colors: ['255, 100, 100', '100, 150, 255', '255, 255, 100', '100, 255, 150'],
      type: 'square',
      gravity: 120,
      friction: 0.97
    });
    // Rings
    this.emit({
      x, y, count: 5,
      speedMin: 0, speedMax: 1,
      size: 5, sizeEnd: 60,
      life: 0.8,
      color: '255, 255, 255',
      alpha: 0.6, alphaEnd: 0,
      type: 'ring'
    });
  }

  trail(x, y, color = '200, 220, 255') {
    this.emit({
      x, y, count: 1,
      speedMin: 0, speedMax: 1,
      size: 3, sizeEnd: 0,
      life: 0.4,
      color,
      alpha: 0.4, alphaEnd: 0,
      type: 'circle',
      gravity: -20
    });
  }

  clear() {
    this.pool.releaseAll();
  }
}
