// ============================================================
// GlobeGame v2.0 — Boss Fight System
// ============================================================

class Boss {
  constructor() {
    this.reset();
  }

  reset() {
    this.active = false;
    this.type = '';
    this.x = 0;
    this.y = 0;
    this.w = 80;
    this.h = 80;
    this.hp = 5;
    this.maxHp = 5;
    this.vx = 0;
    this.vy = 0;
    this.phase = 0;
    this.phaseTimer = 0;
    this.attackTimer = 0;
    this.animTime = 0;
    this.hitFlash = 0;
    this.defeated = false;
    this.defeatTimer = 0;
    this.projectiles = [];
    this.enteringAnimation = true;
    this.enterTimer = 0;
  }
}

class BossManager {
  constructor(canvasW, canvasH) {
    this.canvasW = canvasW;
    this.canvasH = canvasH;
    this.boss = new Boss();
    this.lastBossAltitude = 0;
    this.bossInterval = 1000; // every 1000m
    this.bossActive = false;
    this.bossDefeatedCallback = null;
    this.warningTimer = 0;
    this.showWarning = false;
  }

  resize(w, h) {
    this.canvasW = w;
    this.canvasH = h;
  }

  reset() {
    this.boss.reset();
    this.lastBossAltitude = 0;
    this.bossActive = false;
    this.warningTimer = 0;
    this.showWarning = false;
  }

  shouldSpawnBoss(altitude) {
    if (this.bossActive) return false;
    if (this.showWarning) return false;
    const nextBossAt = this.lastBossAltitude + this.bossInterval;
    return altitude >= nextBossAt;
  }

  startWarning() {
    this.showWarning = true;
    this.warningTimer = 2.5;
  }

  spawnBoss(altitude) {
    this.bossActive = true;
    this.showWarning = false;
    const b = this.boss;
    b.reset();
    b.active = true;
    b.enteringAnimation = true;
    b.enterTimer = 0;

    // Choose boss type based on zone
    if (altitude < 1500) {
      this._setupCactus(b);
    } else if (altitude < 3000) {
      this._setupEagle(b);
    } else if (altitude < 5000) {
      this._setupStormCloud(b);
    } else {
      this._setupComet(b);
    }

    b.x = this.canvasW / 2;
    b.y = -b.h;
  }

  _setupCactus(b) {
    b.type = 'cactus';
    b.w = 50;
    b.h = 70;
    b.hp = 5;
    b.maxHp = 5;
    b.vx = 80;
    b.vy = 0;
  }

  _setupEagle(b) {
    b.type = 'eagle';
    b.w = 70;
    b.h = 50;
    b.hp = 7;
    b.maxHp = 7;
    b.vx = 100;
  }

  _setupStormCloud(b) {
    b.type = 'stormcloud';
    b.w = 100;
    b.h = 70;
    b.hp = 8;
    b.maxHp = 8;
    b.vx = 50;
  }

  _setupComet(b) {
    b.type = 'comet';
    b.w = 45;
    b.h = 45;
    b.hp = 6;
    b.maxHp = 6;
    b.vx = 120;
  }

  update(dt, playerX, playerY, particles, audio) {
    // Warning animation
    if (this.showWarning) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) {
        this.showWarning = false;
        this.spawnBoss(this.lastBossAltitude + this.bossInterval);
      }
      return null;
    }

    if (!this.bossActive || !this.boss.active) return null;

    const b = this.boss;
    b.animTime += dt;
    b.hitFlash = Math.max(0, b.hitFlash - dt * 5);

    // Entering animation
    if (b.enteringAnimation) {
      b.enterTimer += dt;
      b.y = Utils.lerp(-b.h, this.canvasH * 0.18, Utils.easeOutCubic(Math.min(b.enterTimer / 1.5, 1)));
      if (b.enterTimer >= 1.5) {
        b.enteringAnimation = false;
      }
      return null;
    }

    // Defeated
    if (b.defeated) {
      b.defeatTimer += dt;
      if (b.defeatTimer > 2) {
        this.bossActive = false;
        b.active = false;
        this.lastBossAltitude += this.bossInterval;
        return 'defeated';
      }
      // Explosion particles during defeat
      if (Math.random() < 0.3) {
        particles.burstExplosion(
          b.x + Utils.random(-b.w / 2, b.w / 2),
          b.y + Utils.random(-b.h / 2, b.h / 2),
          Utils.randomChoice(['255, 200, 50', '255, 100, 50', '255, 150, 50'])
        );
      }
      return null;
    }

    // Type-specific AI
    switch (b.type) {
      case 'cactus': this._updateCactus(b, dt, playerX, particles); break;
      case 'eagle': this._updateEagle(b, dt, playerX, playerY, particles); break;
      case 'stormcloud': this._updateStormCloud(b, dt, playerX, particles); break;
      case 'comet': this._updateComet(b, dt, playerX, playerY, particles); break;
    }

    // Update projectiles
    b.projectiles = b.projectiles.filter(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0 && p.y < this.canvasH + 50;
    });

    return null;
  }

  _updateCactus(b, dt, playerX, particles) {
    // Move side to side
    b.x += b.vx * dt;
    if (b.x > this.canvasW - b.w / 2 || b.x < b.w / 2) {
      b.vx *= -1;
    }

    // Shoot spines periodically
    b.attackTimer += dt;
    if (b.attackTimer > 1.8) {
      b.attackTimer = 0;
      // 3 spines in a spread
      for (let i = -1; i <= 1; i++) {
        b.projectiles.push({
          x: b.x + i * 15,
          y: b.y + b.h / 2,
          vx: i * 40,
          vy: 180,
          radius: 5,
          life: 3,
          type: 'spine'
        });
      }
    }
  }

  _updateEagle(b, dt, playerX, playerY, particles) {
    // Circle pattern
    b.phaseTimer += dt;
    const circleRadius = 80;
    const centerX = this.canvasW / 2;
    const centerY = this.canvasH * 0.2;
    b.x = centerX + Math.cos(b.phaseTimer * 1.5) * circleRadius;
    b.y = centerY + Math.sin(b.phaseTimer * 1.5) * circleRadius * 0.4;

    // Dive attack every 3s
    b.attackTimer += dt;
    if (b.attackTimer > 3 && b.phase === 0) {
      b.phase = 1; // diving
      b.attackTimer = 0;
      b.vx = (playerX - b.x) * 1.5;
      b.vy = 300;
    }

    if (b.phase === 1) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy -= 400 * dt; // arc back up
      if (b.y < centerY - 20) {
        b.phase = 0;
        b.vy = 0;
      }
    }

    // Feather projectiles during dive
    if (b.phase === 1 && Math.random() < 0.2) {
      b.projectiles.push({
        x: b.x,
        y: b.y,
        vx: Utils.random(-30, 30),
        vy: 150,
        radius: 6,
        life: 2,
        type: 'feather'
      });
    }
  }

  _updateStormCloud(b, dt, playerX, particles) {
    // Slowly drift side to side toward player
    const targetX = playerX;
    b.x += (targetX - b.x) * 0.5 * dt;
    b.x = Utils.clamp(b.x, b.w / 2, this.canvasW - b.w / 2);

    // Lightning strikes
    b.attackTimer += dt;
    if (b.attackTimer > 2) {
      b.attackTimer = 0;
      // Lightning bolt below
      b.projectiles.push({
        x: b.x + Utils.random(-30, 30),
        y: b.y + b.h / 2,
        vx: 0,
        vy: 350,
        radius: 12,
        life: 2,
        type: 'lightning',
        width: 15
      });
      // Rain drops
      for (let i = 0; i < 4; i++) {
        b.projectiles.push({
          x: b.x + Utils.random(-b.w / 2, b.w / 2),
          y: b.y + b.h / 2,
          vx: Utils.random(-20, 20),
          vy: Utils.random(150, 250),
          radius: 4,
          life: 2.5,
          type: 'raindrop'
        });
      }
    }
  }

  _updateComet(b, dt, playerX, playerY, particles) {
    // Chase toward player
    const dx = playerX - b.x;
    const dy = playerY - b.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const speed = 100 + b.animTime * 5; // gradually faster

    b.x += (dx / dist) * speed * dt;
    b.y += (dy / dist) * speed * dt;

    // Don't go below player
    b.y = Math.min(b.y, playerY - 60);

    // Fire trail
    if (Math.random() < 0.5) {
      b.projectiles.push({
        x: b.x + Utils.random(-10, 10),
        y: b.y + Utils.random(-10, 10),
        vx: Utils.random(-20, 20),
        vy: Utils.random(40, 100),
        radius: 5,
        life: 1,
        type: 'fire'
      });
    }

    // Auto-defeat after 20 seconds (it disintegrates)
    if (b.animTime > 20) {
      b.hp = 0;
      this._defeatBoss(b, particles);
    }
  }

  // Called when player blows at boss
  hitBoss(particles, audio) {
    const b = this.boss;
    if (!b.active || b.defeated || b.enteringAnimation) return false;

    b.hp--;
    b.hitFlash = 1;
    audio.playHit();
    particles.hitEffect(b.x, b.y);

    if (b.hp <= 0) {
      this._defeatBoss(b, particles);
      return true;
    }
    return false;
  }

  _defeatBoss(b, particles) {
    b.defeated = true;
    b.defeatTimer = 0;
    particles.deathExplosion(b.x, b.y);
    Utils.shake(12);
  }

  // Check if player hits boss body
  checkPlayerCollision(playerX, playerY, playerRadius) {
    const b = this.boss;
    if (!b.active || b.defeated || b.enteringAnimation) return false;
    return Utils.circleRect(
      playerX, playerY, playerRadius * 0.7,
      b.x - b.w / 2, b.y - b.h / 2, b.w, b.h
    );
  }

  // Check if projectiles hit player
  checkProjectileCollisions(playerX, playerY, playerRadius) {
    const hits = [];
    this.boss.projectiles = this.boss.projectiles.filter(p => {
      if (Utils.circleCircle(playerX, playerY, playerRadius * 0.7, p.x, p.y, p.radius)) {
        hits.push(p);
        return false;
      }
      return true;
    });
    return hits;
  }

  // Check if blow hits boss
  checkBlowHit(blowArea) {
    const b = this.boss;
    if (!b.active || b.defeated || b.enteringAnimation) return false;
    return Utils.circleRect(
      blowArea.x, blowArea.y, blowArea.radius,
      b.x - b.w / 2, b.y - b.h / 2, b.w, b.h
    );
  }

  draw(ctx, time) {
    // Warning banner
    if (this.showWarning) {
      this._drawWarning(ctx, time);
      return;
    }

    const b = this.boss;
    if (!b.active) return;

    // Draw projectiles first
    b.projectiles.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      switch (p.type) {
        case 'spine':
          ctx.fillStyle = '#2d5a00';
          ctx.beginPath();
          ctx.moveTo(0, -p.radius);
          ctx.lineTo(-3, p.radius);
          ctx.lineTo(3, p.radius);
          ctx.closePath();
          ctx.fill();
          break;
        case 'feather':
          ctx.fillStyle = '#8B6914';
          ctx.beginPath();
          ctx.ellipse(0, 0, 3, p.radius, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'lightning':
          ctx.strokeStyle = `rgba(255, 255, 100, ${0.5 + Math.sin(time * 20) * 0.5})`;
          ctx.lineWidth = p.width || 4;
          ctx.beginPath();
          ctx.moveTo(0, -20);
          ctx.lineTo(5, -5);
          ctx.lineTo(-5, 5);
          ctx.lineTo(0, 20);
          ctx.stroke();
          ctx.shadowColor = 'yellow';
          ctx.shadowBlur = 8;
          ctx.stroke();
          ctx.shadowBlur = 0;
          break;
        case 'raindrop':
          ctx.fillStyle = 'rgba(100, 150, 255, 0.7)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 2, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'fire':
          const fireAlpha = p.life;
          ctx.fillStyle = `rgba(255, ${Math.floor(100 + p.life * 100)}, 0, ${fireAlpha * 0.6})`;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * p.life, 0, Math.PI * 2);
          ctx.fill();
          break;
      }
      ctx.restore();
    });

    // Draw boss
    ctx.save();
    ctx.translate(b.x, b.y);

    // Defeat shake
    if (b.defeated) {
      ctx.translate(Utils.random(-5, 5), Utils.random(-5, 5));
      ctx.globalAlpha = Math.max(0, 1 - b.defeatTimer / 2);
    }

    // Hit flash
    if (b.hitFlash > 0) {
      ctx.filter = `brightness(${1 + b.hitFlash})`;
    }

    switch (b.type) {
      case 'cactus': this._drawCactus(ctx, b, time); break;
      case 'eagle': this._drawEagle(ctx, b, time); break;
      case 'stormcloud': this._drawStormCloud(ctx, b, time); break;
      case 'comet': this._drawComet(ctx, b, time); break;
    }

    ctx.filter = 'none';
    ctx.restore();

    // HP Bar
    if (b.active && !b.defeated && !b.enteringAnimation) {
      this._drawHPBar(ctx, b);
    }
  }

  _drawWarning(ctx, time) {
    const flash = Math.sin(time * 8) > 0;
    ctx.save();

    // Red tint overlay
    ctx.fillStyle = `rgba(255, 0, 0, ${flash ? 0.08 : 0.03})`;
    ctx.fillRect(0, 0, this.canvasW, this.canvasH);

    // Warning text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 28px Fredoka, sans-serif';
    ctx.fillStyle = flash ? '#FF4444' : '#CC2222';
    ctx.shadowColor = 'rgba(255, 0, 0, 0.5)';
    ctx.shadowBlur = 15;
    ctx.fillText('⚠️ ¡JEFE ACERCÁNDOSE! ⚠️', this.canvasW / 2, this.canvasH * 0.35);
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  _drawCactus(ctx, b, time) {
    const s = b.w / 2;
    // Body
    ctx.fillStyle = '#2d8a00';
    Utils.roundRect(ctx, -s * 0.5, -s * 1.2, s, s * 2.4, 8);
    ctx.fill();

    // Arms
    ctx.fillStyle = '#3aaa00';
    Utils.roundRect(ctx, -s, -s * 0.6, s * 0.5, s * 1.2, 6);
    ctx.fill();
    Utils.roundRect(ctx, s * 0.5, -s * 0.3, s * 0.5, s * 1, 6);
    ctx.fill();

    // Eyes (angry)
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(-s * 0.2, -s * 0.5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.2, -s * 0.5, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'red';
    ctx.beginPath();
    ctx.arc(-s * 0.2, -s * 0.48, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.2, -s * 0.48, 3, 0, Math.PI * 2);
    ctx.fill();

    // Angry eyebrows
    ctx.strokeStyle = '#1a5a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, -s * 0.7);
    ctx.lineTo(-s * 0.08, -s * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.35, -s * 0.7);
    ctx.lineTo(s * 0.08, -s * 0.6);
    ctx.stroke();

    // Spines
    ctx.strokeStyle = '#1a5a00';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + time * 0.5;
      const sx = Math.cos(angle) * s * 1.4;
      const sy = Math.sin(angle) * s * 0.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * s * 0.5, Math.sin(angle) * s * 0.5);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
  }

  _drawEagle(ctx, b, time) {
    const s = b.w / 2;
    const flapAngle = Math.sin(time * 6) * 0.6;

    // Wings
    ctx.fillStyle = '#5a3a1a';
    ctx.save();
    ctx.rotate(flapAngle);
    ctx.beginPath();
    ctx.ellipse(-s * 0.2, 0, s * 1.2, s * 0.25, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(-flapAngle);
    ctx.beginPath();
    ctx.ellipse(s * 0.2, 0, s * 1.2, s * 0.25, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Body
    ctx.fillStyle = '#7a4a1a';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.4, s * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(0, -s * 0.45, s * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#ff4400';
    ctx.beginPath();
    ctx.arc(-s * 0.1, -s * 0.48, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.1, -s * 0.48, 3, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.35);
    ctx.lineTo(-5, -s * 0.55);
    ctx.lineTo(5, -s * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  _drawStormCloud(ctx, b, time) {
    const s = b.w / 2;

    // Dark cloud
    ctx.fillStyle = '#3a3050';
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-s * 0.4, -s * 0.15, s * 0.5, s * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(s * 0.3, -s * 0.1, s * 0.55, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner glow (lightning)
    const flash = Math.sin(time * 5) > 0.7;
    if (flash) {
      ctx.fillStyle = 'rgba(255, 255, 200, 0.3)';
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.1, s * 0.6, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Angry face
    ctx.fillStyle = flash ? '#ff8' : '#aaa';
    ctx.beginPath();
    ctx.arc(-s * 0.25, -s * 0.05, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.15, -s * 0.05, 5, 0, Math.PI * 2);
    ctx.fill();

    // Angry mouth
    ctx.strokeStyle = flash ? '#ff8' : '#888';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, s * 0.15, s * 0.2, Math.PI + 0.3, -0.3);
    ctx.stroke();
  }

  _drawComet(ctx, b, time) {
    const s = b.w / 2;

    // Tail
    ctx.fillStyle = `rgba(255, 150, 0, ${0.3 + Math.sin(time * 10) * 0.1})`;
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s);
    ctx.lineTo(0, s * 2.5);
    ctx.lineTo(s * 0.3, s);
    ctx.closePath();
    ctx.fill();

    // Outer glow
    const glow = ctx.createRadialGradient(0, 0, s * 0.3, 0, 0, s * 1.2);
    glow.addColorStop(0, 'rgba(255, 200, 50, 0.5)');
    glow.addColorStop(1, 'rgba(255, 100, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Core
    const core = ctx.createRadialGradient(-3, -3, 0, 0, 0, s);
    core.addColorStop(0, '#fff');
    core.addColorStop(0.3, '#ffcc00');
    core.addColorStop(0.7, '#ff6600');
    core.addColorStop(1, '#cc3300');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, s, 0, Math.PI * 2);
    ctx.fill();

    // Angry face
    ctx.fillStyle = '#330000';
    ctx.beginPath();
    ctx.arc(-s * 0.25, -s * 0.1, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.2, -s * 0.1, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#330000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, s * 0.15, s * 0.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  _drawHPBar(ctx, b) {
    const barW = 120;
    const barH = 8;
    const x = this.canvasW / 2 - barW / 2;
    const y = 70;
    const pct = b.hp / b.maxHp;

    // Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    Utils.roundRect(ctx, x - 2, y - 2, barW + 4, barH + 4, 5);
    ctx.fill();

    // HP fill
    const hpColor = pct > 0.5 ? '#44cc44' : pct > 0.25 ? '#ccaa00' : '#cc4444';
    ctx.fillStyle = hpColor;
    Utils.roundRect(ctx, x, y, barW * pct, barH, 3);
    ctx.fill();

    // Boss name
    const bossNames = {
      'cactus': '🌵 Cactus Volador',
      'eagle': '🦅 El Águila',
      'stormcloud': '⛈️ Nube Negra',
      'comet': '☄️ El Cometa'
    };
    ctx.fillStyle = 'white';
    ctx.font = 'bold 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bossNames[b.type] || 'JEFE', this.canvasW / 2, y - 6);
  }
}
