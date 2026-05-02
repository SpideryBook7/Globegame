// ============================================================
// GlobeGame v2.0 — Virtual Joystick + Touch Controls for Android
// ============================================================

class InputManager {
  constructor(canvas) {
    this.canvas = canvas;

    // --- Virtual Joystick State ---
    this.joystick = {
      active: false,
      baseX: 0,
      baseY: 0,
      knobX: 0,
      knobY: 0,
      dx: 0, // -1 to 1
      dy: 0, // -1 to 1
      radius: 50, // base radius
      knobRadius: 22,
      touchId: null,
      opacity: 0,
      targetOpacity: 0,
    };

    // --- Blow Button State ---
    this.blowBtn = {
      x: 0,
      y: 0,
      radius: 32,
      pressed: false,
      touchId: null,
      opacity: 0.5,
      pulseTime: 0,
      cooldownPct: 1, // 0 to 1
    };

    // --- Game Actions ---
    this.moveX = 0;
    this.moveY = 0;
    this.blowAction = false;
    this.tapOccurred = false;
    this.doubleTapOccurred = false;
    this.pauseAction = false;
    this.boostAction = false;

    // Touch tracking
    this.isTouching = false;
    this.touchX = 0;
    this.touchY = 0;
    this._lastTapTime = 0;
    this._tapTouchId = null;
    this._tapStartTime = 0;
    this._tapStartX = 0;
    this._tapStartY = 0;

    // Keyboard state
    this.keys = {};

    // Control layout positions (updated on resize)
    this._updateLayout();

    this._bindEvents();
  }

  _updateLayout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Blow button: bottom-right
    this.blowBtn.x = w - 70;
    this.blowBtn.y = h - 100;
    this.blowBtn.radius = Math.min(32, w * 0.08);
  }

  _bindEvents() {
    // --- TOUCH EVENTS ---
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this._handleTouchStart(touch);
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this._handleTouchMove(touch);
      }
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this._handleTouchEnd(touch);
      }
    }, { passive: false });

    this.canvas.addEventListener('touchcancel', (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this._handleTouchEnd(touch);
      }
    }, { passive: false });

    // --- MOUSE EVENTS (desktop fallback) ---
    let mouseDown = false;
    this.canvas.addEventListener('mousedown', (e) => {
      mouseDown = true;
      const fakeTouch = { identifier: -1, clientX: e.clientX, clientY: e.clientY };
      this._handleTouchStart(fakeTouch);
    });
    this.canvas.addEventListener('mousemove', (e) => {
      if (!mouseDown) return;
      const fakeTouch = { identifier: -1, clientX: e.clientX, clientY: e.clientY };
      this._handleTouchMove(fakeTouch);
    });
    this.canvas.addEventListener('mouseup', (e) => {
      mouseDown = false;
      const fakeTouch = { identifier: -1, clientX: e.clientX, clientY: e.clientY };
      this._handleTouchEnd(fakeTouch);
    });

    // --- KEYBOARD EVENTS ---
    window.addEventListener('keydown', (e) => {
      if (this.keys[e.code]) return; // prevent repeat
      this.keys[e.code] = true;
      if (e.code === 'Space') { e.preventDefault(); this.boostAction = true; }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.blowAction = true;
      if (e.code === 'Escape') this.pauseAction = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.blowAction = false;
    });

    // Resize
    window.addEventListener('resize', () => this._updateLayout());
  }

  _getTouchPos(touch) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top
    };
  }

  _handleTouchStart(touch) {
    const pos = this._getTouchPos(touch);
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Check blow button first
    const distBlow = Utils.distance(pos.x, pos.y, this.blowBtn.x, this.blowBtn.y);
    if (distBlow < this.blowBtn.radius + 15) {
      this.blowBtn.touchId = touch.identifier;
      this.blowBtn.pressed = true;
      this.blowAction = true;
      return;
    }

    // Left half → joystick
    if (pos.x < w * 0.45) {
      if (this.joystick.touchId === null) {
        this.joystick.active = true;
        this.joystick.touchId = touch.identifier;
        this.joystick.baseX = pos.x;
        this.joystick.baseY = pos.y;
        this.joystick.knobX = pos.x;
        this.joystick.knobY = pos.y;
        this.joystick.dx = 0;
        this.joystick.dy = 0;
        this.joystick.targetOpacity = 1;
      }
      return;
    }

    // Right half (not blow button) → tap/boost
    this._tapTouchId = touch.identifier;
    this._tapStartTime = performance.now();
    this._tapStartX = pos.x;
    this._tapStartY = pos.y;
    this.isTouching = true;
    this.touchX = pos.x;
    this.touchY = pos.y;
  }

  _handleTouchMove(touch) {
    const pos = this._getTouchPos(touch);

    // Joystick tracking
    if (touch.identifier === this.joystick.touchId) {
      this.joystick.knobX = pos.x;
      this.joystick.knobY = pos.y;

      const dx = pos.x - this.joystick.baseX;
      const dy = pos.y - this.joystick.baseY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxDist = this.joystick.radius;

      if (dist > maxDist) {
        // Clamp knob to radius
        this.joystick.knobX = this.joystick.baseX + (dx / dist) * maxDist;
        this.joystick.knobY = this.joystick.baseY + (dy / dist) * maxDist;
        this.joystick.dx = dx / dist;
        this.joystick.dy = dy / dist;
      } else {
        this.joystick.dx = dx / maxDist;
        this.joystick.dy = dy / maxDist;
      }
      return;
    }

    // Tap area movement
    if (touch.identifier === this._tapTouchId) {
      this.touchX = pos.x;
      this.touchY = pos.y;
    }
  }

  _handleTouchEnd(touch) {
    // Joystick release
    if (touch.identifier === this.joystick.touchId) {
      this.joystick.touchId = null;
      this.joystick.active = false;
      this.joystick.dx = 0;
      this.joystick.dy = 0;
      this.joystick.targetOpacity = 0;
      return;
    }

    // Blow button release
    if (touch.identifier === this.blowBtn.touchId) {
      this.blowBtn.touchId = null;
      this.blowBtn.pressed = false;
      this.blowAction = false;
      return;
    }

    // Tap detection
    if (touch.identifier === this._tapTouchId) {
      const elapsed = performance.now() - this._tapStartTime;
      const pos = this._getTouchPos(touch);
      const dist = Utils.distance(pos.x, pos.y, this._tapStartX, this._tapStartY);

      if (elapsed < 300 && dist < 20) {
        this.tapOccurred = true;
        this.boostAction = true;

        // Double tap
        const now = performance.now();
        if (now - this._lastTapTime < 350) {
          this.doubleTapOccurred = true;
        }
        this._lastTapTime = now;
      }

      this._tapTouchId = null;
      this.isTouching = false;
    }
  }

  // Unified movement (-1 to 1)
  getMovement() {
    let mx = 0, my = 0;

    // Keyboard
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) mx -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) mx += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) my -= 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) my += 1;

    // Joystick
    if (this.joystick.active) {
      mx += this.joystick.dx;
      my += this.joystick.dy;
    }

    return {
      x: Utils.clamp(mx, -1, 1),
      y: Utils.clamp(my, -1, 1)
    };
  }

  consumeTap() {
    if (this.tapOccurred) { this.tapOccurred = false; return true; }
    return false;
  }

  consumeDoubleTap() {
    if (this.doubleTapOccurred) { this.doubleTapOccurred = false; return true; }
    return false;
  }

  consumePause() {
    if (this.pauseAction) { this.pauseAction = false; return true; }
    return false;
  }

  consumeBoost() {
    if (this.boostAction) { this.boostAction = false; return true; }
    return false;
  }

  updateBlowCooldown(pct) {
    this.blowBtn.cooldownPct = pct;
  }

  // Update visual state
  update(dt) {
    // Smooth joystick opacity
    this.joystick.opacity = Utils.lerp(this.joystick.opacity, this.joystick.targetOpacity, 0.2);
    // Blow button pulse
    this.blowBtn.pulseTime += dt;
  }

  // Draw touch controls on canvas
  drawControls(ctx) {
    // --- Virtual Joystick ---
    if (this.joystick.opacity > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.joystick.opacity * 0.5;

      // Base ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.joystick.baseX, this.joystick.baseY, this.joystick.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner fill
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();

      // Knob
      ctx.globalAlpha = this.joystick.opacity * 0.7;
      const grad = ctx.createRadialGradient(
        this.joystick.knobX, this.joystick.knobY, 0,
        this.joystick.knobX, this.joystick.knobY, this.joystick.knobRadius
      );
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.15)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.joystick.knobX, this.joystick.knobY, this.joystick.knobRadius, 0, Math.PI * 2);
      ctx.fill();

      // Knob border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Direction arrow indicator
      if (Math.abs(this.joystick.dx) > 0.2 || Math.abs(this.joystick.dy) > 0.2) {
        const arrowLen = 15;
        const ax = this.joystick.knobX + this.joystick.dx * arrowLen;
        const ay = this.joystick.knobY + this.joystick.dy * arrowLen;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.joystick.knobX, this.joystick.knobY);
        ctx.lineTo(ax, ay);
        ctx.stroke();
      }

      ctx.restore();
    }

    // --- Blow Button ---
    ctx.save();
    const bx = this.blowBtn.x;
    const by = this.blowBtn.y;
    const br = this.blowBtn.radius;
    const isReady = this.blowBtn.cooldownPct >= 1;
    const pressed = this.blowBtn.pressed;
    const pulse = isReady ? (Math.sin(this.blowBtn.pulseTime * 3) * 0.1 + 0.9) : 0.6;

    ctx.globalAlpha = pressed ? 0.9 : (isReady ? 0.65 : 0.35);

    // Outer glow when ready
    if (isReady) {
      ctx.fillStyle = `rgba(100, 200, 255, ${0.15 + Math.sin(this.blowBtn.pulseTime * 4) * 0.1})`;
      ctx.beginPath();
      ctx.arc(bx, by, br + 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Button background
    const btnGrad = ctx.createRadialGradient(bx - 5, by - 5, 0, bx, by, br);
    if (pressed) {
      btnGrad.addColorStop(0, 'rgba(100, 200, 255, 0.7)');
      btnGrad.addColorStop(1, 'rgba(50, 120, 200, 0.5)');
    } else if (isReady) {
      btnGrad.addColorStop(0, 'rgba(100, 200, 255, 0.4)');
      btnGrad.addColorStop(1, 'rgba(50, 120, 200, 0.2)');
    } else {
      btnGrad.addColorStop(0, 'rgba(150, 150, 150, 0.3)');
      btnGrad.addColorStop(1, 'rgba(100, 100, 100, 0.15)');
    }
    ctx.fillStyle = btnGrad;
    ctx.beginPath();
    ctx.arc(bx, by, br * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Border
    ctx.strokeStyle = isReady
      ? `rgba(100, 200, 255, ${pressed ? 0.8 : 0.4})`
      : 'rgba(150, 150, 150, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cooldown arc
    if (this.blowBtn.cooldownPct < 1) {
      ctx.strokeStyle = 'rgba(100, 200, 255, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, br + 3, -Math.PI / 2, -Math.PI / 2 + this.blowBtn.cooldownPct * Math.PI * 2);
      ctx.stroke();
    }

    // Icon
    ctx.globalAlpha = isReady ? 0.9 : 0.4;
    ctx.font = `${br * 0.7}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'white';
    ctx.fillText('💨', bx, by);

    // Label
    ctx.globalAlpha = 0.5;
    ctx.font = `${Math.max(9, br * 0.3)}px Fredoka, sans-serif`;
    ctx.fillText('SOPLAR', bx, by + br + 14);

    ctx.restore();

    // --- Tap zone hint (subtle, top-right area) ---
    if (!this.joystick.active && this.joystick.opacity < 0.1) {
      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.font = '10px Fredoka, sans-serif';
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      const hintY = window.innerHeight - 30;
      ctx.fillText('← MOVER  |  IMPULSAR →', window.innerWidth / 2, hintY);
      ctx.restore();
    }
  }

  endFrame() {
    this.tapOccurred = false;
    this.doubleTapOccurred = false;
    this.boostAction = false;
    this.pauseAction = false;
  }
}
