// ============================================================
// GlobeGame v3.0 — Daily Challenges + Login Streak
// ============================================================

class DailySystem {
  constructor() {
    this.data = this._loadData();
    this._checkNewDay();

    // Challenge pool (type, desc, condition, reward)
    this.challengePool = [
      { id: 'reach_alt', desc: 'Alcanza {val}m de altitud', genVal: () => [500, 800, 1000, 1500][Math.floor(this._dayHash() % 4)], check: (s, v) => s.maxAltitude >= v, reward: 150, xp: 30 },
      { id: 'collect_coins', desc: 'Recoge {val} monedas en una partida', genVal: () => [20, 30, 40, 50][Math.floor(this._dayHash() * 3 % 4)], check: (s, v) => s.coinsCollected >= v, reward: 120, xp: 25 },
      { id: 'combo_reach', desc: 'Logra un combo x{val}', genVal: () => [8, 10, 12, 15][Math.floor(this._dayHash() * 7 % 4)], check: (s, v) => s.maxCombo >= v, reward: 180, xp: 35 },
      { id: 'survive_time', desc: 'Sobrevive {val} segundos', genVal: () => [30, 45, 60, 90][Math.floor(this._dayHash() * 11 % 4)], check: (s, v) => s.survivalTime >= v, reward: 200, xp: 40 },
      { id: 'near_miss', desc: 'Logra {val} near-miss en una partida', genVal: () => [3, 5, 7, 10][Math.floor(this._dayHash() * 13 % 4)], check: (s, v) => s.nearMisses >= v, reward: 150, xp: 30 },
      { id: 'waves_complete', desc: 'Completa {val} oleadas', genVal: () => [3, 4, 5, 7][Math.floor(this._dayHash() * 17 % 4)], check: (s, v) => s.wavesCompleted >= v, reward: 160, xp: 35 },
      { id: 'no_blow', desc: 'Alcanza 500m sin usar soplar', genVal: () => 500, check: (s, v) => s.maxAltitude >= v && s.blowsUsed === 0, reward: 250, xp: 50 },
      { id: 'boss_kill', desc: 'Derrota un jefe', genVal: () => 1, check: (s, v) => s.bossesDefeated >= v, reward: 200, xp: 45 },
      { id: 'no_damage_waves', desc: 'Completa {val} oleadas sin recibir daño', genVal: () => [1, 2, 3][Math.floor(this._dayHash() * 19 % 3)], check: (s, v) => s.wavesNoDamage >= v, reward: 220, xp: 45 },
      { id: 'powerups', desc: 'Recoge {val} power-ups en una partida', genVal: () => [3, 4, 5, 6][Math.floor(this._dayHash() * 23 % 4)], check: (s, v) => s.powerupsCollected >= v, reward: 140, xp: 28 },
    ];

    // Streak rewards
    this.streakRewards = [
      { day: 1, coins: 50, desc: '50 monedas' },
      { day: 2, coins: 75, desc: '75 monedas' },
      { day: 3, coins: 100, desc: '100 monedas + sorpresa' },
      { day: 4, coins: 125, desc: '125 monedas' },
      { day: 5, coins: 175, desc: '175 monedas' },
      { day: 6, coins: 225, desc: '225 monedas' },
      { day: 7, coins: 500, desc: '¡500 monedas!' },
    ];
  }

  _loadData() {
    try {
      const raw = localStorage.getItem('globegame_dailies');
      return raw ? JSON.parse(raw) : this._defaultData();
    } catch { return this._defaultData(); }
  }

  _defaultData() {
    return {
      lastLoginDate: null,
      streak: 0,
      streakRewardClaimed: false,
      todayChallenge: null,
      challengeCompleted: false,
      challengeRewardClaimed: false,
    };
  }

  _save() {
    localStorage.setItem('globegame_dailies', JSON.stringify(this.data));
  }

  _getTodayStr() {
    return new Date().toISOString().slice(0, 10); // "2026-04-17"
  }

  _dayHash() {
    const d = this._getTodayStr();
    let hash = 0;
    for (let i = 0; i < d.length; i++) { hash = ((hash << 5) - hash) + d.charCodeAt(i); hash |= 0; }
    return Math.abs(hash) / 2147483647;
  }

  _checkNewDay() {
    const today = this._getTodayStr();
    if (this.data.lastLoginDate === today) return; // same day

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    // Streak logic
    if (this.data.lastLoginDate === yesterdayStr) {
      this.data.streak++;
    } else if (this.data.lastLoginDate !== today) {
      this.data.streak = 1; // reset
    }

    // Generate today's challenge
    const idx = Math.floor(this._dayHash() * this.challengePool.length);
    const template = this.challengePool[idx];
    const val = typeof template.genVal === 'function' ? template.genVal() : template.genVal;
    this.data.todayChallenge = {
      id: template.id,
      desc: template.desc.replace('{val}', val),
      targetValue: val,
      reward: template.reward,
      xp: template.xp,
    };
    this.data.challengeCompleted = false;
    this.data.challengeRewardClaimed = false;
    this.data.streakRewardClaimed = false;
    this.data.lastLoginDate = today;
    this._save();
  }

  // Get current streak info
  getStreakInfo() {
    const streakDay = ((this.data.streak - 1) % 7) + 1;
    const reward = this.streakRewards[streakDay - 1] || this.streakRewards[0];
    return {
      streak: this.data.streak,
      day: streakDay,
      reward: reward,
      claimed: this.data.streakRewardClaimed,
    };
  }

  claimStreakReward() {
    if (this.data.streakRewardClaimed) return null;
    const info = this.getStreakInfo();
    this.data.streakRewardClaimed = true;
    this._save();
    return info.reward;
  }

  // Get today's challenge
  getChallenge() {
    return {
      ...this.data.todayChallenge,
      completed: this.data.challengeCompleted,
      rewardClaimed: this.data.challengeRewardClaimed,
    };
  }

  // Check if challenge is completed based on game session stats
  checkChallenge(sessionStats) {
    if (this.data.challengeCompleted) return false;
    const challenge = this.data.todayChallenge;
    if (!challenge) return false;

    const template = this.challengePool.find(c => c.id === challenge.id);
    if (!template) return false;

    if (template.check(sessionStats, challenge.targetValue)) {
      this.data.challengeCompleted = true;
      this._save();
      return true;
    }
    return false;
  }

  claimChallengeReward() {
    if (!this.data.challengeCompleted || this.data.challengeRewardClaimed) return null;
    this.data.challengeRewardClaimed = true;
    this._save();
    return {
      coins: this.data.todayChallenge.reward,
      xp: this.data.todayChallenge.xp,
    };
  }

  hasUnclaimedRewards() {
    return (
      (!this.data.streakRewardClaimed) ||
      (this.data.challengeCompleted && !this.data.challengeRewardClaimed)
    );
  }
}
