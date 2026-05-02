// ============================================================
// GlobeGame v3.0 — XP / Leveling System + Unlockable Abilities
// ============================================================

class LevelingSystem {
  constructor() {
    this.data = this._loadData();

    // 40 level titles
    this.titles = [
      'Novato', 'Aprendiz', 'Explorador', 'Viajero', 'Navegante',
      'Aventurero', 'Piloto', 'Acróbata', 'Volador', 'Aeronauta',
      'Estratega', 'Veterano', 'Experto', 'Maestro', 'Campeón',
      'Héroe', 'Guardián', 'Conquistador', 'Titán', 'Semi-Dios',
      'Inmortal', 'Cósmico', 'Celestial', 'Divino', 'Legendario',
      'Mítico', 'Supremo', 'Omnipotente', 'Trascendental', 'Eterno',
      'Infinito', 'Dimensional', 'Cuántico', 'Primordial', 'Absoluto',
      'Estelar', 'Galáctico', 'Universal', 'Multiversal', 'EL GLOBO'
    ];

    // Abilities unlocked at specific levels
    this.abilities = [
      { level: 2,  id: 'double_coin',    name: '💰 Doble Moneda',     desc: '+10% monedas por partida', passive: true },
      { level: 3,  id: 'wide_blow',      name: '🌬️ Soplo Ancho',      desc: 'Área de soplo +25%', passive: true },
      { level: 5,  id: 'slow_on_hit',    name: '⏳ Cámara Lenta',     desc: 'Ralentiza 1.5s al recibir daño', passive: true },
      { level: 7,  id: 'wall_bounce',    name: '🏀 Rebote',           desc: 'Rebota en los bordes sin perder velocidad', passive: true },
      { level: 10, id: 'passive_magnet',  name: '🧲 Atracción',       desc: 'Atrae monedas cercanas pasivamente', passive: true },
      { level: 12, id: 'score_mult',     name: '✨ Multiplicador',     desc: 'x1.2 puntuación base', passive: true },
      { level: 15, id: 'turbo_start',    name: '🚀 Turbo Inicio',     desc: '3s de turbo al empezar', passive: true },
      { level: 18, id: 'boss_radar',     name: '📡 Radar de Jefes',    desc: 'Warning 2s antes de que aparezca el jefe', passive: true },
      { level: 20, id: 'combo_keeper',   name: '🔥 Combo Extendido',   desc: 'Combo se mantiene 1.5s más', passive: true },
      { level: 25, id: 'shield_regen',   name: '🛡️ Escudo Regenerativo', desc: 'Regenera escudo cada 90s', passive: true },
      { level: 30, id: 'time_warp',      name: '⏱️ Distorsión Temporal', desc: 'Activa slow-mo 3s (1 uso/partida)', active: true },
      { level: 35, id: 'double_life',    name: '❤️‍🔥 Vida Doble',       desc: '50% prob. de +1 vida extra al recoger ❤️', passive: true },
      { level: 40, id: 'legend_mode',    name: '👑 Modo Leyenda',      desc: 'Globo dorado permanente + x1.5 score', passive: true },
    ];
  }

  _loadData() {
    try {
      const raw = localStorage.getItem('globegame_leveling');
      return raw ? JSON.parse(raw) : this._defaultData();
    } catch { return this._defaultData(); }
  }

  _defaultData() {
    return {
      level: 1,
      xp: 0,
      totalXp: 0,
    };
  }

  _save() {
    localStorage.setItem('globegame_leveling', JSON.stringify(this.data));
  }

  // XP needed for a specific level
  xpForLevel(level) {
    return Math.floor(100 * Math.pow(level, 1.4));
  }

  getLevel() { return this.data.level; }
  getXp() { return this.data.xp; }

  getXpToNext() {
    return this.xpForLevel(this.data.level);
  }

  getXpProgress() {
    const needed = this.getXpToNext();
    return needed > 0 ? Math.min(this.data.xp / needed, 1) : 1;
  }

  getTitle() {
    const idx = Math.min(this.data.level - 1, this.titles.length - 1);
    return this.titles[idx];
  }

  // Add XP and check for level up, returns { leveled, newLevel, newTitle, abilities }
  addXp(amount) {
    this.data.xp += amount;
    this.data.totalXp += amount;
    const result = { leveled: false, newLevel: 0, newTitle: '', newAbilities: [] };

    // Check for level up (can level up multiple times)
    while (this.data.xp >= this.getXpToNext() && this.data.level < 40) {
      this.data.xp -= this.getXpToNext();
      this.data.level++;
      result.leveled = true;
      result.newLevel = this.data.level;
      result.newTitle = this.getTitle();

      // Check for new ability
      const ability = this.abilities.find(a => a.level === this.data.level);
      if (ability) result.newAbilities.push(ability);
    }

    // Cap at max level
    if (this.data.level >= 40) {
      this.data.level = 40;
    }

    this._save();
    return result;
  }

  // Calculate XP earned from a game session
  calculateGameXp(stats) {
    let xp = 0;
    xp += Math.floor(stats.score * 0.02);        // 2% of score
    xp += stats.coinsCollected * 2;               // 2 XP per coin
    xp += stats.wavesCompleted * 15;              // 15 XP per wave
    xp += stats.bossesDefeated * 50;              // 50 XP per boss
    xp += stats.nearMisses * 3;                   // 3 XP per near miss
    xp += Math.floor(stats.maxCombo * 1.5);       // 1.5 XP per combo point
    xp += Math.floor(stats.survivalTime * 0.5);   // 0.5 XP per second
    return Math.max(1, Math.floor(xp));
  }

  // Check if an ability is unlocked
  hasAbility(abilityId) {
    const ability = this.abilities.find(a => a.id === abilityId);
    return ability ? this.data.level >= ability.level : false;
  }

  // Get all unlocked abilities
  getUnlockedAbilities() {
    return this.abilities.filter(a => this.data.level >= a.level);
  }

  // Get next ability to unlock
  getNextAbility() {
    return this.abilities.find(a => this.data.level < a.level) || null;
  }

  // Get ability modifiers for gameplay
  getModifiers() {
    return {
      coinMultiplier: this.hasAbility('double_coin') ? 1.1 : 1,
      blowRadiusMult: this.hasAbility('wide_blow') ? 1.25 : 1,
      slowOnHit: this.hasAbility('slow_on_hit'),
      wallBounce: this.hasAbility('wall_bounce'),
      passiveMagnet: this.hasAbility('passive_magnet') ? 60 : 0,
      scoreMultiplier: this.hasAbility('score_mult') ? 1.2 : 1,
      turboStart: this.hasAbility('turbo_start'),
      bossRadarExtra: this.hasAbility('boss_radar') ? 2 : 0,
      comboKeeperExtra: this.hasAbility('combo_keeper') ? 1.5 : 0,
      shieldRegen: this.hasAbility('shield_regen'),
      timeWarpAvailable: this.hasAbility('time_warp'),
      doubleLifeChance: this.hasAbility('double_life') ? 0.5 : 0,
      legendMode: this.hasAbility('legend_mode'),
    };
  }
}
