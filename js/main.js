// ============================================================
// GlobeGame v2.0 — Main Game Loop & State Machine
// ============================================================

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this._resize();
    window.addEventListener('resize', () => this._resize());

    // State
    this.state = 'MENU';
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('globegame_highscore') || '0');
    this.combo = 0;
    this.comboTimer = 0;
    this.time = 0;
    this.gameTime = 0; // time in current game
    this.coinsThisGame = 0;
    this.prevZone = 'city';

    // Scroll
    this.scrollSpeed = 80;
    this.baseScrollSpeed = 80;

    // Modules
    this.input = new InputManager(this.canvas);
    this.audio = new AudioManager();
    this.particles = new ParticleSystem();
    this.background = new Background(this.canvas.width, this.canvas.height);
    this.player = new Player(this.canvas.width, this.canvas.height);
    this.obstacles = new ObstacleManager(this.canvas.width, this.canvas.height);
    this.powerups = new PowerUpManager(this.canvas.width, this.canvas.height);
    this.ui = new UIManager();
    this.waves = new WaveManager();
    this.bosses = new BossManager(this.screenW, this.screenH);
    this.shop = new ShopManager();
    this.achievements = new AchievementManager();
    this.floatingText = new FloatingText();

    this.lastTime = 0;
    this._setupUI();
    this.ui.showScreen('home');
    this._updateHomeUI();

    requestAnimationFrame((t) => this._loop(t));
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.screenW = window.innerWidth;
    this.screenH = window.innerHeight;

    if (this.background) this.background.resize(this.screenW, this.screenH);
    if (this.player) this.player.resize(this.screenW, this.screenH);
    if (this.obstacles) this.obstacles.resize(this.screenW, this.screenH);
    if (this.powerups) this.powerups.resize(this.screenW, this.screenH);
    if (this.bosses) this.bosses.resize(this.screenW, this.screenH);
  }

  _setupUI() {
    const on = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);

    on('btn-play', () => { this.audio.init(); this.audio.resume(); this.audio.playClick(); this._startGame(); });
    on('btn-shop', () => { this.audio.init(); this.audio.playClick(); this.ui.renderShop(this.shop); this.ui.showScreen('shop'); });
    on('btn-achievements', () => { this.audio.init(); this.audio.playClick(); this.ui.renderAchievements(this.achievements); this.ui.showScreen('achievements'); });
    on('btn-settings', () => { this.audio.init(); this.audio.resume(); this.audio.playClick(); this.ui.showScreen('settings'); });
    on('btn-pause', () => { this.audio.playClick(); this._pauseGame(); });
    on('btn-resume', () => { this.audio.playClick(); this._resumeGame(); });
    on('btn-restart', () => { this.audio.playClick(); this._startGame(); });
    on('btn-menu', () => { this.audio.playClick(); this._goMenu(); });
    on('btn-retry', () => { this.audio.playClick(); this._startGame(); });
    on('btn-go-menu', () => { this.audio.playClick(); this._goMenu(); });
    on('btn-settings-back', () => { this.audio.playClick(); this.ui.showScreen('home'); });
    on('btn-shop-back', () => { this.audio.playClick(); this.ui.showScreen('home'); this._updateHomeUI(); });
    on('btn-achieve-back', () => { this.audio.playClick(); this.ui.showScreen('home'); });

    document.getElementById('music-volume')?.addEventListener('input', (e) => this.audio.setMusicVolume(e.target.value / 100));
    document.getElementById('sfx-volume')?.addEventListener('input', (e) => this.audio.setSfxVolume(e.target.value / 100));
  }

  _updateHomeUI() {
    const el = document.getElementById('home-highscore-value');
    if (el) el.textContent = this.highScore.toLocaleString();
    const coinEl = document.getElementById('home-coins');
    if (coinEl) coinEl.textContent = this.shop.getCoins().toLocaleString();
  }

  _goMenu() {
    this.audio.stopMusic();
    this.state = 'MENU';
    this.ui.showScreen('home');
    this._updateHomeUI();
  }

  _startGame() {
    this.state = 'PLAYING';
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.time = 0;
    this.gameTime = 0;
    this.coinsThisGame = 0;
    this.prevZone = 'city';
    this.scrollSpeed = this.baseScrollSpeed;

    // Apply upgrades
    const stats = this.shop.getPlayerStats();
    this.player.reset(this.screenW, this.screenH);
    this.player.applyUpgrades(stats);
    this.player.setSkin(this.shop.getSkinColors(0));

    this.obstacles.reset();
    this.powerups.reset();
    this.particles.clear();
    this.waves.reset();
    this.bosses.reset();
    this.floatingText.clear();
    this.achievements.startGame();

    this.ui.showScreen('hud');
    this.audio.setZone('city');
    this.audio.startMusic();
  }

  _pauseGame() {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.ui.showScreen('pause');
  }

  _resumeGame() {
    if (this.state !== 'PAUSED') return;
    this.state = 'PLAYING';
    this.ui.showScreen('hud');
    this.lastTime = performance.now();
  }

  _gameOver() {
    if (this.state === 'GAME_OVER') return;
    this.state = 'GAME_OVER';
    this.audio.stopMusic();

    const isNewRecord = this.score > this.highScore;
    if (isNewRecord) {
      this.highScore = Math.floor(this.score);
      localStorage.setItem('globegame_highscore', this.highScore.toString());
    }

    // Add coins earned to shop
    const earned = this.shop.addCoins(this.coinsThisGame);

    setTimeout(() => {
      this.ui.showGameOver(this.score, this.highScore, isNewRecord, earned);
    }, 800);
  }

  // ==== MAIN LOOP ====
  _loop(timestamp) {
    const rawDt = Math.min((timestamp - (this.lastTime || timestamp)) / 1000, 0.1);
    this.lastTime = timestamp;
    this.time += rawDt;

    if (this.state === 'PLAYING') this._update(rawDt);

    this._render();
    this.input.endFrame();
    requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    this.gameTime += dt;

    if (this.input.consumePause()) { this._pauseGame(); return; }

    const altitude = this.player.altitude;
    const zone = this.background.getZone(altitude);
    const speedMult = this._getSpeedMultiplier(altitude);
    this.scrollSpeed = this.baseScrollSpeed * speedMult;

    // Update skin colors (for rainbow)
    this.player.setSkin(this.shop.getSkinColors(this.time));

    // Zone transition detection
    if (zone !== this.prevZone) {
      this.waves.checkZoneTransition(this.prevZone, zone);
      this.audio.setZone(zone);
      this.floatingText.zonePopup(this.waves.zoneTransition?.name || zone);
      this.prevZone = zone;
    }

    // --- Update Player ---
    this.player.update(dt, this.input, speedMult);

    // Fan push
    const fanPush = this.obstacles.getFanPush(this.player.x, this.player.y);
    if (fanPush !== 0) this.player.vx += fanPush;

    // Update blow cooldown display
    const blowPct = this.player.blowCooldown > 0
      ? 1 - this.player.blowCooldown / this.player.blowCooldownMax
      : 1;
    this.input.updateBlowCooldown(blowPct);

    // Blow mechanic
    if (this.input.blowAction && this.player.blowCooldown <= 0) {
      if (this.player.activateBlow(this.particles, this.audio)) {
        const blowArea = this.player.getBlowArea();
        this.obstacles.applyBlow(blowArea);
        this.achievements.trackBlow();

        // Check boss hit
        if (this.bosses.bossActive && this.bosses.checkBlowHit(blowArea)) {
          const defeated = this.bosses.hitBoss(this.particles, this.audio);
          this.floatingText.bossHitPopup(this.bosses.boss.x, this.bosses.boss.y);
          if (defeated) {
            this.score += 500;
            this.floatingText.bossDefeatedPopup(this.bosses.boss.x, this.bosses.boss.y);
            this.audio.playBossDefeat();
            this.achievements.trackBossDefeat(this.bosses.boss.type);
          }
        }
      }
    }

    // --- Waves ---
    const bonusWasActive = this.waves.bonusActive;
    this.waves.update(dt, this.screenW, this.screenH, this.obstacles, this.powerups, altitude);

    // Wave transition events
    if (this.waves.waveTransition && this.waves.transitionTimer >= this.waves.transitionDuration - 0.1) {
      this.floatingText.wavePopup(this.waves.currentWave + 1);
      this.achievements.trackWaveComplete();
    }

    // Bonus round just started
    if (this.waves.bonusActive && !bonusWasActive) {
      this.floatingText.bonusStartPopup();
      this.audio.playBonusStart();
      this.audio.setZone('bonus');
    }
    // Bonus round just ended
    if (!this.waves.bonusActive && bonusWasActive) {
      this.audio.setZone(zone);
    }

    // Formation spawning
    const formationSpawns = this.waves.getNextFormationSpawn(dt);
    if (formationSpawns) {
      formationSpawns.forEach(spawn => {
        this.obstacles._spawnObstacle(altitude, spawn.x, spawn.type);
      });
    }

    // --- Boss ---
    if (!this.bosses.bossActive && this.bosses.shouldSpawnBoss(altitude) && !this.waves.bonusActive) {
      this.bosses.startWarning();
      this.audio.playBossWarning();
    }

    const bossResult = this.bosses.update(dt, this.player.x, this.player.y, this.particles, this.audio);
    if (bossResult === 'defeated') {
      this.coinsThisGame += 50;
    }

    // Boss collisions
    if (this.bosses.bossActive && !this.player.dead) {
      // Boss body collision
      if (this.bosses.checkPlayerCollision(this.player.x, this.player.y, this.player.radius)) {
        const died = this.player.takeDamage(this.particles, this.audio);
        this.achievements.trackDamage();
        if (died) this._gameOver();
      }
      // Projectile collision
      const projHits = this.bosses.checkProjectileCollisions(this.player.x, this.player.y, this.player.radius);
      if (projHits.length > 0 && !this.waves.bonusActive) {
        const died = this.player.takeDamage(this.particles, this.audio);
        this.achievements.trackDamage();
        if (died) this._gameOver();
      }
    }

    // --- Obstacles (skip during bonus & boss) ---
    if (!this.waves.bonusActive && !this.bosses.bossActive) {
      this.obstacles.update(dt, altitude, this.scrollSpeed);
    } else if (this.waves.bonusActive) {
      // Clear obstacles during bonus
      this.obstacles.pool.forEach(obs => this.obstacles.pool.release(obs));
    }

    // --- Power-ups ---
    if (this.waves.bonusActive) {
      // Spawn more coins during bonus
      this.powerups.coinSpawnInterval = 0.3;
    } else {
      this.powerups.coinSpawnInterval = 1.2;
    }
    this.powerups.update(dt, altitude, this.scrollSpeed, this.player);

    // --- Obstacle Collisions ---
    if (!this.player.dead && !this.waves.bonusActive) {
      const hits = this.obstacles.checkCollisions(this.player);
      hits.forEach(obs => {
        if (obs.damage === 0) return;

        // Near-miss check on all obstacles that DIDN'T hit
        this.combo = 0;
        this.comboTimer = 0;
        this.achievements.trackDamage();

        const died = this.player.takeDamage(this.particles, this.audio);
        this.obstacles.pool.release(obs);
        if (died) this._gameOver();
      });

      // Near-miss detection
      this.obstacles.pool.forEach(obs => {
        if (!obs.active || obs.damage === 0) return;
        if (this.waves.checkNearMiss(
          this.player.x, this.player.y, this.player.radius,
          obs.x, obs.y, obs.radius
        )) {
          this.score += 5;
          this.floatingText.nearMissPopup(this.player.x, this.player.y - 30);
          this.audio.playNearMiss();
          this.achievements.trackNearMiss();
          obs._nearMissed = true; // prevent duplicate
        }
      });
    }

    // --- Power-up Collisions ---
    if (!this.player.dead) {
      const collected = this.powerups.checkCollisions(this.player, this.particles, this.audio);
      collected.forEach(pu => {
        if (pu.type === 'coin') {
          this.combo++;
          this.comboTimer = 2.0;
          const bonusMult = this.waves.bonusActive ? 2 : 1;
          const comboBonus = this.combo >= 5 ? Math.floor(this.combo / 5) + 1 : 1;
          const points = 10 * comboBonus * bonusMult;
          this.score += points;
          this.coinsThisGame++;
          this.achievements.trackCoin();
          this.floatingText.scorePopup(pu.x, pu.y, points);

          if (this.combo >= 5 && this.combo % 5 === 0) {
            this.floatingText.comboPopup(this.player.x, this.player.y - 40, this.combo);
          }
          this.achievements.trackCombo(this.combo);
        } else {
          this.score += 50;
          this.floatingText.scorePopup(pu.x, pu.y, 50);

          const names = {
            'shield': '🛡️ ESCUDO', 'star': '⭐ ESTRELLA', 'life': '❤️ VIDA',
            'magnet': '🧲 IMÁN', 'turbo': '💨 TURBO'
          };
          this.floatingText.powerUpPopup(pu.x, pu.y, names[pu.type] || pu.type);
          if (pu.type === 'star') this.achievements.trackStar();
        }
      });
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Score from altitude
    this.score += altitude * 0.001 * dt;

    // Achievements tracking
    this.achievements.trackAltitude(altitude);
    if (!this.player.invulnerable && !this.player.dead) {
      this.achievements.trackNoDamage(dt);
    }

    // Achievement toasts
    const toast = this.achievements.getNextToast();
    if (toast) {
      this.ui.showToast(toast, this.audio);
      // Add reward coins
      this.coinsThisGame += toast.reward;
    }

    // Trail particles
    if (!this.player.dead && Math.random() < 0.3) {
      const trailColor = this.player.turbo ? '255, 200, 50' : '200, 220, 255';
      this.particles.trail(this.player.x + Utils.random(-5, 5), this.player.y + this.player.radius, trailColor);
    }

    // Update systems
    this.particles.update(dt);
    this.floatingText.update(dt);
    this.input.update(dt);
    this.ui.updateToast(dt);

    // HUD
    const waveInfo = this.waves.getWaveInfo();
    this.ui.updateHUD(this.score, this.player.lives, altitude, zone, waveInfo, this.coinsThisGame);

    // Death
    if (this.player.dead && this.player.deathTimer > 2.0 && this.state === 'PLAYING') {
      this._gameOver();
    }
  }

  _getSpeedMultiplier(altitude) {
    if (altitude < 500) return 1.0;
    if (altitude < 1500) return 1.3;
    if (altitude < 3000) return 1.6;
    if (altitude < 5000) return 2.0;
    return 2.5;
  }

  _render() {
    const ctx = this.ctx;
    const w = this.screenW;
    const h = this.screenH;

    ctx.clearRect(0, 0, w, h);

    const shake = Utils.updateShake();
    if (shake.x !== 0 || shake.y !== 0) { ctx.save(); ctx.translate(shake.x, shake.y); }

    // Background
    const altitude = (this.state === 'PLAYING' || this.state === 'PAUSED' || this.state === 'GAME_OVER')
      ? this.player.altitude
      : Math.sin(this.time * 0.1) * 200 + 200;
    this.background.draw(ctx, altitude, this.time);

    // Bonus round golden overlay
    if (this.waves.bonusActive && this.state === 'PLAYING') {
      ctx.fillStyle = `rgba(255, 215, 0, ${0.05 + Math.sin(this.time * 3) * 0.03})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Game objects
    if (this.state === 'PLAYING' || this.state === 'PAUSED' || this.state === 'GAME_OVER') {
      this.powerups.draw(ctx, this.time);
      this.obstacles.draw(ctx, this.time);
      this.bosses.draw(ctx, this.time);
      this.player.draw(ctx, this.time);
      this.particles.draw(ctx);
      this.floatingText.draw(ctx);
    }

    if (shake.x !== 0 || shake.y !== 0) { ctx.restore(); }

    // Turbo speed lines
    if (this.player.turbo && this.state === 'PLAYING') {
      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const x = Utils.random(0, w);
        const y = Utils.random(0, h);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + Utils.random(30, 80));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Touch controls overlay (always on top)
    if (this.state === 'PLAYING') {
      this.input.drawControls(ctx);
    }

    // Toast overlay
    this.ui.drawToast(ctx, w);
  }
}

// Initialize
window.addEventListener('DOMContentLoaded', () => {
  window.game = new Game();
});
