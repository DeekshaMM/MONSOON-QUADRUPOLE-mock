// Physics engine for Monsoon Quadrupole
const Physics = {
  // Compute net force on player from all quadrupole poles
  computeQuadrupoleForce(player, poles) {
    let fx = 0;
    let fy = 0;
    const softening = 2200; // prevents infinite slingshot at pole center
    const maxForce = 560;

    for (let i = 0; i < poles.length; i++) {
      const pole = poles[i];
      const dx = pole.x - player.x;
      const dy = pole.y - player.y;
      const distSq = dx * dx + dy * dy;
      const dist = Math.sqrt(distSq) || 1;

      if (dist > pole.radius * 2.6) continue;

      // Like charges repel (-1), opposite charges attract (+1)
      const sign = player.polarity * pole.polarity > 0 ? -1 : 1;
      const mag = (pole.strength * sign) / (distSq + softening);
      const clampedMag = Math.max(-maxForce, Math.min(maxForce, mag));

      fx += (dx / dist) * clampedMag;
      fy += (dy / dist) * clampedMag;
    }

    return { fx, fy };
  },

  stepPlayer(player, input, level, bounds, dt) {
    const thrust = 520;
    const drag = 0.965;
    const maxSpeed = 420;

    // Input acceleration
    let ax = input.x * thrust;
    let ay = input.y * thrust;

    // Monsoon wind drift
    ax += level.wind.x;
    ay += level.wind.y;

    // Quadrupole field forces
    const qForce = this.computeQuadrupoleForce(player, level.poles);
    ax += qForce.fx;
    ay += qForce.fy;

    player.vx += ax * dt;
    player.vy += ay * dt;

    // Apply frame-rate-adjusted drag
    const damp = Math.pow(drag, dt * 60);
    player.vx *= damp;
    player.vy *= damp;

    // Clamp max speed
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > maxSpeed) {
      player.vx = (player.vx / speed) * maxSpeed;
      player.vy = (player.vy / speed) * maxSpeed;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    let bounced = false;

    // Arena boundary collision
    const pad = player.r;
    if (player.x < pad) {
      player.x = pad;
      player.vx = Math.abs(player.vx) * 0.7;
      bounced = true;
    } else if (player.x > bounds.width - pad) {
      player.x = bounds.width - pad;
      player.vx = -Math.abs(player.vx) * 0.7;
      bounced = true;
    }

    if (player.y < pad) {
      player.y = pad;
      player.vy = Math.abs(player.vy) * 0.7;
      bounced = true;
    } else if (player.y > bounds.height - pad) {
      player.y = bounds.height - pad;
      player.vy = -Math.abs(player.vy) * 0.7;
      bounced = true;
    }

    // Rectangular obstacle collisions
    for (let i = 0; i < level.obstacles.length; i++) {
      const obs = level.obstacles[i];
      if (this.resolveCircleRect(player, obs)) {
        bounced = true;
      }
    }

    // Winding water channel flow & bottleneck restriction
    if (level.channels && level.channels.length > 0) {
      if (this.applyChannelPhysics(player, level.channels, dt)) {
        bounced = true;
      }
    }

    // Pole core solid bump
    for (let i = 0; i < level.poles.length; i++) {
      const pole = level.poles[i];
      const coreR = 18;
      if (this.resolveCircleStaticCircle(player, pole.x, pole.y, coreR)) {
        bounced = true;
      }
    }

    return { bounced, qForce };
  },

  resolveCircleRect(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= circle.r * circle.r) return false;

    const dist = Math.sqrt(distSq) || 0.001;
    const overlap = circle.r - dist;
    const nx = dx / dist;
    const ny = dy / dist;

    circle.x += nx * overlap;
    circle.y += ny * overlap;

    const dot = circle.vx * nx + circle.vy * ny;
    if (dot < 0) {
      circle.vx -= 1.65 * dot * nx;
      circle.vy -= 1.65 * dot * ny;
    }
    return true;
  },

  resolveCircleStaticCircle(circle, cx, cy, cr) {
    const dx = circle.x - cx;
    const dy = circle.y - cy;
    const minDist = circle.r + cr;
    const distSq = dx * dx + dy * dy;

    if (distSq >= minDist * minDist) return false;

    const dist = Math.sqrt(distSq) || 0.001;
    const overlap = minDist - dist;
    const nx = dx / dist;
    const ny = dy / dist;

    circle.x += nx * overlap;
    circle.y += ny * overlap;

    const dot = circle.vx * nx + circle.vy * ny;
    if (dot < 0) {
      circle.vx -= 1.7 * dot * nx;
      circle.vy -= 1.7 * dot * ny;
    }
    return true;
  },

  circlesOverlap(ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    const r = ar + br;
    return dx * dx + dy * dy <= r * r;
  },

  // Electromagnetic focusing, defocusing, stability, and collector capture for moving ions
  stepIon(ion, level, pinchMode, bounds, dt) {
    const poles = level.poles || [];
    const cx = bounds.width * 0.5;
    const cy = bounds.height * 0.5;

    // 1. Quadrupole pole attraction / repulsion force
    const q = this.computeQuadrupoleForce(ion, poles);
    let ax = q.fx * 0.35;
    let ay = q.fy * 0.35;

    // 2. X-PINCH focuses vertically onto the horizontal beam axis;
    //    Z-PINCH focuses radially toward the central containment nexus.
    const isZ = pinchMode === "z-pinch";
    const dx = cx - ion.x;
    const dy = cy - ion.y;
    const dist = Math.hypot(dx, dy) || 1;
    const focusing = ion.polarity > 0 ? !isZ : isZ;

    if (focusing) {
      // Restoring focusing force toward the beam axis / center
      const k = isZ ? 0.52 : 0.42;
      ax += (isZ ? dx * k : 0);
      ay += dy * k;
      ion.stability = Math.min(1, (ion.stability ?? 0.6) + dt * 0.38);
      ion.focused = true;
    } else {
      // Gentle defocusing force pushing off-axis ions outward
      const k = 0.18;
      ay -= (dy / dist) * k * 140;
      ion.stability = Math.max(0.15, (ion.stability ?? 0.6) - dt * 0.25);
      ion.focused = false;
    }

    ion.vx += ax * dt;
    ion.vy += ay * dt;

    // Clamp ion speed for smooth, readable motion
    const mag = Math.hypot(ion.vx, ion.vy) || 1;
    const maxIonSpeed = 240;
    if (mag > maxIonSpeed) {
      ion.vx = (ion.vx / mag) * maxIonSpeed;
      ion.vy = (ion.vy / mag) * maxIonSpeed;
    }

    ion.x += ion.vx * dt;
    ion.y += ion.vy * dt;

    // 3. Collector capture check against the sanctuary vortex (goal)
    const captured =
      level.goal &&
      this.circlesOverlap(ion.x, ion.y, ion.r, level.goal.x, level.goal.y, level.goal.r + 4);

    return { captured, focused: ion.focused, stability: ion.stability };
  },

  // Evaluate a point on a quadratic Bézier water channel
  sampleChannelPoint(ch, t) {
    const mt = 1 - t;
    const x = mt * mt * ch.x1 + 2 * mt * t * ch.cx + t * t * ch.x2;
    const y = mt * mt * ch.y1 + 2 * mt * t * ch.cy + t * t * ch.y2;
    const tx = 2 * mt * (ch.cx - ch.x1) + 2 * t * (ch.x2 - ch.cx);
    const ty = 2 * mt * (ch.cy - ch.y1) + 2 * t * (ch.y2 - ch.cy);
    const tLen = Math.hypot(tx, ty) || 1;
    return { x, y, dx: tx / tLen, dy: ty / tLen };
  },

  // Smooth channel width factoring in any bottleneck restriction
  getChannelWidthAt(ch, t) {
    if (!ch.bottleneck) return ch.width;
    const d = Math.abs(t - ch.bottleneck.t);
    const influence = Math.max(0, 1 - d / 0.22);
    return ch.width - (ch.width - ch.bottleneck.width) * influence * influence;
  },

  // Apply curved water current inside channels and bottleneck damping
  applyChannelPhysics(entity, channels, dt) {
    let hitWall = false;
    const samples = 16;
    for (let c = 0; c < channels.length; c++) {
      const ch = channels[c];
      let bestDist = Infinity;
      let bestSample = null;
      let bestT = 0;

      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const pt = this.sampleChannelPoint(ch, t);
        const dist = Math.hypot(entity.x - pt.x, entity.y - pt.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestSample = pt;
          bestT = t;
        }
      }

      if (!bestSample) continue;
      const halfW = this.getChannelWidthAt(ch, bestT) * 0.5;
      if (bestDist <= halfW + entity.r) {
        // Gentle flowing water boost along channel tangent
        const flowSpeed = ch.bottleneck && Math.abs(bestT - ch.bottleneck.t) < 0.14 ? 85 : 52;
        entity.vx += bestSample.dx * flowSpeed * dt;
        entity.vy += bestSample.dy * flowSpeed * dt;

        // Bottleneck drag restriction when brushing the narrowed stone lip
        if (bestDist > halfW) {
          entity.vx *= Math.pow(0.92, dt * 60);
          entity.vy *= Math.pow(0.92, dt * 60);
          hitWall = true;
        }
      }
    }
    return hitWall;
  },
};

window.Physics = Physics;
