// ============================================================
// GlobeGame v2.0 — Achievement System
// ============================================================

class AchievementManager {
  constructor() {
    this.data = this._loadData();

    this.achievements = [
      { id: 'first_flight', name: 'Primer Vuelo', desc: 'Juega por primera vez', reward: 50, icon: '🎈' },
      { id: 'reach_500', name: 'Club 500m', desc: 'Alcanza 500m de altitud', reward: 100, icon: '☁️' },
      { id: 'reach_1500', name: 'Cielo Abierto', desc: 'Alcanza 1500m', reward: 150, icon: '🌤️' },
      { id: 'reach_3000', name: 'Cazatormentas', desc: 'Alcanza 3000m', reward: 200, icon: '⛈️' },
      { id: 'reach_5000', name: 'Astronauta', desc: 'Alcanza el espacio (5000m)', reward: 500, icon: '🚀' },
      { id: 'reach_10000', name: 'Leyenda', desc: 'Alcanza 10000m', reward: 1000, icon: '👑' },
      { id: 'survive_60', name: 'Superviviente', desc: 'Sobrevive 60s sin recibir daño', reward: 200, icon: '🛡️' },
      { id: 'combo_10', name: 'Combo Maestro', desc: 'Logra un combo x10', reward: 100, icon: '🔥' },
      { id: 'combo_25', name: 'Rey del Combo', desc: 'Logra un combo x25', reward: 250, icon: '💎' },
      { id: 'blow_50', name: 'Sopla-Todo', desc: 'Usa soplar 50 veces en total', reward: 100, icon: '💨' },
      { id: 'coins_500', name: 'Coleccionista', desc: 'Recoge 500 monedas en total', reward: 200, icon: '🪙' },
      { id: 'coins_2000', name: 'Millonario', desc: 'Recoge 2000 monedas en total', reward: 500, icon: '💰' },
      { id: 'stars_10', name: 'Cazaestrella', desc: 'Recoge 10 estrellas en total', reward: 150, icon: '⭐' },
      { id: 'no_damage_wave', name: 'Sin Rasguños', desc: 'Completa una oleada sin daño', reward: 100, icon: '✨' },
      { id: 'boss_defeat', name: 'Matajefes', desc: 'Derrota tu primer jefe', reward: 200, icon: '👹' },
      { id: 'boss_3', name: 'Cazador de Jefes', desc: 'Derrota 3 jefes distintos', reward: 300, icon: '🏆' },
      { id: 'near_miss_10', name: 'Esquivador', desc: '10 near-miss en una partida', reward: 100, icon: '😎' },
      { id: 'buy_skin', name: 'Fashionista', desc: 'Compra tu primer skin', reward: 50, icon: '🎨' },
      { id: 'all_skins', name: 'Guardarropa Completo', desc: 'Obtén todas las skins', reward: 1000, icon: '🌈' },
      { id: 'play_10', name: 'Adicto', desc: 'Juega 10 partidas', reward: 100, icon: '🎮' },
    ];

    // Per-game session tracking
    this.session = this._resetSession();

    // Toast queue
    this.pendingToasts = [];
  }

  _loadData() {
    try {
      const raw = localStorage.getItem('globegame_achievements');
      return raw ? JSON.parse(raw) : this._defaultData();
    } catch {
      return this._defaultData();
    }
  }

  _defaultData() {
    return {
      unlocked: [],
      stats: {
        totalBlows: 0,
        totalCoins: 0,
        totalStars: 0,
        totalGames: 0,
        bossesDefeated: [],
      }
    };
  }

  _save() {
    localStorage.setItem('globegame_achievements', JSON.stringify(this.data));
  }

  _resetSession() {
    return {
      noDamageTime: 0,
      maxCombo: 0,
      nearMisses: 0,
      wavesNoDamage: true,
      coinsThisGame: 0,
      starsThisGame: 0,
      blowsThisGame: 0,
      maxAltitude: 0,
    };
  }

  startGame() {
    this.session = this._resetSession();
    this.data.stats.totalGames++;
    this._save();
    this._check('first_flight');
    this._check('play_10');
  }

  // --- Tracking Methods ---

  trackAltitude(altitude) {
    this.session.maxAltitude = Math.max(this.session.maxAltitude, altitude);
    if (altitude >= 500) this._check('reach_500');
    if (altitude >= 1500) this._check('reach_1500');
    if (altitude >= 3000) this._check('reach_3000');
    if (altitude >= 5000) this._check('reach_5000');
    if (altitude >= 10000) this._check('reach_10000');
  }

  trackNoDamage(dt) {
    this.session.noDamageTime += dt;
    if (this.session.noDamageTime >= 60) this._check('survive_60');
  }

  trackDamage() {
    this.session.noDamageTime = 0;
    this.session.wavesNoDamage = false;
  }

  trackCombo(combo) {
    this.session.maxCombo = Math.max(this.session.maxCombo, combo);
    if (combo >= 10) this._check('combo_10');
    if (combo >= 25) this._check('combo_25');
  }

  trackBlow() {
    this.session.blowsThisGame++;
    this.data.stats.totalBlows++;
    if (this.data.stats.totalBlows >= 50) this._check('blow_50');
    this._save();
  }

  trackCoin() {
    this.session.coinsThisGame++;
    this.data.stats.totalCoins++;
    if (this.data.stats.totalCoins >= 500) this._check('coins_500');
    if (this.data.stats.totalCoins >= 2000) this._check('coins_2000');
    this._save();
  }

  trackStar() {
    this.session.starsThisGame++;
    this.data.stats.totalStars++;
    if (this.data.stats.totalStars >= 10) this._check('stars_10');
    this._save();
  }

  trackNearMiss() {
    this.session.nearMisses++;
    if (this.session.nearMisses >= 10) this._check('near_miss_10');
  }

  trackWaveComplete() {
    if (this.session.wavesNoDamage) this._check('no_damage_wave');
    this.session.wavesNoDamage = true; // reset for next wave
  }

  trackBossDefeat(bossType) {
    if (!this.data.stats.bossesDefeated.includes(bossType)) {
      this.data.stats.bossesDefeated.push(bossType);
    }
    this._check('boss_defeat');
    if (this.data.stats.bossesDefeated.length >= 3) this._check('boss_3');
    this._save();
  }

  trackSkinBuy() {
    this._check('buy_skin');
  }

  trackAllSkins(ownedCount, totalCount) {
    if (ownedCount >= totalCount) this._check('all_skins');
  }

  // --- Internal ---

  _check(achievementId) {
    if (this.data.unlocked.includes(achievementId)) return;
    const achievement = this.achievements.find(a => a.id === achievementId);
    if (!achievement) return;

    // Unlock!
    this.data.unlocked.push(achievementId);
    this._save();

    // Queue toast notification
    this.pendingToasts.push({
      icon: achievement.icon,
      name: achievement.name,
      desc: achievement.desc,
      reward: achievement.reward,
      timer: 4, // display seconds
    });
  }

  // Get pending toast (consumed by UI)
  getNextToast() {
    return this.pendingToasts.length > 0 ? this.pendingToasts.shift() : null;
  }

  isUnlocked(id) {
    return this.data.unlocked.includes(id);
  }

  getProgress() {
    return {
      unlocked: this.data.unlocked.length,
      total: this.achievements.length,
      pct: Math.floor((this.data.unlocked.length / this.achievements.length) * 100)
    };
  }

  getTotalRewards() {
    return this.achievements
      .filter(a => this.data.unlocked.includes(a.id))
      .reduce((sum, a) => sum + a.reward, 0);
  }
}
