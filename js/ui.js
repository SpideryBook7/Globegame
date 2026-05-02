// ============================================================
// GlobeGame v2.0 — UI Manager (HUD, Menus, Shop, Achievements)
// ============================================================

class UIManager {
  constructor() {
    this.homeScreen = document.getElementById('home-screen');
    this.hudScreen = document.getElementById('hud-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameOverScreen = document.getElementById('gameover-screen');
    this.settingsScreen = document.getElementById('settings-screen');
    this.shopScreen = document.getElementById('shop-screen');
    this.achieveScreen = document.getElementById('achievements-screen');

    this.scoreEl = document.getElementById('hud-score');
    this.livesEl = document.getElementById('hud-lives');
    this.altitudeEl = document.getElementById('hud-altitude');
    this.zoneEl = document.getElementById('hud-zone');
    this.waveEl = document.getElementById('hud-wave');
    this.coinsEl = document.getElementById('hud-coins');

    this.finalScoreEl = document.getElementById('final-score');
    this.highScoreEl = document.getElementById('high-score');
    this.newHighScoreEl = document.getElementById('new-highscore-badge');
    this.goCoinsEl = document.getElementById('go-coins-earned');

    this.currentScreen = 'home';

    // Toast system
    this.toastQueue = [];
    this.activeToast = null;
    this.toastTimer = 0;
  }

  showScreen(name) {
    const screens = [this.homeScreen, this.hudScreen, this.pauseScreen,
      this.gameOverScreen, this.settingsScreen, this.shopScreen, this.achieveScreen];
    const map = {
      'home': this.homeScreen, 'hud': this.hudScreen, 'pause': this.pauseScreen,
      'gameover': this.gameOverScreen, 'settings': this.settingsScreen,
      'shop': this.shopScreen, 'achievements': this.achieveScreen
    };

    screens.forEach(s => {
      if (s) { s.classList.remove('active'); s.classList.add('hidden'); }
    });

    const target = map[name];
    if (target) {
      target.classList.remove('hidden');
      requestAnimationFrame(() => target.classList.add('active'));
    }
    this.currentScreen = name;
  }

  updateHUD(score, lives, altitude, zone, waveInfo, coins) {
    if (this.scoreEl) this.scoreEl.textContent = Math.floor(score).toLocaleString();
    if (this.altitudeEl) this.altitudeEl.textContent = `${Math.floor(altitude)}m`;
    if (this.livesEl) this.livesEl.textContent = '🎈'.repeat(Math.max(0, lives));
    if (this.coinsEl) this.coinsEl.textContent = `🪙 ${coins}`;

    if (this.zoneEl) {
      const zoneNames = {
        'city': '🏙️ Ciudad', 'sky': '☁️ Cielo', 'storm': '⛈️ Tormenta',
        'sunset': '🌅 Atardecer', 'space': '🚀 Espacio'
      };
      this.zoneEl.textContent = zoneNames[zone] || zone;
    }

    if (this.waveEl && waveInfo) {
      if (waveInfo.isBonus) {
        this.waveEl.textContent = `🎁 BONUS ${Math.ceil(waveInfo.bonusTimeLeft)}s`;
        this.waveEl.classList.add('bonus');
      } else {
        this.waveEl.textContent = `Oleada ${waveInfo.wave}`;
        this.waveEl.classList.remove('bonus');
      }
    }
  }

  showGameOver(score, highScore, isNewRecord, coinsEarned) {
    if (this.finalScoreEl) this.finalScoreEl.textContent = Math.floor(score).toLocaleString();
    if (this.highScoreEl) this.highScoreEl.textContent = Math.floor(highScore).toLocaleString();
    if (this.newHighScoreEl) this.newHighScoreEl.classList.toggle('show', isNewRecord);
    if (this.goCoinsEl) this.goCoinsEl.textContent = `🪙 +${coinsEarned}`;
    this.showScreen('gameover');
  }

  // --- Shop UI ---
  renderShop(shop) {
    const skinsGrid = document.getElementById('skins-grid');
    const upgradesGrid = document.getElementById('upgrades-grid');
    const coinsDisplay = document.getElementById('shop-coins');

    if (coinsDisplay) coinsDisplay.textContent = `🪙 ${shop.getCoins()}`;

    if (skinsGrid) {
      skinsGrid.innerHTML = '';
      shop.skins.forEach(skin => {
        const selected = shop.data.selectedSkin === skin.id;
        const el = document.createElement('div');
        el.className = `shop-item ${skin.owned ? 'owned' : ''} ${selected ? 'selected' : ''}`;
        el.innerHTML = `
          <div class="shop-item-preview" style="background: ${skin.colors[0] === 'rainbow' ? 'linear-gradient(135deg, red, orange, yellow, green, blue, purple)' : skin.colors[1]}"></div>
          <div class="shop-item-name">${skin.name}</div>
          <div class="shop-item-desc">${skin.desc}</div>
          ${skin.owned
            ? (selected ? '<div class="shop-item-badge">✓ EN USO</div>' : '<button class="btn-sm btn-select" data-skin="' + skin.id + '">USAR</button>')
            : '<button class="btn-sm btn-buy" data-skin="' + skin.id + '">🪙 ' + skin.price + '</button>'
          }
        `;
        skinsGrid.appendChild(el);
      });

      // Event listeners
      skinsGrid.querySelectorAll('.btn-buy').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.skin;
          if (shop.buySkin(id)) {
            this.renderShop(shop);
          }
        });
      });
      skinsGrid.querySelectorAll('.btn-select').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.skin;
          shop.selectSkin(id);
          this.renderShop(shop);
        });
      });
    }

    if (upgradesGrid) {
      upgradesGrid.innerHTML = '';
      shop.upgrades.forEach(upg => {
        const level = shop.getUpgradeLevel(upg.id);
        const maxed = shop.isUpgradeMaxed(upg.id);
        const cost = shop.getNextUpgradeCost(upg.id);
        const el = document.createElement('div');
        el.className = `shop-item upgrade ${maxed ? 'maxed' : ''}`;
        el.innerHTML = `
          <div class="shop-item-name">${upg.name}</div>
          <div class="shop-item-desc">${upg.desc}</div>
          <div class="upgrade-level">Nivel: ${'★'.repeat(level)}${'☆'.repeat(upg.levels.length - level)}</div>
          ${maxed
            ? '<div class="shop-item-badge">MÁXIMO</div>'
            : '<button class="btn-sm btn-upgrade" data-upgrade="' + upg.id + '">🪙 ' + cost + '</button>'
          }
        `;
        upgradesGrid.appendChild(el);
      });

      upgradesGrid.querySelectorAll('.btn-upgrade').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.upgrade;
          if (shop.buyUpgrade(id)) {
            this.renderShop(shop);
          }
        });
      });
    }
  }

  // --- Achievements UI ---
  renderAchievements(achievements) {
    const grid = document.getElementById('achievements-grid');
    const progress = document.getElementById('achievements-progress');

    if (progress) {
      const p = achievements.getProgress();
      progress.textContent = `${p.unlocked}/${p.total} (${p.pct}%)`;
    }

    if (grid) {
      grid.innerHTML = '';
      achievements.achievements.forEach(a => {
        const unlocked = achievements.isUnlocked(a.id);
        const el = document.createElement('div');
        el.className = `achievement-item ${unlocked ? 'unlocked' : 'locked'}`;
        el.innerHTML = `
          <span class="achievement-icon">${unlocked ? a.icon : '🔒'}</span>
          <div class="achievement-info">
            <div class="achievement-name">${unlocked ? a.name : '???'}</div>
            <div class="achievement-desc">${a.desc}</div>
          </div>
          <div class="achievement-reward">${unlocked ? '✓' : `🪙 ${a.reward}`}</div>
        `;
        grid.appendChild(el);
      });
    }
  }

  // --- Toast System ---
  showToast(toast, audio) {
    this.activeToast = toast;
    this.toastTimer = toast.timer || 4;
    if (audio) audio.playAchievement();
  }

  updateToast(dt) {
    if (this.activeToast) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.activeToast = null;
      }
    }
  }

  drawToast(ctx, w) {
    if (!this.activeToast) return;
    const t = this.activeToast;
    const toastW = Math.min(300, w - 40);
    const toastH = 60;
    const x = (w - toastW) / 2;

    // Animate in/out
    let yOffset;
    const life = t.timer - this.toastTimer;
    const remaining = this.toastTimer;
    if (life < 0.3) {
      yOffset = Utils.lerp(-toastH - 10, 15, Utils.easeOutBack(life / 0.3));
    } else if (remaining < 0.3) {
      yOffset = Utils.lerp(15, -toastH - 10, 1 - remaining / 0.3);
    } else {
      yOffset = 15;
    }

    ctx.save();
    ctx.globalAlpha = Math.min(1, this.toastTimer * 3);

    // Background
    ctx.fillStyle = 'rgba(20, 10, 40, 0.9)';
    Utils.roundRect(ctx, x, yOffset, toastW, toastH, 14);
    ctx.fill();

    // Gold border
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Icon
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'white';
    ctx.fillText(t.icon, x + 14, yOffset + toastH / 2);

    // Text
    ctx.font = 'bold 13px Fredoka, sans-serif';
    ctx.fillStyle = '#FFD700';
    ctx.fillText(t.name, x + 48, yOffset + 20);

    ctx.font = '11px Fredoka, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(t.desc, x + 48, yOffset + 38);

    // Reward
    ctx.textAlign = 'right';
    ctx.font = 'bold 12px Fredoka, sans-serif';
    ctx.fillStyle = '#FFD700';
    ctx.fillText(`+${t.reward}🪙`, x + toastW - 12, yOffset + toastH / 2);

    ctx.restore();
  }
}
