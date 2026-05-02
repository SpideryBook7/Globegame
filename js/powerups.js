// ============================================================
// GlobeGame — Power-Up System
// ============================================================

class PowerUp {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 0;
    this.y = 0;
    this.radius = 14;
    this.type = 'coin';
    this.active = false;
    this.animTime = 0;
    this.collected = false;
    this.bobOffset = 0;
  }
}

class PowerUpManager {
  constructor(canvasWidth, canvasHeight) {
    this.canvasW = canvasWidth;
    this.canvasH = canvasHeight;

    this.pool = new ObjectPool(
      () => new PowerUp(),
      (p) => p.reset(),
      30
    );

    this.spawnTimer = 0;
    this.coinSpawnTimer = 0;
    this.spawnInterval = 8; // seconds between power-ups
    this.coinSpawnInterval = 1.2;
  }

  resize(w, h) {
    this.canvasW = w;
    this.canvasH = h;
  }

  reset() {
    this.pool.releaseAll();
    this.spawnTimer = 0;
    this.coinSpawnTimer = 0;
  }

  update(dt, altitude, scrollSpeed, player) {
    // Spawn coins frequently
    this.coinSpawnTimer += dt;
    if (this.coinSpawnTimer >= this.coinSpawnInterval) {
      this.coinSpawnTimer = 0;
      this._spawnCoin();
    }

    // Spawn power-ups less frequently
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this._spawnPowerUp();
    }

    // Update all power-ups
    this.pool.forEach(pu => {
      pu.animTime += dt;
      pu.y += scrollSpeed * dt;

      // Bob animation
      pu.bobOffset = Math.sin(pu.animTime * 3) * 4;

      // Magnet effect: attract coins toward player (active magnet or passive upgrade)
      if (pu.type === 'coin') {
        const magnetRange = player.getEffectiveMagnetRange ? player.getEffectiveMagnetRange() : (player.magnet ? 200 : 0);
        if (magnetRange > 0) {
          const dx = player.x - pu.x;
          const dy = player.y - pu.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < magnetRange && dist > 0) {
            const strength = (1 - dist / magnetRange) * 8;
            pu.x += (dx / dist) * strength;
            pu.y += (dy / dist) * strength;
          }
        }
      }

      // Remove if off screen
      if (pu.y > this.canvasH + 50) {
        this.pool.release(pu);
      }
    });
  }

  _spawnCoin() {
    const pu = this.pool.get();
    pu.active = true;
    pu.type = 'coin';
    pu.x = Utils.random(40, this.canvasW - 40);
    pu.y = -30;
    pu.radius = 10;
    pu.bobOffset = Utils.random(0, Math.PI * 2);
  }

  _spawnPowerUp() {
    const types = ['shield', 'star', 'life', 'magnet', 'turbo'];
    const weights = [30, 10, 15, 20, 15];
    const type = this._weightedRandom(types, weights);

    const pu = this.pool.get();
    pu.active = true;
    pu.type = type;
    pu.x = Utils.random(50, this.canvasW - 50);
    pu.y = -30;
    pu.radius = 16;
  }

  _weightedRandom(items, weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  // Check collision with player and apply effects
  checkCollisions(player, particles, audio) {
    const collected = [];
    this.pool.forEach(pu => {
      if (!pu.active) return;
      if (Utils.circleCircle(player.x, player.y, player.radius, pu.x, pu.y + pu.bobOffset, pu.radius)) {
        collected.push(pu);
        this._applyPowerUp(pu, player, particles, audio);
        this.pool.release(pu);
      }
    });
    return collected;
  }

  _applyPowerUp(pu, player, particles, audio) {
    switch (pu.type) {
      case 'coin':
        particles.coinCollect(pu.x, pu.y);
        audio.playCoin();
        return { type: 'coin', points: 10 };

      case 'shield':
        player.shield = true;
        particles.powerUpCollect(pu.x, pu.y);
        audio.playPowerUp();
        return { type: 'shield' };

      case 'star':
        player.star = true;
        player.starTimer = 5.0;
        particles.powerUpCollect(pu.x, pu.y);
        audio.playPowerUp();
        return { type: 'star' };

      case 'life':
        if (player.lives < player.maxLives) {
          player.lives++;
        }
        particles.powerUpCollect(pu.x, pu.y);
        audio.playPowerUp();
        return { type: 'life' };

      case 'magnet':
        player.magnet = true;
        player.magnetTimer = 8.0;
        particles.powerUpCollect(pu.x, pu.y);
        audio.playPowerUp();
        return { type: 'magnet' };

      case 'turbo':
        player.turbo = true;
        player.turboTimer = 3.0;
        player.invulnerable = true;
        player.invulnerableTimer = 3.0;
        particles.powerUpCollect(pu.x, pu.y);
        audio.playBoost();
        return { type: 'turbo' };
    }
  }

  draw(ctx, time) {
    this.pool.forEach(pu => {
      if (!pu.active) return;

      const drawY = pu.y + pu.bobOffset;

      ctx.save();
      ctx.translate(pu.x, drawY);

      switch (pu.type) {
        case 'coin':
          this._drawCoin(ctx, pu, time);
          break;
        case 'shield':
          this._drawShield(ctx, pu, time);
          break;
        case 'star':
          this._drawStar(ctx, pu, time);
          break;
        case 'life':
          this._drawLife(ctx, pu, time);
          break;
        case 'magnet':
          this._drawMagnet(ctx, pu, time);
          break;
        case 'turbo':
          this._drawTurbo(ctx, pu, time);
          break;
      }

      ctx.restore();
    });
  }

  _drawCoin(ctx, pu, time) {
    const r = pu.radius;
    const scaleX = Math.abs(Math.cos(pu.animTime * 4));

    ctx.save();
    ctx.scale(scaleX || 0.1, 1);

    // Coin body
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
    grad.addColorStop(0, '#FFE44D');
    grad.addColorStop(0.7, '#FFD700');
    grad.addColorStop(1, '#CC9900');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Star symbol
    ctx.fillStyle = '#CC9900';
    ctx.font = `bold ${r}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);

    ctx.restore();

    // Glow
    ctx.fillStyle = `rgba(255, 215, 0, ${0.15 + Math.sin(time * 5) * 0.1})`;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawShield(ctx, pu, time) {
    const r = pu.radius;
    const pulse = 1 + Math.sin(time * 4) * 0.1;

    // Shield icon
    ctx.scale(pulse, pulse);

    // Body
    const grad = ctx.createLinearGradient(0, -r, 0, r);
    grad.addColorStop(0, '#64C8FF');
    grad.addColorStop(1, '#2080CC');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r, -r, r, 0, r * 0.7, r * 0.5);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, r * 0.5);
    ctx.bezierCurveTo(-r, 0, -r, -r, 0, -r);
    ctx.closePath();
    ctx.fill();

    // Shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.3, r * 0.3, r * 0.4, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Checkmark
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, 0);
    ctx.lineTo(-r * 0.05, r * 0.25);
    ctx.lineTo(r * 0.3, -r * 0.2);
    ctx.stroke();
  }

  _drawStar(ctx, pu, time) {
    const r = pu.radius;
    ctx.rotate(time * 2);

    // Rainbow gradient
    const hue = (time * 100) % 360;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, `hsl(${hue}, 100%, 80%)`);
    grad.addColorStop(1, `hsl(${hue + 60}, 100%, 50%)`);
    ctx.fillStyle = grad;

    // Star shape
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const radius = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();

    // Glow
    ctx.shadowColor = `hsl(${hue}, 100%, 70%)`;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  _drawLife(ctx, pu, time) {
    const r = pu.radius;
    const beat = 1 + Math.sin(time * 6) * 0.15;
    ctx.scale(beat, beat);

    // Heart shape
    ctx.fillStyle = '#FF4466';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.3);
    ctx.bezierCurveTo(-r, -r * 0.3, -r * 0.5, -r, 0, -r * 0.4);
    ctx.bezierCurveTo(r * 0.5, -r, r, -r * 0.3, 0, r * 0.3);
    ctx.closePath();
    ctx.fill();

    // Shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.35, r * 0.15, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Plus symbol
    ctx.fillStyle = 'white';
    ctx.fillRect(-1.5, -r * 0.3, 3, r * 0.35);
    ctx.fillRect(-r * 0.17, -r * 0.18, r * 0.35, 3);
  }

  _drawMagnet(ctx, pu, time) {
    const r = pu.radius;
    const pulse = 1 + Math.sin(time * 3) * 0.08;
    ctx.scale(pulse, pulse);

    // U-shape magnet
    ctx.strokeStyle = '#DD3333';
    ctx.lineWidth = r * 0.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.5, 0, Math.PI);
    ctx.stroke();

    // Silver tips
    ctx.fillStyle = '#ccc';
    ctx.fillRect(-r * 0.65, -r * 0.15, r * 0.35, r * 0.25);
    ctx.fillRect(r * 0.3, -r * 0.15, r * 0.35, r * 0.25);

    // Magnetic field lines
    ctx.strokeStyle = `rgba(100, 150, 255, ${0.3 + Math.sin(time * 5) * 0.2})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const offset = (time * 2 + i * 0.5) % 1;
      ctx.beginPath();
      ctx.arc(0, r * 0.3, r * (0.3 + offset * 0.5), Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    }
  }

  _drawTurbo(ctx, pu, time) {
    const r = pu.radius;
    const rot = time * 5;
    ctx.rotate(rot);

    // Lightning bolt in circle
    // Circle
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, '#FF8800');
    grad.addColorStop(1, '#CC4400');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Lightning bolt
    ctx.fillStyle = '#FFE44D';
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.6);
    ctx.lineTo(r * 0.1, -r * 0.1);
    ctx.lineTo(-r * 0.05, -r * 0.1);
    ctx.lineTo(r * 0.2, r * 0.6);
    ctx.lineTo(-r * 0.1, r * 0.1);
    ctx.lineTo(r * 0.05, r * 0.1);
    ctx.closePath();
    ctx.fill();

    // Glow
    ctx.shadowColor = '#FF8800';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}
