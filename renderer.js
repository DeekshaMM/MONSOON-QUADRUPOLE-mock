// HTML5 Canvas 2D renderer for Monsoon Quadrupole
class MonsoonRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.rain = [];
    this.ripples = [];
    this.particles = [];
    this.flashAlpha = 0;
    this.initRain(110);
  }

  initRain(count) {
    this.rain = [];
    for (let i = 0; i < count; i++) {
      this.rain.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        len: 14 + Math.random() * 20,
        speed: 420 + Math.random() * 340,
        alpha: 0.1 + Math.random() * 0.22,
      });
    }
  }

  spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 60 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
        r: 2.2 + Math.random() * 2.5,
      });
    }
  }

  spawnRipple(x, y, color = "#38e8ff", maxR = 64) {
    this.ripples.push({ x, y, r: 10, maxR, color, alpha: 0.85 });
  }

  triggerLightning() {
    this.flashAlpha = 0.22;
  }

  updateEffects(dt, width, height, wind) {
    const windDx = wind ? wind.x * 1.6 : 45;
    for (let i = 0; i < this.rain.length; i++) {
      const drop = this.rain[i];
      drop.x += windDx * dt;
      drop.y += drop.speed * dt;
      if (drop.y > height + 30) {
        drop.y = -30;
        drop.x = Math.random() * (width + 200) - 100;
      }
      if (drop.x > width + 100) drop.x = -100;
      if (drop.x < -100) drop.x = width + 100;
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += 140 * dt;
      rp.alpha -= 1.45 * dt;
      if (rp.alpha <= 0 || rp.r >= rp.maxR) {
        this.ripples.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.85);
    }
  }

  render(state, width, height, time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, width, height);

    // Background monsoon sky gradient
    const bg = ctx.createRadialGradient(
      width * 0.5,
      height * 0.35,
      40,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    bg.addColorStop(0, "#12344f");
    bg.addColorStop(0.55, "#0b2030");
    bg.addColorStop(1, "#051018");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle atmospheric grid
    ctx.strokeStyle = "rgba(126, 214, 223, 0.045)";
    ctx.lineWidth = 1;
    const step = 64;
    ctx.beginPath();
    for (let x = 0; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Rain streaks
    const windRatio = state.level ? state.level.wind.x * 0.035 : 1.5;
    ctx.strokeStyle = "rgba(180, 232, 245, 0.2)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < this.rain.length; i++) {
      const drop = this.rain[i];
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x + windRatio * 4, drop.y + drop.len);
    }
    ctx.stroke();

    if (state.level) {
      this.drawPoles(ctx, state.level.poles, time);
      this.drawObstacles(ctx, state.level.obstacles);
      this.drawGoal(ctx, state.level.goal, state.allCoresCollected, time);
      this.drawCores(ctx, state.level.cores, time);
    }

    // Ripples
    for (let i = 0; i < this.ripples.length; i++) {
      const rp = this.ripples[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Player trail & orb
    if (state.player) {
      this.drawPlayer(ctx, state.player, time);
    }

    // Particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Lightning flash overlay
    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(210, 245, 255, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  drawPoles(ctx, poles, time) {
    for (let i = 0; i < poles.length; i++) {
      const pole = poles[i];
      const isPos = pole.polarity > 0;
      const color = isPos ? "56, 232, 255" : "255, 184, 77";
      const hex = isPos ? "#38e8ff" : "#ffb84d";
      const pulse = 1 + Math.sin(time * 2.5 + i) * 0.06;

      // Field glow
      const grad = ctx.createRadialGradient(
        pole.x,
        pole.y,
        12,
        pole.x,
        pole.y,
        pole.radius * pulse
      );
      grad.addColorStop(0, `rgba(${color}, 0.28)`);
      grad.addColorStop(0.55, `rgba(${color}, 0.08)`);
      grad.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pole.x, pole.y, pole.radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Field ring
      ctx.strokeStyle = `rgba(${color}, 0.22)`;
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pole.x, pole.y, pole.radius * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Core node
      ctx.fillStyle = "#081c2b";
      ctx.strokeStyle = hex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pole.x, pole.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Polarity glyph
      ctx.fillStyle = hex;
      ctx.font = "bold 20px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isPos ? "+" : "−", pole.x, pole.y + 1);
    }
  }

  drawObstacles(ctx, obstacles) {
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      ctx.fillStyle = "rgba(18, 44, 66, 0.92)";
      ctx.strokeStyle = "rgba(126, 214, 223, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
      ctx.fill();
      ctx.stroke();
    }
  }

  drawCores(ctx, cores, time) {
    for (let i = 0; i < cores.length; i++) {
      const c = cores[i];
      if (c.collected) continue;
      const bob = Math.sin(time * 4 + c.phase) * 3;
      const y = c.y + bob;

      const glow = ctx.createRadialGradient(c.x, y, 2, c.x, y, 22);
      glow.addColorStop(0, "rgba(167, 243, 208, 0.95)");
      glow.addColorStop(1, "rgba(167, 243, 208, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(c.x, y, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#d1fae5";
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x, y - c.r);
      ctx.lineTo(c.x + c.r, y);
      ctx.lineTo(c.x, y + c.r);
      ctx.lineTo(c.x - c.r, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  drawGoal(ctx, goal, unlocked, time) {
    const color = unlocked ? "52, 211, 153" : "148, 163, 184";
    const hex = unlocked ? "#34d399" : "#94a3b8";
    const pulse = 1 + Math.sin(time * 3.8) * 0.08;

    const grad = ctx.createRadialGradient(
      goal.x,
      goal.y,
      4,
      goal.x,
      goal.y,
      goal.r * 1.9 * pulse
    );
    grad.addColorStop(0, `rgba(${color}, 0.5)`);
    grad.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(goal.x, goal.y, goal.r * 1.9 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hex;
    ctx.lineWidth = unlocked ? 3 : 2;
    ctx.beginPath();
    ctx.arc(goal.x, goal.y, goal.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(goal.x, goal.y);
    ctx.rotate(time * (unlocked ? 1.8 : 0.4));
    ctx.strokeStyle = `rgba(${color}, 0.7)`;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, goal.r * 0.65, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawPlayer(ctx, player, time) {
    const isPos = player.polarity > 0;
    const hex = isPos ? "#38e8ff" : "#ffb84d";
    const rgb = isPos ? "56, 232, 255" : "255, 184, 77";

    // Trail
    if (player.trail.length > 1) {
      for (let i = 1; i < player.trail.length; i++) {
        const prev = player.trail[i - 1];
        const curr = player.trail[i];
        const ratio = i / player.trail.length;
        ctx.strokeStyle = `rgba(${rgb}, ${ratio * 0.45})`;
        ctx.lineWidth = ratio * player.r * 1.1;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
    }

    // Outer aura
    const glow = ctx.createRadialGradient(
      player.x,
      player.y,
      4,
      player.x,
      player.y,
      player.r * 2.4 + Math.sin(time * 6) * 2
    );
    glow.addColorStop(0, `rgba(${rgb}, 0.6)`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Main orb
    ctx.fillStyle = "#f0f9ff";
    ctx.strokeStyle = hex;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Polarity sign
    ctx.fillStyle = isPos ? "#0369a1" : "#92400e";
    ctx.font = "bold 16px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isPos ? "+" : "−", player.x, player.y + 0.5);
  }
}

window.MonsoonRenderer = MonsoonRenderer;
