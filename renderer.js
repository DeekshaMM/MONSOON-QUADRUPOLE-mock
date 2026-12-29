// HTML5 Canvas 2D renderer for Monsoon Quadrupole (Phase 3: Monsoon Environment)
class MonsoonRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.rain = [];
    this.ripples = [];
    this.particles = [];
    this.flashAlpha = 0;
    this.initRain(140);
  }

  initRain(count) {
    this.rain = [];
    for (let i = 0; i < count; i++) {
      this.rain.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        len: 14 + Math.random() * 24,
        speed: 440 + Math.random() * 340,
        alpha: 0.08 + Math.random() * 0.2,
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
    this.flashAlpha = 0.2;
  }

  updateEffects(dt, width, height, wind) {
    const windDx = wind ? wind.x * 1.8 : 42;
    for (let i = 0; i < this.rain.length; i++) {
      const drop = this.rain[i];
      drop.x += windDx * dt;
      drop.y += drop.speed * dt;
      if (drop.y > height + 30) {
        drop.y = -30;
        drop.x = Math.random() * (width + 180) - 90;
      }
      if (drop.x > width + 90) drop.x = -90;
      if (drop.x < -90) drop.x = width + 90;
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

  getTheme(levelIndex) {
    const themes = [
      // Level 1: First Squall — misty jade morning monsoon
      {
        skyTop: "#133245",
        skyMid: "#1e4e5f",
        skyLow: "#2f6c68",
        mist: "rgba(180, 232, 224, 0.14)",
        hillFar: "#1a4648",
        hillMid: "#1d574c",
        hillNear: "#1b4d3e",
        terraceBase: ["#1c4f41", "#225e49", "#286c51", "#2e7858"],
        terraceWater: "rgba(110, 210, 218, 0.22)",
        stone: "#3e545d",
        stoneLight: "#607a84",
        water: "#1c6b7e",
        foam: "rgba(210, 248, 255, 0.42)",
      },
      // Level 2: Crosswind Gate — stormy emerald valley
      {
        skyTop: "#102336",
        skyMid: "#193b4f",
        skyLow: "#24545c",
        mist: "rgba(155, 210, 220, 0.12)",
        hillFar: "#16353d",
        hillMid: "#194343",
        hillNear: "#173d36",
        terraceBase: ["#163c35", "#1b4a3e", "#205746", "#26644f"],
        terraceWater: "rgba(96, 195, 212, 0.24)",
        stone: "#374952",
        stoneLight: "#586f7a",
        water: "#165c73",
        foam: "rgba(195, 240, 255, 0.45)",
      },
      // Level 3: Quadrupole Eye — deep twilight monsoon sanctuary
      {
        skyTop: "#0a1729",
        skyMid: "#142f49",
        skyLow: "#1e4b5b",
        mist: "rgba(140, 220, 235, 0.13)",
        hillFar: "#112b3a",
        hillMid: "#143840",
        hillNear: "#133534",
        terraceBase: ["#133332", "#17413d", "#1c4f47", "#215c51"],
        terraceWater: "rgba(86, 206, 228, 0.26)",
        stone: "#32434f",
        stoneLight: "#526a78",
        water: "#15546e",
        foam: "rgba(180, 242, 255, 0.48)",
      },
    ];
    return themes[levelIndex % themes.length];
  }

  render(state, width, height, time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, width, height);

    const levelIndex = state.level ? state.level.index : 0;
    const theme = this.getTheme(levelIndex);

    // 1. Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.5, theme.skyMid);
    sky.addColorStop(1, theme.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // 2. Layered monsoon hills
    this.drawHills(ctx, width, height, levelIndex, theme, time);

    // 3. Soft drifting mist band
    const mistY = height * 0.36 + Math.sin(time * 0.35) * 8;
    const mist = ctx.createLinearGradient(0, mistY - 60, 0, mistY + 90);
    mist.addColorStop(0, "rgba(255,255,255,0)");
    mist.addColorStop(0.5, theme.mist);
    mist.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, mistY - 60, width, 150);

    // 4. Stepped paddy terraces
    this.drawPaddyTerraces(ctx, width, height, levelIndex, theme, time);

    // 5. Stone water channels with flowing water
    this.drawStoneChannels(ctx, width, height, levelIndex, theme, time);

    // 6. Subtle atmospheric vignette for gameplay readability
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.25,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, "rgba(5, 16, 24, 0.04)");
    vig.addColorStop(1, "rgba(4, 12, 20, 0.42)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Gameplay entities
    if (state.level) {
      if (state.level.hazards && state.level.hazards.length > 0) {
        this.drawHazards(ctx, state.level.hazards, time);
      }
      this.drawQuadrupoleField(ctx, state.level.poles, state.pinchMode || "x-pinch", time);
      this.drawPoles(ctx, state.level.poles, time);
      this.drawObstacles(ctx, state.level.obstacles);
      if (state.level.index === 1) {
        this.drawSplitterIndicator(ctx, width * 0.455, height * 0.5, state.splitterMode || "upper", time);
      } else if (state.level.index === 2) {
        this.drawSpillwayIndicator(ctx, width * 0.78, height * 0.5, Boolean(state.spillwayOpen), time);
      }
      this.drawGoal(ctx, state.level.goal, state.allCoresCollected, time);
      this.drawCores(ctx, state.level.cores, time);
      if (state.level.movers && state.level.movers.length > 0) {
        this.drawMovers(ctx, state.level.movers, time);
      }
    }

    // Moving ion particles
    if (state.ions && state.ions.length > 0) {
      this.drawIons(ctx, state.ions, time);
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

    // Rain streaks in foreground
    const windRatio = state.level ? state.level.wind.x * 0.04 : 1.5;
    ctx.strokeStyle = "rgba(200, 240, 250, 0.2)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i < this.rain.length; i++) {
      const drop = this.rain[i];
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x + windRatio * 4, drop.y + drop.len);
    }
    ctx.stroke();

    // Monsoon tide flooding overlay
    if (state.tideLevel > 0.02) {
      this.drawTideOverlay(ctx, width, height, state.tideLevel, state.tidePhase || "calm", time);
    }

    // Lightning flash overlay
    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(210, 245, 255, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  drawHills(ctx, width, height, levelIndex, theme, time) {
    const drawRidge = (baseY, amp, freq, phase, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 24) {
        const y =
          baseY +
          Math.sin(x * freq + phase) * amp +
          Math.cos(x * freq * 0.55 - phase * 0.7) * (amp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    };

    const drift = time * 0.05;
    if (levelIndex === 0) {
      drawRidge(height * 0.26, 48, 0.0045, 0.4 + drift * 0.2, theme.hillFar);
      drawRidge(height * 0.36, 36, 0.0058, 1.8 - drift * 0.15, theme.hillMid);
      drawRidge(height * 0.48, 28, 0.007, 3.1, theme.hillNear);
    } else if (levelIndex === 1) {
      drawRidge(height * 0.24, 62, 0.0052, 1.1 + drift * 0.2, theme.hillFar);
      drawRidge(height * 0.34, 46, 0.0068, 2.7 - drift * 0.15, theme.hillMid);
      drawRidge(height * 0.46, 34, 0.008, 0.3, theme.hillNear);
    } else {
      drawRidge(height * 0.22, 54, 0.0048, 2.2 + drift * 0.2, theme.hillFar);
      drawRidge(height * 0.33, 42, 0.0062, 0.9 - drift * 0.15, theme.hillMid);
      drawRidge(height * 0.45, 30, 0.0074, 4.0, theme.hillNear);
    }
  }

  drawPaddyTerraces(ctx, width, height, levelIndex, theme, time) {
    const rows = 4;
    const startY = height * 0.5;
    const bandH = (height - startY) / rows;

    for (let r = 0; r < rows; r++) {
      const y = startY + r * bandH;
      const curve = (levelIndex === 1 ? -1 : 1) * (16 + r * 6);
      const shimmer = 0.04 + Math.sin(time * 1.4 + r * 1.3) * 0.025;

      // Terrace soil/crop band
      ctx.fillStyle = theme.terraceBase[r % theme.terraceBase.length];
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        width * 0.32,
        y - curve,
        width * 0.68,
        y + curve,
        width,
        y - curve * 0.2
      );
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Flooded rice paddy water reflection strip
      ctx.fillStyle = theme.terraceWater;
      ctx.beginPath();
      ctx.moveTo(0, y + 6);
      ctx.bezierCurveTo(
        width * 0.32,
        y + 6 - curve,
        width * 0.68,
        y + 6 + curve,
        width,
        y + 6 - curve * 0.2
      );
      ctx.lineTo(width, y + bandH * 0.56);
      ctx.lineTo(0, y + bandH * 0.56);
      ctx.closePath();
      ctx.fill();

      // Terrace mud/stone bund ridge
      ctx.strokeStyle = `rgba(180, 232, 224, ${0.14 + shimmer})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        width * 0.32,
        y - curve,
        width * 0.68,
        y + curve,
        width,
        y - curve * 0.2
      );
      ctx.stroke();
    }
  }

  drawStoneChannels(ctx, width, height, levelIndex, theme, time) {
    const drawChannel = (x1, y1, cx, cy, x2, y2, w) => {
      // Outer stone embankment
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = theme.stone;
      ctx.lineWidth = w + 18;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      // Stone highlight edge
      ctx.strokeStyle = theme.stoneLight;
      ctx.lineWidth = w + 8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      // Inner water bed
      ctx.strokeStyle = theme.water;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      // Animated flowing water streaks
      ctx.strokeStyle = theme.foam;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([28, 36]);
      ctx.lineDashOffset = -time * 68;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      ctx.lineDashOffset = -time * 48 + 20;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    if (levelIndex === 0) {
      // Gentle S-channel across the paddy terraces
      drawChannel(-20, height * 0.72, width * 0.45, height * 0.56, width + 20, height * 0.78, 32);
    } else if (levelIndex === 1) {
      // Twin crossing stone channels framing the crosswind gate
      drawChannel(-20, height * 0.3, width * 0.5, height * 0.48, width + 20, height * 0.24, 28);
      drawChannel(-20, height * 0.82, width * 0.5, height * 0.64, width + 20, height * 0.86, 30);
    } else {
      // Four radial aqueducts converging toward the quadrupole eye
      const cx = width * 0.5;
      const cy = height * 0.5;
      drawChannel(-20, height * 0.14, width * 0.28, height * 0.3, cx, cy, 24);
      drawChannel(width + 20, height * 0.14, width * 0.72, height * 0.3, cx, cy, 24);
      drawChannel(-20, height * 0.86, width * 0.28, height * 0.7, cx, cy, 24);
      drawChannel(width + 20, height * 0.86, width * 0.72, height * 0.7, cx, cy, 24);
    }
  }

  drawHazards(ctx, hazards, time) {
    for (let i = 0; i < hazards.length; i++) {
      const hz = hazards[i];
      const hr = hz.currentR || hz.r;
      const pulse = 1 + Math.sin(time * 4.5 + i) * 0.08;
      ctx.save();
      const grad = ctx.createRadialGradient(hz.x, hz.y, 4, hz.x, hz.y, hr * 1.15 * pulse);
      grad.addColorStop(0, "rgba(120, 53, 15, 0.72)");
      grad.addColorStop(0.65, "rgba(146, 64, 14, 0.42)");
      grad.addColorStop(1, "rgba(146, 64, 14, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hr * 1.15 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(245, 158, 11, 0.72)";
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#fde68a";
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`! ${hz.label}`, hz.x, hz.y);
      ctx.restore();
    }
  }

  drawSplitterIndicator(ctx, x, y, splitterMode, time) {
    const isUp = splitterMode === "upper";
    const color = isUp ? "#38e8ff" : "#ffb84d";
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85 + Math.sin(time * 6) * 0.15;
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isUp ? "▲ SPLIT [F]" : "▼ SPLIT [F]", 0, isUp ? -46 : 52);
    ctx.restore();
  }

  drawSpillwayIndicator(ctx, x, y, spillwayOpen, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = spillwayOpen ? "#34d399" : "#fbbf24";
    ctx.globalAlpha = 0.85 + Math.sin(time * 6) * 0.15;
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(spillwayOpen ? "SPILLWAY OPEN [F]" : "SPILLWAY SHUT [F]", 0, -44);
    ctx.restore();
  }

  drawTideOverlay(ctx, width, height, tideLevel, tidePhase, time) {
    const waterH = tideLevel * (height * 0.42);
    const surfaceY = height - waterH;

    ctx.save();
    // Translucent rising floodwater gradient
    const grad = ctx.createLinearGradient(0, surfaceY, 0, height);
    grad.addColorStop(0, "rgba(14, 116, 144, 0.28)");
    grad.addColorStop(1, "rgba(8, 47, 73, 0.56)");
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 28) {
      const wave =
        Math.sin(x * 0.012 + time * 2.2) * (4 + tideLevel * 6) +
        Math.cos(x * 0.024 - time * 1.6) * 2.5;
      ctx.lineTo(x, surfaceY + wave);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Animated foam crest line
    ctx.strokeStyle =
      tidePhase === "crest"
        ? "rgba(224, 242, 254, 0.72)"
        : "rgba(186, 230, 253, 0.45)";
    ctx.lineWidth = tidePhase === "crest" ? 3 : 2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 28) {
      const wave =
        Math.sin(x * 0.012 + time * 2.2) * (4 + tideLevel * 6) +
        Math.cos(x * 0.024 - time * 1.6) * 2.5;
      if (x === 0) ctx.moveTo(x, surfaceY + wave);
      else ctx.lineTo(x, surfaceY + wave);
    }
    ctx.stroke();

    // Dangerous overflow warning banner during crest tide
    if (tidePhase === "crest") {
      ctx.fillStyle = `rgba(254, 240, 138, ${0.65 + Math.sin(time * 8) * 0.25})`;
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("⚠ OVERFLOW SURGE ACTIVE", width - 22, Math.max(88, surfaceY - 12));
    }

    ctx.restore();
  }

  drawMovers(ctx, movers, time) {
    for (let i = 0; i < movers.length; i++) {
      const m = movers[i];
      // Smooth glowing trail
      if (m.trail && m.trail.length > 1) {
        for (let t = 1; t < m.trail.length; t++) {
          const prev = m.trail[t - 1];
          const curr = m.trail[t];
          const ratio = t / m.trail.length;
          ctx.strokeStyle = `rgba(192, 132, 252, ${ratio * 0.45})`;
          ctx.lineWidth = ratio * m.r * 0.9;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      const pulse = 1 + Math.sin(time * 5 + i) * 0.12;
      const glow = ctx.createRadialGradient(m.x, m.y, 2, m.x, m.y, m.r * 2.2 * pulse);
      glow.addColorStop(0, "rgba(216, 180, 254, 0.75)");
      glow.addColorStop(1, "rgba(192, 132, 252, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 2.2 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#3b0764";
      ctx.strokeStyle = "#d8b4fe";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f3e8ff";
      ctx.font = "bold 9px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("MOVER", m.x, m.y - m.r - 8);
    }
  }

  drawIons(ctx, ions, time) {
    for (let i = 0; i < ions.length; i++) {
      const ion = ions[i];
      const isPos = ion.polarity > 0;
      const rgb = isPos ? "56, 232, 255" : "255, 184, 77";
      const hex = isPos ? "#38e8ff" : "#ffb84d";
      const pulse = 1 + Math.sin(time * 7 + ion.phase) * 0.14;

      // Motion trail
      if (ion.trail.length > 1) {
        for (let t = 1; t < ion.trail.length; t++) {
          const prev = ion.trail[t - 1];
          const curr = ion.trail[t];
          const ratio = t / ion.trail.length;
          ctx.strokeStyle = `rgba(${rgb}, ${ratio * 0.4})`;
          ctx.lineWidth = ratio * ion.r * 0.9;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      // Outer ion glow
      const glow = ctx.createRadialGradient(
        ion.x,
        ion.y,
        1,
        ion.x,
        ion.y,
        ion.r * 2.5 * pulse
      );
      glow.addColorStop(0, `rgba(${rgb}, 0.7)`);
      glow.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ion.x, ion.y, ion.r * 2.5 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Core circle
      ctx.fillStyle = isPos ? "#062534" : "#2d1a05";
      ctx.strokeStyle = hex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ion.x, ion.y, ion.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Polarity sign (+ / -)
      ctx.fillStyle = hex;
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isPos ? "+" : "−", ion.x, ion.y + 0.5);
    }
  }

  drawQuadrupoleField(ctx, poles, pinchMode, time) {
    if (!poles || poles.length < 4) return;
    const isZ = pinchMode === "z-pinch";
    const rgb = isZ ? "255, 159, 28" : "56, 232, 255";
    const hex = isZ ? "#ff9f1c" : "#38e8ff";

    // Compute geometric center of the four poles
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < poles.length; i++) {
      cx += poles[i].x;
      cy += poles[i].y;
    }
    cx /= poles.length;
    cy /= poles.length;

    ctx.save();
    // Central pinch nexus glow
    const pulse = 1 + Math.sin(time * (isZ ? 5.2 : 3.2)) * 0.14;
    const nexus = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62 * pulse);
    nexus.addColorStop(0, `rgba(${rgb}, ${isZ ? 0.36 : 0.24})`);
    nexus.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = nexus;
    ctx.beginPath();
    ctx.arc(cx, cy, 62 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Animated flux lines connecting poles
    ctx.strokeStyle = `rgba(${rgb}, ${isZ ? 0.55 : 0.35})`;
    ctx.lineWidth = isZ ? 2.4 : 1.8;
    ctx.setLineDash(isZ ? [14, 10] : [8, 12]);
    ctx.lineDashOffset = -time * (isZ ? 72 : 42);

    if (isZ) {
      // Z-pinch: amber containment ring linking poles sequentially + vertical pinch axis
      ctx.beginPath();
      ctx.moveTo(poles[0].x, poles[0].y);
      ctx.lineTo(poles[1].x, poles[1].y);
      ctx.lineTo(poles[3].x, poles[3].y);
      ctx.lineTo(poles[2].x, poles[2].y);
      ctx.closePath();
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = `rgba(${rgb}, 0.5)`;
      ctx.beginPath();
      ctx.arc(cx, cy, 34 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // X-pinch: crisp cross-axis beams converging through the center
      ctx.beginPath();
      ctx.moveTo(poles[0].x, poles[0].y);
      ctx.lineTo(poles[3].x, poles[3].y);
      ctx.moveTo(poles[1].x, poles[1].y);
      ctx.lineTo(poles[2].x, poles[2].y);
      ctx.stroke();
    }

    ctx.setLineDash([]);
    // Subtle center label
    ctx.fillStyle = hex;
    ctx.globalAlpha = 0.75;
    ctx.font = "bold 10px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isZ ? "Z-PINCH" : "X-PINCH", cx, cy);
    ctx.restore();
  }

  drawPoles(ctx, poles, time) {
    for (let i = 0; i < poles.length; i++) {
      const pole = poles[i];
      const isPos = pole.polarity > 0;
      const color = isPos ? "56, 232, 255" : "255, 184, 77";
      const hex = isPos ? "#38e8ff" : "#ffb84d";
      const pulse = 1 + Math.sin(time * 2.5 + i) * 0.06;
      const flipBoost = pole.flipAnim ? pole.flipAnim : 0;

      // Field glow
      const grad = ctx.createRadialGradient(
        pole.x,
        pole.y,
        12,
        pole.x,
        pole.y,
        pole.radius * (pulse + flipBoost * 0.25)
      );
      grad.addColorStop(0, `rgba(${color}, ${0.28 + flipBoost * 0.35})`);
      grad.addColorStop(0.55, `rgba(${color}, 0.08)`);
      grad.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pole.x, pole.y, pole.radius * (pulse + flipBoost * 0.25), 0, Math.PI * 2);
      ctx.fill();

      // Field ring
      ctx.strokeStyle = `rgba(${color}, ${0.24 + flipBoost * 0.5})`;
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.4 + flipBoost * 1.6;
      ctx.beginPath();
      ctx.arc(pole.x, pole.y, pole.radius * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Core node with flip scale pop
      const coreR = 18 + flipBoost * 7;
      ctx.fillStyle = "#081c2b";
      ctx.strokeStyle = hex;
      ctx.lineWidth = 3 + flipBoost * 2;
      ctx.beginPath();
      ctx.arc(pole.x, pole.y, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Polarity glyph
      ctx.fillStyle = hex;
      ctx.font = `bold ${Math.round(20 + flipBoost * 4)}px Segoe UI, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isPos ? "+" : "−", pole.x, pole.y + 1);

      // Subtle keyboard index tag (1-4)
      ctx.fillStyle = pole.submerged ? "rgba(125, 211, 252, 0.9)" : "rgba(230, 244, 247, 0.7)";
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.fillText(pole.submerged ? `${i + 1} ~` : String(i + 1), pole.x, pole.y - coreR - 9);

      // Submerged lever water ring indicator
      if (pole.submerged) {
        ctx.strokeStyle = "rgba(125, 211, 252, 0.65)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(pole.x, pole.y, coreR + 8 + Math.sin(time * 4 + i) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  drawObstacles(ctx, obstacles) {
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      ctx.fillStyle = "rgba(44, 64, 74, 0.94)";
      ctx.strokeStyle = "rgba(150, 200, 210, 0.42)";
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

    // Dangerous overflow warning banner during crest tide
    if (tidePhase === "crest") {
      ctx.fillStyle = `rgba(254, 240, 138, ${0.65 + Math.sin(time * 8) * 0.25})`;
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("⚠ OVERFLOW SURGE ACTIVE", width - 22, Math.max(88, surfaceY - 12));
    }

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

    // Directional mover arrow pointing along current velocity
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 10) {
      const angle = Math.atan2(player.vy, player.vx);
      const ax = player.x + Math.cos(angle) * (player.r + 9);
      const ay = player.y + Math.sin(angle) * (player.r + 9);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(angle);
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

window.MonsoonRenderer = MonsoonRenderer;
