// ============================================================
// GlobeGame v3.0 — Stats Tracker
// ============================================================

class StatsTracker {
  constructor() {
    this.globalData = this._loadGlobal();
    this.session = this._resetSession();
  }

  _loadGlobal() {
    try {
      const raw = localStorage.getItem('globegame_stats');
      return raw ? JSON.parse(raw) : this._defaultGlobal();
    } catch { return this._defaultGlobal(); }
  }

  _defaultGlobal() {
    return {
      totalGames: 0,
      totalDistance: 0,
      totalCoins: 0,
      totalTime: 0,
      totalNearMisses: 0,
      totalBossKills: 0,
      totalWaves: 0,
      bestScore: 0,
      bestAltitude: 0,
      bestCombo: 0,
      bestWaves: 0,
      longestSurvival: 0,
    };
  }

  _saveGlobal() {
    localStorage.setItem('globegame_stats', JSON.stringify(this.globalData));
  }

  _resetSession() {
    return {
      score: 0,
      maxAltitude: 0,
      coinsCollected: 0,
      wavesCompleted: 0,
      maxCombo: 0,
      nearMisses: 0,
      bossesDefeated: 0,
      survivalTime: 0,
      powerupsCollected: 0,
      damagesTaken: 0,
      blowsUsed: 0,
      wavesNoDamage: 0,
      _currentWaveNoDamage: true,
    };
  }

  startSession() {
    this.session = this._resetSession();
  }

  // --- Session Tracking ---
  trackScore(score)       { this.session.score = Math.max(this.session.score, score); }
  trackAltitude(alt)      { this.session.maxAltitude = Math.max(this.session.maxAltitude, alt); }
  trackCoin()             { this.session.coinsCollected++; }
  trackCombo(combo)       { this.session.maxCombo = Math.max(this.session.maxCombo, combo); }
  trackNearMiss()         { this.session.nearMisses++; }
  trackBossDefeat()       { this.session.bossesDefeated++; }
  trackTime(dt)           { this.session.survivalTime += dt; }
  trackPowerup()          { this.session.powerupsCollected++; }
  trackBlow()             { this.session.blowsUsed++; }

  trackDamage() {
    this.session.damagesTaken++;
    this.session._currentWaveNoDamage = false;
  }

  trackWaveComplete() {
    this.session.wavesCompleted++;
    if (this.session._currentWaveNoDamage) {
      this.session.wavesNoDamage++;
    }
    this.session._currentWaveNoDamage = true;
  }

  // End session and merge into global
  endSession() {
    const s = this.session;
    const g = this.globalData;

    g.totalGames++;
    g.totalDistance += s.maxAltitude;
    g.totalCoins += s.coinsCollected;
    g.totalTime += s.survivalTime;
    g.totalNearMisses += s.nearMisses;
    g.totalBossKills += s.bossesDefeated;
    g.totalWaves += s.wavesCompleted;
    g.bestScore = Math.max(g.bestScore, s.score);
    g.bestAltitude = Math.max(g.bestAltitude, s.maxAltitude);
    g.bestCombo = Math.max(g.bestCombo, s.maxCombo);
    g.bestWaves = Math.max(g.bestWaves, s.wavesCompleted);
    g.longestSurvival = Math.max(g.longestSurvival, s.survivalTime);

    this._saveGlobal();
    return { ...s };
  }

  getSessionStats() { return { ...this.session }; }
  getGlobalStats()  { return { ...this.globalData }; }

  formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}
