// ============================================================
// GlobeGame v2.0 — Player (Globo) with Skins & Upgrades
// ============================================================

class Player {
  constructor(canvasWidth, canvasHeight) {
    this.canvasW = canvasWidth;
    this.canvasH = canvasHeight;
    this.x = canvasWidth / 2;
    this.y = canvasHeight * 0.65;
    this.radius = 24;

    // Physics
    this.vx = 0;
    this.vy = 0;
    this.baseFloatSpeed = 1.5;
    this.moveSpeed = 8;
    this.friction = 0.88;
    this.boostPower = -8;

    // World
    this.altitude = 0;
    this.altitudeSpeed = 60;

    // State
    this.lives = 3;
    this.maxLives = 5;
    this.invulnerable = false;
    this.invulnerableTimer = 0;
    this.invulnerableDuration = 2.0;

    // Blow
    this.blowCooldown = 0;
    this.blowCooldownMax = 3.0;
    this.blowActive = false;

    // Power-ups
    this.shield = false;
    this.star = false;
    this.starTimer = 0;
    this.magnet = false;
    this.magnetTimer = 0;
    this.turbo = false;
    this.turboTimer = 0;
    this.passiveMagnetRange = 0;

    // Animation
    this.wobbleTime = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.targetSquashX = 1;
    this.targetSquashY = 1;
    this.flashTimer = 0;
    this.tailPoints = [];
    this._initTail();

    // Skin colors
    this.skinColors = ['hsl(350,95%,72%)', 'hsl(355,90%,58%)', 'hsl(0,85%,42%)'];

    // Death
    this.dead = false;
    this.deathTimer = 0;
  }

  _initTail() {
    const segments = 8;
    this.tailPoints = [];
    for (let i = 0; i < segments; i++) {
      this.tailPoints.push({
        x: this.x,
        y: this.y + this.radius + i * 5,
        prevX: this.x,
        prevY: this.y + this.radius + i * 5
      });
    }
  }

  resize(w, h) {
    this.canvasW = w;
    this.canvasH = h;
    this.y = h * 0.65;
  }

  applyUpgrades(stats) {
    this.lives = stats.startLives;
    this.blowCooldownMax = stats.blowCooldown;
    this.passiveMagnetRange = stats.passiveMagnetRange;
    if (stats.startShield) this.shield = true;
  }

  setSkin(colors) {
    this.skinColors = colors;
  }

  reset(canvasW, canvasH) {
    this.canvasW = canvasW;
    this.canvasH = canvasH;
    this.x = canvasW / 2;
    this.y = canvasH * 0.65;
    this.vx = 0;
    this.vy = 0;
    this.altitude = 0;
    this.invulnerable = false;
    this.invulnerableTimer = 0;
    this.blowCooldown = 0;
    this.blowActive = false;
    this.star = false;
    this.starTimer = 0;
    this.magnet = false;
    this.magnetTimer = 0;
    this.turbo = false;
    this.turboTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.dead = false;
    this.deathTimer = 0;
    this.wobbleTime = 0;
    this._initTail();
  }

  update(dt, input, speedMultiplier = 1) {
    if (this.dead) {
      this.deathTimer += dt;
      return;
    }

    this.wobbleTime += dt;

    // --- Movement from joystick/keyboard ---
    const move = input.getMovement();
    this.vx += move.x * this.moveSpeed * dt * 60;

    // Boost (tap / space)
    if (input.consumeTap() || input.consumeBoost()) {
      this.vy = this.boostPower;
      this.targetSquashX = 0.8;
      this.targetSquashY = 1.3;
    }

    // Natural float
    this.vy -= this.baseFloatSpeed * dt * 60 * 0.1;
    this.vx *= this.friction;
    this.vy *= this.friction;
    this.vy += 0.15 * dt * 60;

    this.x += this.vx;
    this.y += this.vy;
    this.x = Utils.clamp(this.x, this.radius + 5, this.canvasW - this.radius - 5);
    this.y = Utils.clamp(this.y, this.canvasH * 0.15, this.canvasH * 0.82);

    // Altitude
    const turboMult = this.turbo ? 2.0 : 1.0;
    this.altitude += this.altitudeSpeed * speedMultiplier * turboMult * dt;

    // Squash & Stretch
    this.squashX = Utils.lerp(this.squashX, this.targetSquashX, 0.15);
    this.squashY = Utils.lerp(this.squashY, this.targetSquashY, 0.15);
    this.targetSquashX = Utils.lerp(this.targetSquashX, 1, 0.1);
    this.targetSquashY = Utils.lerp(this.targetSquashY, 1, 0.1);
    const velInfluence = Math.abs(this.vx) * 0.02;
    this.targetSquashX = Utils.lerp(this.targetSquashX, 1 + velInfluence, 0.1);
    this.targetSquashY = Utils.lerp(this.targetSquashY, 1 - velInfluence * 0.5, 0.1);

    // Blow
    if (this.blowCooldown > 0) this.blowCooldown -= dt;
    this.blowActive = input.blowAction && this.blowCooldown <= 0;

    // Invulnerability
    if (this.invulnerable) {
      this.invulnerableTimer -= dt;
      this.flashTimer += dt * 15;
      if (this.invulnerableTimer <= 0) {
        this.invulnerable = false;
        this.flashTimer = 0;
      }
    }

    // Power-up timers
    if (this.star) { this.starTimer -= dt; if (this.starTimer <= 0) this.star = false; }
    if (this.magnet) { this.magnetTimer -= dt; if (this.magnetTimer <= 0) this.magnet = false; }
    if (this.turbo) { this.turboTimer -= dt; if (this.turboTimer <= 0) this.turbo = false; }

    this._updateTail(dt);
  }

  _updateTail(dt) {
    if (this.tailPoints.length === 0) return;
    this.tailPoints[0].x = this.x;
    this.tailPoints[0].y = this.y + this.radius * this.squashY;

    for (let i = 1; i < this.tailPoints.length; i++) {
      const p = this.tailPoints[i];
      const tempX = p.x, tempY = p.y;
      p.x += (p.x - p.prevX) * 0.95;
      p.y += (p.y - p.prevY) * 0.95;
      p.y += 0.3;
      p.x += Math.sin(this.wobbleTime * 2 + i * 0.5) * 0.2;
      p.prevX = tempX;
      p.prevY = tempY;
    }
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 1; i < this.tailPoints.length; i++) {
        const a = this.tailPoints[i - 1], b = this.tailPoints[i];
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const targetDist = 5;
        if (dist > 0) {
          const diff = (dist - targetDist) / dist * 0.5;
          b.x -= dx * diff; b.y -= dy * diff;
          if (i > 1) { a.x += dx * diff; a.y += dy * diff; }
        }
      }
    }
  }

  takeDamage(particles, audio) {
    if (this.invulnerable || this.star || this.dead) return false;
    if (this.shield) {
      this.shield = false;
      particles.burstExplosion(this.x, this.y, '100, 200, 255');
      audio.playBounce();
      return false;
    }
    this.lives--;
    this.invulnerable = true;
    this.invulnerableTimer = this.invulnerableDuration;
    this.targetSquashX = 1.4;
    this.targetSquashY = 0.6;
    particles.hitEffect(this.x, this.y);
    audio.playHit();
    Utils.shake(8);
    if (this.lives <= 0) { this.die(particles, audio); return true; }
    return false;
  }

  die(particles, audio) {
    this.dead = true;
    this.deathTimer = 0;
    particles.deathExplosion(this.x, this.y);
    audio.playGameOver();
    Utils.shake(15);
  }

  activateBlow(particles, audio) {
    if (this.blowCooldown > 0) return false;
    this.blowCooldown = this.blowCooldownMax;
    this.blowActive = true;
    particles.blowWind(this.x, this.y - this.radius, -Math.PI / 2);
    audio.playBlow();
    return true;
  }

  getBlowArea() {
    return { x: this.x, y: this.y - this.radius * 3, radius: this.radius * 4 };
  }

  getEffectiveMagnetRange() {
    if (this.magnet) return 200;
    return this.passiveMagnetRange;
  }

  draw(ctx, time) {
    if (this.dead && this.deathTimer > 0.3) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.invulnerable && Math.sin(this.flashTimer) > 0) ctx.globalAlpha = 0.4;
    if (this.dead) {
      const t = this.deathTimer / 0.3;
      ctx.scale(1 - t, 1 - t);
      ctx.globalAlpha = 1 - t;
    }

    const wobble = Math.sin(this.wobbleTime * 3) * 0.03;
    ctx.scale(this.squashX + wobble, this.squashY - wobble);

    const r = this.radius;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.beginPath();
    ctx.ellipse(3, 3, r, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main body - use skin colors
    const colors = this.skinColors;
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(0.5, colors[1]);
    grad.addColorStop(1, colors[2]);

    // Star override
    if (this.star) {
      const h = (time * 200) % 360;
      const g2 = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g2.addColorStop(0, `hsl(${h}, 100%, 75%)`);
      g2.addColorStop(0.7, `hsl(${h + 30}, 90%, 55%)`);
      g2.addColorStop(1, `hsl(${h + 60}, 85%, 40%)`);
      ctx.fillStyle = g2;
    } else if (this.turbo) {
      const g2 = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g2.addColorStop(0, 'hsl(45, 100%, 80%)');
      g2.addColorStop(0.7, 'hsl(30, 100%, 60%)');
      g2.addColorStop(1, 'hsl(15, 90%, 45%)');
      ctx.fillStyle = g2;
    } else {
      ctx.fillStyle = grad;
    }

    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Highlight
    const shineGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.05, -r * 0.2, -r * 0.2, r * 0.5);
    shineGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    shineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shineGrad;
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.25, r * 0.5, r * 0.4, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, -r * 0.5, r * 0.12, r * 0.08, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Knot
    ctx.fillStyle = this.star ? `hsl(${((time * 200) % 360 + 180) % 360}, 80%, 45%)` : colors[2];
    ctx.beginPath();
    ctx.moveTo(-4, r * 1.05);
    ctx.lineTo(0, r * 1.2);
    ctx.lineTo(4, r * 1.05);
    ctx.closePath();
    ctx.fill();

    // --- Face ---
    // Eyes
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.1, r * 0.18, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.28, -r * 0.1, r * 0.18, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupils
    const pupilOffsetX = Utils.clamp(this.vx * 0.3, -3, 3);
    const pupilOffsetY = Utils.clamp(this.vy * 0.2, -2, 2);
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath();
    ctx.arc(-r * 0.28 + pupilOffsetX, -r * 0.08 + pupilOffsetY, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.28 + pupilOffsetX, -r * 0.08 + pupilOffsetY, r * 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Eye shine
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.15, r * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.24, -r * 0.15, r * 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    if (this.blowActive) {
      ctx.fillStyle = '#cc3355';
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#441122';
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, r * 0.15, r * 0.2, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 150, 150, 0.4)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.45, r * 0.2, r * 0.12, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(r * 0.45, r * 0.2, r * 0.12, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shield visual
    if (this.shield) {
      ctx.strokeStyle = `rgba(100, 200, 255, ${0.5 + Math.sin(time * 5) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(100, 200, 255, ${0.2 + Math.sin(time * 5 + 1) * 0.1})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, r + 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Tail
    if (!this.dead && this.tailPoints.length > 1) {
      ctx.strokeStyle = 'rgba(100, 80, 60, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.tailPoints[0].x, this.tailPoints[0].y);
      for (let i = 1; i < this.tailPoints.length; i++) {
        ctx.lineTo(this.tailPoints[i].x, this.tailPoints[i].y);
      }
      ctx.stroke();
    }
  }
}
