// ============================================================
// GlobeGame — Parallax Background System
// ============================================================

class Background {
  constructor(canvasWidth, canvasHeight) {
    this.w = canvasWidth;
    this.h = canvasHeight;
    this.scrollY = 0;

    // Cloud layers
    this.clouds = [];
    this.stars = [];
    this.buildings = [];

    this._generateClouds();
    this._generateStars();
    this._generateBuildings();
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
  }

  _generateClouds() {
    // Far clouds (slow parallax)
    for (let i = 0; i < 15; i++) {
      this.clouds.push({
        x: Utils.random(0, 1),       // normalized x position
        y: Utils.random(0, 3000),     // world y position
        w: Utils.random(80, 200),
        h: Utils.random(30, 60),
        speed: Utils.random(0.1, 0.3),
        parallax: Utils.random(0.1, 0.3),
        alpha: Utils.random(0.2, 0.5),
        layer: 0
      });
    }
    // Near clouds (faster parallax)
    for (let i = 0; i < 10; i++) {
      this.clouds.push({
        x: Utils.random(0, 1),
        y: Utils.random(0, 5000),
        w: Utils.random(60, 150),
        h: Utils.random(25, 50),
        speed: Utils.random(0.3, 0.6),
        parallax: Utils.random(0.4, 0.7),
        alpha: Utils.random(0.3, 0.7),
        layer: 1
      });
    }
  }

  _generateStars() {
    for (let i = 0; i < 100; i++) {
      this.stars.push({
        x: Utils.random(0, 1),
        y: Utils.random(0, 1),
        size: Utils.random(0.5, 2.5),
        twinkleSpeed: Utils.random(1, 4),
        twinkleOffset: Utils.random(0, Math.PI * 2),
        brightness: Utils.random(0.3, 1)
      });
    }
  }

  _generateBuildings() {
    for (let i = 0; i < 20; i++) {
      this.buildings.push({
        x: Utils.random(0, 1),
        w: Utils.random(30, 80),
        h: Utils.random(60, 200),
        color: Utils.randomInt(15, 40),
        windows: Utils.randomInt(2, 5),
        windowRows: Utils.randomInt(3, 10)
      });
    }
  }

  // Get sky gradient based on altitude
  getSkyColors(altitude) {
    // Zone transitions
    if (altitude < 500) {
      // City - bright blue sky
      const t = altitude / 500;
      return {
        top: Utils.hsl(210, 80, Utils.lerp(70, 60, t)),
        bottom: Utils.hsl(200, 70, Utils.lerp(85, 75, t)),
        zone: 'city'
      };
    } else if (altitude < 1500) {
      // Sky - deeper blue
      const t = (altitude - 500) / 1000;
      return {
        top: Utils.hsl(220, 75, Utils.lerp(60, 40, t)),
        bottom: Utils.hsl(210, 65, Utils.lerp(75, 55, t)),
        zone: 'sky'
      };
    } else if (altitude < 3000) {
      // Storm - dark purple-gray
      const t = (altitude - 1500) / 1500;
      return {
        top: Utils.hsl(Utils.lerp(240, 260, t), Utils.lerp(40, 30, t), Utils.lerp(30, 15, t)),
        bottom: Utils.hsl(Utils.lerp(230, 250, t), Utils.lerp(50, 35, t), Utils.lerp(45, 25, t)),
        zone: 'storm'
      };
    } else if (altitude < 5000) {
      // Sunset - warm oranges
      const t = (altitude - 3000) / 2000;
      return {
        top: Utils.hsl(Utils.lerp(260, 280, t), Utils.lerp(30, 60, t), Utils.lerp(15, 10, t)),
        bottom: Utils.hsl(Utils.lerp(20, 340, t), Utils.lerp(70, 60, t), Utils.lerp(45, 25, t)),
        zone: 'sunset'
      };
    } else {
      // Space - deep dark
      const t = Math.min((altitude - 5000) / 3000, 1);
      return {
        top: Utils.hsl(260, 80, Utils.lerp(5, 2, t)),
        bottom: Utils.hsl(240, 60, Utils.lerp(10, 4, t)),
        zone: 'space'
      };
    }
  }

  draw(ctx, altitude, time) {
    const sky = this.getSkyColors(altitude);

    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, this.h);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(1, sky.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.w, this.h);

    // --- Stars (visible in storm+ zones) ---
    if (altitude > 1500) {
      const starAlpha = Utils.clamp((altitude - 1500) / 1500, 0, 1);
      this.stars.forEach(star => {
        const twinkle = (Math.sin(time * star.twinkleSpeed + star.twinkleOffset) + 1) / 2;
        const alpha = starAlpha * star.brightness * (0.3 + twinkle * 0.7);
        ctx.fillStyle = `rgba(255, 255, 240, ${alpha})`;
        ctx.beginPath();
        ctx.arc(star.x * this.w, star.y * this.h, star.size, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // --- Buildings (visible only in city zone) ---
    if (altitude < 600) {
      const buildingAlpha = Utils.clamp(1 - altitude / 600, 0, 1);
      ctx.globalAlpha = buildingAlpha;
      this.buildings.forEach(b => {
        const bx = b.x * this.w;
        const by = this.h - b.h * 0.5 + altitude * 0.3;

        ctx.fillStyle = Utils.hsl(220, 10, b.color);
        ctx.fillRect(bx, by, b.w, b.h);

        // Windows
        const winW = (b.w - 10) / b.windows;
        for (let row = 0; row < b.windowRows; row++) {
          for (let col = 0; col < b.windows; col++) {
            const lit = Math.sin(bx + row * 3 + col * 7 + time) > 0;
            ctx.fillStyle = lit
              ? Utils.hsl(45, 80, 70, 0.8)
              : Utils.hsl(220, 10, b.color + 5);
            ctx.fillRect(
              bx + 5 + col * winW,
              by + 8 + row * (b.h / b.windowRows),
              winW - 4,
              (b.h / b.windowRows) - 6
            );
          }
        }
      });
      ctx.globalAlpha = 1;
    }

    // --- Clouds ---
    this.clouds.forEach(cloud => {
      // Determine visibility based on zone
      if (sky.zone === 'space' && cloud.layer === 0) return;

      const relY = (cloud.y - altitude * cloud.parallax) % (this.h * 2);
      const cy = relY < -100 ? relY + this.h * 2 : relY;

      // Drift horizontally
      const cx = ((cloud.x + cloud.speed * time * 0.01) % 1.4 - 0.2) * this.w;

      // Cloud color based on zone
      let cloudColor;
      if (sky.zone === 'storm') {
        cloudColor = `rgba(80, 70, 100, ${cloud.alpha * 0.8})`;
      } else if (sky.zone === 'sunset') {
        cloudColor = `rgba(255, 180, 120, ${cloud.alpha * 0.6})`;
      } else {
        cloudColor = `rgba(255, 255, 255, ${cloud.alpha})`;
      }

      ctx.fillStyle = cloudColor;
      // Draw cloud as overlapping circles
      const cw = cloud.w;
      const ch = cloud.h;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.5, ch * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - cw * 0.25, cy + ch * 0.1, cw * 0.3, ch * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + cw * 0.25, cy + ch * 0.05, cw * 0.35, ch * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // --- Lightning flashes in storm zone ---
    if (sky.zone === 'storm') {
      if (Math.random() < 0.003) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(0, 0, this.w, this.h);
      }
    }

    // --- Floating particles in sunset zone ---
    if (sky.zone === 'sunset') {
      for (let i = 0; i < 5; i++) {
        const px = Math.sin(time * 0.5 + i * 1.5) * this.w * 0.4 + this.w * 0.5;
        const py = ((time * 20 + i * 200) % this.h);
        ctx.fillStyle = `rgba(255, 200, 100, ${0.2 + Math.sin(time + i) * 0.1})`;
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Get zone name for difficulty
  getZone(altitude) {
    if (altitude < 500) return 'city';
    if (altitude < 1500) return 'sky';
    if (altitude < 3000) return 'storm';
    if (altitude < 5000) return 'sunset';
    return 'space';
  }
}
