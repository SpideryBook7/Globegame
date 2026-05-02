// ============================================================
// GlobeGame — Obstacle System
// ============================================================

class Obstacle {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 0;
    this.y = 0;
    this.w = 30;
    this.h = 30;
    this.radius = 15;
    this.type = 'tack';
    this.active = false;
    this.vx = 0;
    this.vy = 0;
    this.rotation = 0;
    this.rotationSpeed = 0;
    this.damage = 1;
    this.instant = false;
    this.pushable = false;
    this.animTime = 0;
    this.spawned = false;
    this.flashTimer = 0;
    this.hitbox = null;
    this._nearMissed = false;
  }
}

class ObstacleManager {
  constructor(canvasWidth, canvasHeight) {
    this.canvasW = canvasWidth;
    this.canvasH = canvasHeight;

    this.pool = new ObjectPool(
      () => new Obstacle(),
      (o) => o.reset(),
      50
    );

    this.spawnTimer = 0;
    this.spawnInterval = 1.5; // seconds between spawns
    this.minSpawnInterval = 0.4;
    this.difficultyScale = 1.0;
  }

  resize(w, h) {
    this.canvasW = w;
    this.canvasH = h;
  }

  reset() {
    this.pool.releaseAll();
    this.spawnTimer = 0;
    this.spawnInterval = 1.5;
    this.difficultyScale = 1.0;
  }

  setDifficulty(altitude) {
    // Increase difficulty with altitude
    if (altitude < 500) {
      this.difficultyScale = 1.0;
      this.spawnInterval = 1.8;
    } else if (altitude < 1500) {
      this.difficultyScale = 1.3;
      this.spawnInterval = 1.4;
    } else if (altitude < 3000) {
      this.difficultyScale = 1.6;
      this.spawnInterval = 1.0;
    } else if (altitude < 5000) {
      this.difficultyScale = 2.0;
      this.spawnInterval = 0.8;
    } else {
      this.difficultyScale = 2.5;
      this.spawnInterval = 0.5;
    }
  }

  update(dt, altitude, scrollSpeed) {
    this.setDifficulty(altitude);

    // Spawn timer
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this._spawnObstacle(altitude);
    }

    // Update obstacles
    this.pool.forEach((obs) => {
      obs.animTime += dt;

      // Movement
      obs.x += obs.vx * dt;
      obs.y += obs.vy * dt + scrollSpeed * dt;
      obs.rotation += obs.rotationSpeed * dt;

      // Type-specific behavior
      if (obs.type === 'bird') {
        // Sinusoidal movement
        obs.x += Math.sin(obs.animTime * 3) * 1.5;
      } else if (obs.type === 'lightning') {
        // Flash warning then strike
        obs.flashTimer += dt;
      } else if (obs.type === 'fan') {
        // Stationary, just animates
      }

      // Bounce off walls for birds and paper planes
      if (obs.type === 'bird' || obs.type === 'paperplane') {
        if (obs.x < 0 || obs.x > this.canvasW) {
          obs.vx *= -1;
          obs.x = Utils.clamp(obs.x, 0, this.canvasW);
        }
      }

      // Remove if off screen
      if (obs.y > this.canvasH + 100 || obs.y < -200) {
        this.pool.release(obs);
      }
    });
  }

  _spawnObstacle(altitude, forceX, forceType) {
    const zone = this._getZone(altitude);
    const types = this._getTypesForZone(zone);
    const type = forceType || Utils.randomChoice(types);

    const obs = this.pool.get();
    obs.active = true;
    obs.type = type;
    obs.animTime = 0;
    obs._nearMissed = false;

    switch (type) {
      case 'tack':
        obs.w = 20;
        obs.h = 20;
        obs.radius = 12;
        obs.x = forceX !== undefined ? forceX : Utils.random(30, this.canvasW - 30);
        obs.y = -50;
        obs.vy = 0;
        obs.vx = 0;
        obs.rotation = Utils.random(0, Math.PI * 2);
        obs.rotationSpeed = Utils.random(-2, 2);
        obs.pushable = false;
        obs.damage = 1;
        break;

      case 'bird':
        obs.w = 35;
        obs.h = 20;
        obs.radius = 18;
        obs.x = Math.random() > 0.5 ? -30 : this.canvasW + 30;
        obs.y = Utils.random(50, this.canvasH * 0.6);
        obs.vx = obs.x < 0 ? Utils.random(60, 120) : Utils.random(-120, -60);
        obs.vy = 0;
        obs.pushable = true;
        obs.damage = 1;
        break;

      case 'paperplane':
        obs.w = 30;
        obs.h = 15;
        obs.radius = 16;
        obs.x = Math.random() > 0.5 ? -20 : this.canvasW + 20;
        obs.y = Utils.random(50, this.canvasH * 0.5);
        const angle = Utils.random(-0.5, 0.5);
        const speed = Utils.random(80, 160);
        obs.vx = obs.x < 0 ? speed : -speed;
        obs.vy = Math.sin(angle) * speed * 0.3;
        obs.rotation = obs.vx > 0 ? -angle : Math.PI - angle;
        obs.rotationSpeed = 0;
        obs.pushable = true;
        obs.damage = 1;
        break;

      case 'lightning':
        obs.w = 15;
        obs.h = 80;
        obs.radius = 20;
        obs.x = Utils.random(40, this.canvasW - 40);
        obs.y = -100;
        obs.vy = Utils.random(300, 500);
        obs.vx = 0;
        obs.instant = true;
        obs.pushable = false;
        obs.damage = 99;
        obs.flashTimer = 0;
        break;

      case 'fan':
        obs.w = 40;
        obs.h = 40;
        obs.radius = 25;
        obs.x = Math.random() > 0.5 ? 30 : this.canvasW - 30;
        obs.y = -50;
        obs.vy = 0;
        obs.vx = 0;
        obs.pushable = false;
        obs.damage = 0;
        obs.pushDirection = obs.x < this.canvasW / 2 ? 1 : -1;
        break;

      case 'asteroid':
        obs.w = Utils.random(25, 50);
        obs.h = obs.w;
        obs.radius = obs.w * 0.5;
        obs.x = Utils.random(30, this.canvasW - 30);
        obs.y = -60;
        obs.vx = Utils.random(-40, 40);
        obs.vy = Utils.random(20, 80);
        obs.rotation = Utils.random(0, Math.PI * 2);
        obs.rotationSpeed = Utils.random(-3, 3);
        obs.pushable = false;
        obs.damage = 1;
        break;

      case 'satellite':
        obs.w = 35;
        obs.h = 15;
        obs.radius = 20;
        obs.x = Math.random() > 0.5 ? -30 : this.canvasW + 30;
        obs.y = Utils.random(50, this.canvasH * 0.5);
        obs.vx = obs.x < 0 ? Utils.random(100, 180) : Utils.random(-180, -100);
        obs.vy = 0;
        obs.pushable = false;
        obs.damage = 1;
        break;
    }

    return obs;
  }

  _getZone(altitude) {
    if (altitude < 500) return 'city';
    if (altitude < 1500) return 'sky';
    if (altitude < 3000) return 'storm';
    if (altitude < 5000) return 'sunset';
    return 'space';
  }

  _getTypesForZone(zone) {
    switch (zone) {
      case 'city': return ['tack', 'tack', 'bird'];
      case 'sky': return ['tack', 'bird', 'paperplane', 'paperplane'];
      case 'storm': return ['bird', 'paperplane', 'lightning', 'fan', 'tack'];
      case 'sunset': return ['tack', 'bird', 'paperplane', 'lightning', 'fan'];
      case 'space': return ['asteroid', 'asteroid', 'satellite', 'lightning'];
      default: return ['tack'];
    }
  }

  // Check collision with player
  checkCollisions(player) {
    const hits = [];
    this.pool.forEach(obs => {
      if (!obs.active) return;
      if (Utils.circleCircle(
        player.x, player.y, player.radius * 0.8,
        obs.x, obs.y, obs.radius * 0.7
      )) {
        hits.push(obs);
      }
    });
    return hits;
  }

  // Apply blow force to pushable obstacles
  applyBlow(blowArea) {
    this.pool.forEach(obs => {
      if (!obs.active || !obs.pushable) return;
      if (Utils.circleCircle(
        blowArea.x, blowArea.y, blowArea.radius,
        obs.x, obs.y, obs.radius
      )) {
        // Push away from player
        const dx = obs.x - blowArea.x;
        const dy = obs.y - blowArea.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = 300;
        obs.vx += (dx / dist) * force;
        obs.vy += (dy / dist) * force * 0.5;
      }
    });
  }

  // Apply fan push to player
  getFanPush(playerX, playerY) {
    let pushX = 0;
    this.pool.forEach(obs => {
      if (obs.type !== 'fan' || !obs.active) return;
      const dist = Utils.distance(playerX, playerY, obs.x, obs.y);
      if (dist < 200) {
        const strength = (1 - dist / 200) * 3;
        pushX += obs.pushDirection * strength;
      }
    });
    return pushX;
  }

  draw(ctx, time) {
    this.pool.forEach(obs => {
      if (!obs.active) return;

      ctx.save();
      ctx.translate(obs.x, obs.y);
      ctx.rotate(obs.rotation);

      switch (obs.type) {
        case 'tack':
          this._drawTack(ctx, obs);
          break;
        case 'bird':
          this._drawBird(ctx, obs, time);
          break;
        case 'paperplane':
          this._drawPaperPlane(ctx, obs);
          break;
        case 'lightning':
          this._drawLightning(ctx, obs, time);
          break;
        case 'fan':
          this._drawFan(ctx, obs, time);
          break;
        case 'asteroid':
          this._drawAsteroid(ctx, obs);
          break;
        case 'satellite':
          this._drawSatellite(ctx, obs, time);
          break;
      }

      ctx.restore();
    });
  }

  _drawTack(ctx, obs) {
    // Thumbtack / pin
    const s = obs.radius;
    // Pointy part
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(-s * 0.3, s * 0.3);
    ctx.lineTo(s * 0.3, s * 0.3);
    ctx.closePath();
    ctx.fill();
    // Head
    ctx.fillStyle = '#e04040';
    ctx.beginPath();
    ctx.arc(0, s * 0.4, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Shine
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(-s * 0.15, s * 0.25, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawBird(ctx, obs, time) {
    const s = obs.radius;
    const flapAngle = Math.sin(obs.animTime * 10) * 0.5;

    // Body
    ctx.fillStyle = '#2D5016';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.7, s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wings
    ctx.fillStyle = '#3D7020';
    ctx.save();
    ctx.rotate(flapAngle);
    ctx.beginPath();
    ctx.ellipse(-s * 0.3, -s * 0.1, s * 0.8, s * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(-flapAngle);
    ctx.beginPath();
    ctx.ellipse(s * 0.3, -s * 0.1, s * 0.8, s * 0.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Eye
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(s * 0.2 * (obs.vx > 0 ? 1 : -1), -s * 0.1, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(s * 0.25 * (obs.vx > 0 ? 1 : -1), -s * 0.1, s * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = '#FF9800';
    const beakDir = obs.vx > 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(s * 0.5 * beakDir, -s * 0.05);
    ctx.lineTo(s * 0.8 * beakDir, 0);
    ctx.lineTo(s * 0.5 * beakDir, s * 0.08);
    ctx.closePath();
    ctx.fill();
  }

  _drawPaperPlane(ctx, obs) {
    const s = obs.radius;
    ctx.fillStyle = '#f5f5f5';
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(s, 0);
    ctx.lineTo(-s * 0.6, -s * 0.5);
    ctx.lineTo(-s * 0.3, 0);
    ctx.lineTo(-s * 0.6, s * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fold line
    ctx.strokeStyle = '#ddd';
    ctx.beginPath();
    ctx.moveTo(s, 0);
    ctx.lineTo(-s * 0.3, 0);
    ctx.stroke();
  }

  _drawLightning(ctx, obs, time) {
    const s = obs.radius;
    const flash = Math.sin(time * 20) > 0 ? 1 : 0.7;

    // Warning indicator line
    ctx.strokeStyle = `rgba(255, 255, 100, ${0.3 * flash})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, -s * 3);
    ctx.lineTo(0, s * 3);
    ctx.stroke();
    ctx.setLineDash([]);

    // Lightning bolt
    ctx.fillStyle = `rgba(255, 255, 50, ${flash})`;
    ctx.strokeStyle = `rgba(255, 200, 0, ${flash})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, -s);
    ctx.lineTo(s * 0.1, -s * 0.2);
    ctx.lineTo(-s * 0.1, -s * 0.2);
    ctx.lineTo(s * 0.3, s);
    ctx.lineTo(-s * 0.1, s * 0.2);
    ctx.lineTo(s * 0.1, s * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glow
    ctx.shadowColor = 'rgba(255, 255, 100, 0.8)';
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  _drawFan(ctx, obs, time) {
    const s = obs.radius;
    const spin = time * 8;

    // Base
    ctx.fillStyle = '#556';
    ctx.fillRect(-s * 0.3, -s * 0.1, s * 0.6, s * 0.8);

    // Blades
    ctx.fillStyle = '#8899aa';
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(spin + i * Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.4, s * 0.15, s * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center
    ctx.fillStyle = '#445';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Wind lines
    const dir = obs.pushDirection || 1;
    ctx.strokeStyle = `rgba(200, 220, 255, ${0.3 + Math.sin(time * 5) * 0.2})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const wx = dir * (s + i * 15 + Math.sin(time * 3 + i) * 5);
      ctx.beginPath();
      ctx.moveTo(wx, -s * 0.3 + i * s * 0.3);
      ctx.lineTo(wx + dir * 20, -s * 0.3 + i * s * 0.3);
      ctx.stroke();
    }
  }

  _drawAsteroid(ctx, obs) {
    const s = obs.radius;

    // Rocky body
    const grad = ctx.createRadialGradient(-s * 0.2, -s * 0.2, s * 0.1, 0, 0, s);
    grad.addColorStop(0, '#8B7355');
    grad.addColorStop(0.7, '#5C4033');
    grad.addColorStop(1, '#3B2716');

    ctx.fillStyle = grad;
    ctx.beginPath();
    // Irregular shape
    const points = 8;
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const r = s * (0.7 + Math.sin(i * 2.5) * 0.3);
      if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
      else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.fill();

    // Craters
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(s * 0.2, -s * 0.1, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-s * 0.15, s * 0.2, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawSatellite(ctx, obs, time) {
    const s = obs.radius;

    // Solar panels
    ctx.fillStyle = '#2244AA';
    ctx.fillRect(-s * 0.8, -s * 0.3, s * 0.5, s * 0.6);
    ctx.fillRect(s * 0.3, -s * 0.3, s * 0.5, s * 0.6);

    // Panel grid
    ctx.strokeStyle = '#3366CC';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.8 + i * s * 0.17, -s * 0.3);
      ctx.lineTo(-s * 0.8 + i * s * 0.17, s * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.3 + i * s * 0.17, -s * 0.3);
      ctx.lineTo(s * 0.3 + i * s * 0.17, s * 0.3);
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = '#ddd';
    ctx.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.4);

    // Antenna
    ctx.strokeStyle = '#aaa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.2);
    ctx.lineTo(0, -s * 0.5);
    ctx.stroke();

    // Blinking light
    if (Math.sin(time * 3) > 0) {
      ctx.fillStyle = '#ff0000';
      ctx.beginPath();
      ctx.arc(0, -s * 0.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
