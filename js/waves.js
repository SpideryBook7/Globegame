// ============================================================
// GlobeGame v2.0 — Wave System + Formations + Bonus Rounds
// ============================================================

class WaveManager {
  constructor() {
    this.currentWave = 0;
    this.waveTimer = 0;
    this.waveDuration = 25; // seconds per wave
    this.waveTransition = false;
    this.transitionTimer = 0;
    this.transitionDuration = 3;

    // Formation system
    this.activeFormation = null;
    this.formationTimer = 0;
    this.formationInterval = 6; // seconds between formations
    this.formationQueue = [];

    // Bonus round
    this.bonusActive = false;
    this.bonusTimer = 0;
    this.bonusDuration = 12;

    // Events
    this.activeEvent = null;
    this.eventTimer = 0;
    this.eventCooldown = 0;

    // Zone transition
    this.zoneTransition = null; // { name, timer }

    // Near-miss tracking
    this.nearMissThreshold = 8; // pixels extra beyond collision

    // Wave definitions
    this.waveTypes = [
      { formations: ['funnel', 'zigzag'], spawnRate: 1.4, coinRate: 1.0 },
      { formations: ['wall_gap', 'zigzag'], spawnRate: 1.3, coinRate: 1.2 },
      { formations: ['spiral', 'funnel', 'rain'], spawnRate: 1.2, coinRate: 1.0 },
      { formations: ['wall_gap', 'diagonal', 'zigzag'], spawnRate: 1.0, coinRate: 0.8 },
      { formations: ['spiral', 'rain', 'funnel'], spawnRate: 0.9, coinRate: 1.5 }, // harder but more coins
    ];
  }

  reset() {
    this.currentWave = 0;
    this.waveTimer = 0;
    this.waveTransition = false;
    this.transitionTimer = 0;
    this.activeFormation = null;
    this.formationTimer = 0;
    this.formationQueue = [];
    this.bonusActive = false;
    this.bonusTimer = 0;
    this.activeEvent = null;
    this.eventTimer = 0;
    this.eventCooldown = 0;
    this.zoneTransition = null;
  }

  getCurrentWaveConfig() {
    const idx = this.currentWave % this.waveTypes.length;
    return this.waveTypes[idx];
  }

  update(dt, canvasW, canvasH, obstacles, powerups, altitude) {
    // --- Bonus Round ---
    if (this.bonusActive) {
      this.bonusTimer -= dt;
      if (this.bonusTimer <= 0) {
        this.bonusActive = false;
      }
      return;
    }

    // --- Wave Timer ---
    this.waveTimer += dt;

    // --- Wave Transition ---
    if (this.waveTransition) {
      this.transitionTimer -= dt;
      if (this.transitionTimer <= 0) {
        this.waveTransition = false;
        // Every 5 waves → bonus round
        if (this.currentWave > 0 && this.currentWave % 5 === 0) {
          this.startBonusRound();
        }
      }
      return;
    }

    // Progress to next wave
    if (this.waveTimer >= this.waveDuration) {
      this.currentWave++;
      this.waveTimer = 0;
      this.waveTransition = true;
      this.transitionTimer = this.transitionDuration;
      this.formationTimer = 0;
      return;
    }

    // --- Formation Spawning ---
    this.formationTimer += dt;
    const config = this.getCurrentWaveConfig();
    const formationInterval = this.formationInterval / (1 + this.currentWave * 0.05);

    if (this.formationTimer >= formationInterval && !this.activeFormation) {
      const formType = Utils.randomChoice(config.formations);
      this._startFormation(formType, canvasW, canvasH, obstacles);
      this.formationTimer = 0;
    }

    // Update active formation
    if (this.activeFormation) {
      this.activeFormation.timer -= dt;
      if (this.activeFormation.timer <= 0) {
        this.activeFormation = null;
      }
    }

    // --- Random Events ---
    this.eventCooldown -= dt;
    if (!this.activeEvent && this.eventCooldown <= 0 && Math.random() < 0.002) {
      this._startRandomEvent();
    }

    if (this.activeEvent) {
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) {
        this.activeEvent = null;
      }
    }

    // --- Zone Transition ---
    if (this.zoneTransition) {
      this.zoneTransition.timer -= dt;
      if (this.zoneTransition.timer <= 0) {
        this.zoneTransition = null;
      }
    }
  }

  _startFormation(type, canvasW, canvasH, obstacles) {
    this.activeFormation = {
      type: type,
      timer: 5,
      spawned: false
    };

    // Generate obstacle positions for the formation
    const positions = this._generateFormation(type, canvasW, canvasH);
    this.formationQueue = positions;
  }

  _generateFormation(type, w, h) {
    const positions = [];
    const margin = 40;

    switch (type) {
      case 'zigzag': {
        // Zigzag pattern from top
        const steps = 6;
        for (let i = 0; i < steps; i++) {
          positions.push({
            x: i % 2 === 0 ? margin + Utils.random(0, w * 0.25) : w - margin - Utils.random(0, w * 0.25),
            yDelay: i * 0.6,
            type: 'tack'
          });
        }
        break;
      }

      case 'funnel': {
        // Narrow funnel with gap
        const gapX = Utils.random(w * 0.3, w * 0.7);
        const gapW = 70 + Utils.random(0, 30);
        for (let i = 0; i < 5; i++) {
          // Left side
          positions.push({
            x: Utils.random(margin, gapX - gapW / 2),
            yDelay: i * 0.3,
            type: 'tack'
          });
          // Right side
          positions.push({
            x: Utils.random(gapX + gapW / 2, w - margin),
            yDelay: i * 0.3,
            type: 'tack'
          });
        }
        break;
      }

      case 'wall_gap': {
        // Wall of obstacles with one gap
        const gapPos = Utils.randomInt(1, 4);
        const cols = 5;
        const colW = (w - margin * 2) / cols;
        for (let i = 0; i < cols; i++) {
          if (i === gapPos) continue; // gap
          positions.push({
            x: margin + i * colW + colW / 2,
            yDelay: 0,
            type: 'tack'
          });
        }
        break;
      }

      case 'spiral': {
        // Spiral pattern
        const cx = w / 2;
        const steps = 8;
        for (let i = 0; i < steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const r = 40 + i * 15;
          positions.push({
            x: cx + Math.cos(angle) * r,
            yDelay: i * 0.4,
            type: i % 3 === 0 ? 'bird' : 'tack'
          });
        }
        break;
      }

      case 'rain': {
        // Diagonal rain of obstacles
        const count = 8;
        for (let i = 0; i < count; i++) {
          positions.push({
            x: Utils.random(margin, w - margin),
            yDelay: i * 0.35,
            type: Utils.randomChoice(['tack', 'paperplane'])
          });
        }
        break;
      }

      case 'diagonal': {
        // Diagonal line
        const fromLeft = Math.random() > 0.5;
        const steps = 6;
        for (let i = 0; i < steps; i++) {
          const t = i / (steps - 1);
          positions.push({
            x: fromLeft ? Utils.lerp(margin, w - margin, t) : Utils.lerp(w - margin, margin, t),
            yDelay: i * 0.5,
            type: 'tack'
          });
        }
        break;
      }
    }

    return positions;
  }

  // Get next formation obstacle to spawn (called by ObstacleManager)
  getNextFormationSpawn(dt) {
    if (this.formationQueue.length === 0) return null;

    // Decrease delay on all items
    for (const item of this.formationQueue) {
      item.yDelay -= dt;
    }

    // Return items that are ready
    const ready = [];
    this.formationQueue = this.formationQueue.filter(item => {
      if (item.yDelay <= 0) {
        ready.push(item);
        return false;
      }
      return true;
    });

    return ready.length > 0 ? ready : null;
  }

  startBonusRound() {
    this.bonusActive = true;
    this.bonusTimer = this.bonusDuration;
  }

  _startRandomEvent() {
    const events = ['star_rain', 'wind_chaos', 'fever_time', 'coin_trail'];
    this.activeEvent = Utils.randomChoice(events);
    this.eventTimer = 8;
    this.eventCooldown = 20;
  }

  // Check near-miss (obstacle was super close but didn't hit)
  checkNearMiss(playerX, playerY, playerRadius, obsX, obsY, obsRadius) {
    const dist = Utils.distance(playerX, playerY, obsX, obsY);
    const collisionDist = (playerRadius + obsRadius) * 0.7; // actual collision threshold
    const nearMissDist = collisionDist + this.nearMissThreshold;

    if (dist > collisionDist && dist < nearMissDist) {
      return true;
    }
    return false;
  }

  // Check if we entered a new zone
  checkZoneTransition(prevZone, newZone) {
    if (prevZone !== newZone) {
      const zoneNames = {
        'city': '🏙️ Ciudad',
        'sky': '☁️ Cielo',
        'storm': '⛈️ Tormenta',
        'sunset': '🌅 Atardecer',
        'space': '🚀 Espacio'
      };
      this.zoneTransition = {
        name: zoneNames[newZone] || newZone,
        timer: 3
      };
    }
  }

  getWaveInfo() {
    return {
      wave: this.currentWave + 1,
      timeLeft: Math.max(0, this.waveDuration - this.waveTimer),
      isTransition: this.waveTransition,
      isBonus: this.bonusActive,
      bonusTimeLeft: Math.max(0, this.bonusTimer),
      event: this.activeEvent,
      zoneTransition: this.zoneTransition,
      formation: this.activeFormation
    };
  }
}
