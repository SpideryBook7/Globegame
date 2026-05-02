// ============================================================
// GlobeGame v2.0 — Shop System (Skins + Permanent Upgrades)
// ============================================================

class ShopManager {
  constructor() {
    // Load saved data
    this.data = this._loadData();

    // Skin definitions
    this.skins = [
      { id: 'default', name: 'Globo Clásico', price: 0, owned: true,
        colors: ['hsl(350,95%,72%)', 'hsl(355,90%,58%)', 'hsl(0,85%,42%)'],
        desc: 'El globo rojo original' },
      { id: 'blue', name: 'Globo Azul', price: 200, owned: false,
        colors: ['hsl(210,90%,72%)', 'hsl(215,85%,58%)', 'hsl(220,80%,42%)'],
        desc: 'Fresco y tranquilo' },
      { id: 'green', name: 'Globo Verde', price: 200, owned: false,
        colors: ['hsl(140,85%,65%)', 'hsl(145,80%,50%)', 'hsl(150,75%,38%)'],
        desc: 'Color de la suerte' },
      { id: 'gold', name: 'Globo Dorado', price: 500, owned: false,
        colors: ['hsl(45,100%,75%)', 'hsl(40,95%,58%)', 'hsl(35,90%,42%)'],
        desc: '¡Brilla como el oro!' },
      { id: 'purple', name: 'Globo Galáctico', price: 400, owned: false,
        colors: ['hsl(280,85%,70%)', 'hsl(270,80%,55%)', 'hsl(260,75%,40%)'],
        desc: 'Del espacio exterior' },
      { id: 'pink', name: 'Globo Rosado', price: 300, owned: false,
        colors: ['hsl(330,90%,78%)', 'hsl(335,85%,62%)', 'hsl(340,80%,48%)'],
        desc: 'Dulce y adorable' },
      { id: 'rainbow', name: 'Globo Arcoíris', price: 1000, owned: false,
        colors: ['rainbow'], // special handling
        desc: '¡Todos los colores!' },
      { id: 'ghost', name: 'Globo Fantasma', price: 800, owned: false,
        colors: ['hsla(200,20%,90%,0.7)', 'hsla(210,15%,80%,0.6)', 'hsla(220,10%,70%,0.5)'],
        desc: 'Misterioso y etéreo' },
    ];

    // Upgrade definitions
    this.upgrades = [
      { id: 'extra_life', name: '❤️ Vida Extra', desc: '+1 vida inicial',
        levels: [
          { price: 500, value: 4 },
          { price: 1200, value: 5 },
        ]},
      { id: 'blow_cd', name: '💨 Soplo Rápido', desc: '-0.5s cooldown soplar',
        levels: [
          { price: 300, value: 2.5 },
          { price: 700, value: 2.0 },
          { price: 1500, value: 1.5 },
        ]},
      { id: 'magnet', name: '🧲 Magnetismo', desc: 'Atrae monedas cercanas',
        levels: [
          { price: 400, value: 80 },  // range in pixels
          { price: 900, value: 140 },
        ]},
      { id: 'shield_start', name: '🛡️ Escudo Inicial', desc: 'Empieza con escudo',
        levels: [
          { price: 800, value: true },
        ]},
      { id: 'coin_bonus', name: '⭐ Más Monedas', desc: '+10% monedas',
        levels: [
          { price: 200, value: 1.1 },
          { price: 500, value: 1.2 },
          { price: 1000, value: 1.35 },
        ]},
    ];

    // Apply saved ownership
    this._applySavedData();
  }

  _loadData() {
    try {
      const raw = localStorage.getItem('globegame_shop');
      return raw ? JSON.parse(raw) : this._defaultData();
    } catch {
      return this._defaultData();
    }
  }

  _defaultData() {
    return {
      coins: 0,
      totalCoins: 0,
      selectedSkin: 'default',
      ownedSkins: ['default'],
      upgradesLevel: {}, // { upgrade_id: level_index }
    };
  }

  _save() {
    localStorage.setItem('globegame_shop', JSON.stringify(this.data));
  }

  _applySavedData() {
    this.skins.forEach(skin => {
      skin.owned = this.data.ownedSkins.includes(skin.id);
    });
  }

  // --- Public API ---

  getCoins() {
    return this.data.coins;
  }

  addCoins(amount) {
    const bonus = this.getUpgradeValue('coin_bonus', 1);
    const total = Math.floor(amount * bonus);
    this.data.coins += total;
    this.data.totalCoins += total;
    this._save();
    return total;
  }

  getSelectedSkin() {
    return this.skins.find(s => s.id === this.data.selectedSkin) || this.skins[0];
  }

  selectSkin(skinId) {
    const skin = this.skins.find(s => s.id === skinId);
    if (skin && skin.owned) {
      this.data.selectedSkin = skinId;
      this._save();
      return true;
    }
    return false;
  }

  buySkin(skinId) {
    const skin = this.skins.find(s => s.id === skinId);
    if (!skin || skin.owned) return false;
    if (this.data.coins < skin.price) return false;

    this.data.coins -= skin.price;
    skin.owned = true;
    this.data.ownedSkins.push(skinId);
    this.data.selectedSkin = skinId;
    this._save();
    return true;
  }

  getUpgradeLevel(upgradeId) {
    return this.data.upgradesLevel[upgradeId] || 0;
  }

  getUpgradeValue(upgradeId, defaultValue) {
    const upgrade = this.upgrades.find(u => u.id === upgradeId);
    if (!upgrade) return defaultValue;
    const level = this.getUpgradeLevel(upgradeId);
    if (level === 0) return defaultValue;
    return upgrade.levels[level - 1].value;
  }

  getNextUpgradeCost(upgradeId) {
    const upgrade = this.upgrades.find(u => u.id === upgradeId);
    if (!upgrade) return null;
    const level = this.getUpgradeLevel(upgradeId);
    if (level >= upgrade.levels.length) return null; // maxed
    return upgrade.levels[level].price;
  }

  isUpgradeMaxed(upgradeId) {
    const upgrade = this.upgrades.find(u => u.id === upgradeId);
    if (!upgrade) return true;
    return this.getUpgradeLevel(upgradeId) >= upgrade.levels.length;
  }

  buyUpgrade(upgradeId) {
    const cost = this.getNextUpgradeCost(upgradeId);
    if (cost === null) return false;
    if (this.data.coins < cost) return false;

    this.data.coins -= cost;
    this.data.upgradesLevel[upgradeId] = (this.data.upgradesLevel[upgradeId] || 0) + 1;
    this._save();
    return true;
  }

  // Get player stats with upgrades applied
  getPlayerStats() {
    return {
      startLives: this.getUpgradeValue('extra_life', 3),
      blowCooldown: this.getUpgradeValue('blow_cd', 3.0),
      passiveMagnetRange: this.getUpgradeValue('magnet', 0),
      startShield: this.getUpgradeValue('shield_start', false),
      coinMultiplier: this.getUpgradeValue('coin_bonus', 1),
    };
  }

  // Get skin colors for rendering (used by player.js)
  getSkinColors(time) {
    const skin = this.getSelectedSkin();
    if (skin.colors[0] === 'rainbow') {
      const h = (time * 80) % 360;
      return [
        `hsl(${h}, 100%, 75%)`,
        `hsl(${h + 30}, 90%, 55%)`,
        `hsl(${h + 60}, 85%, 40%)`
      ];
    }
    return skin.colors;
  }
}
