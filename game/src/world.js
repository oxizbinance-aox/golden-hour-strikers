// Golden Hour Strikers — the match itself: state, ball physics, players, AI,
// goals, the clock and the stats. No rendering here; render.js paints this state.
import {
  AI_SPEED, BALL_FRICTION, BALL_R, BALL_WALL_BOUNCE, CHARGE_SECONDS,
  DRIBBLE_SPEED, GK_SPEED, GOAL_BANNER_SECONDS, GOAL_DEPTH, GOAL_MOUTH,
  MATCH_SECONDS, PASS_SPEED, PITCH_H, PITCH_W, PLAYER_R, PLAYER_SPEED,
  SHOT_MAX_SPEED, SHOT_MIN_SPEED, SQUADS, STEP, TEAMS,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_FULLTIME = 'fulltime';

export const EVENT_NONE = 0;
export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;
export const EVENT_KICK = 4;
export const EVENT_TACKLE = 8;

const GOAL_TOP = (PITCH_H - GOAL_MOUTH) / 2;
const GOAL_BOTTOM = (PITCH_H + GOAL_MOUTH) / 2;

function makePlayer(teamKey, spec) {
  return {
    team: teamKey,
    num: spec.num,
    name: spec.name,
    role: spec.role,
    homeX: spec.home[0],
    homeY: spec.home[1],
    x: spec.home[0],
    y: spec.home[1],
    vx: 0,
    vy: 0,
    faceX: teamKey === 'crimson' ? 1 : -1,
    faceY: 0,
    runPhase: Math.random() * 6.28,
    moving: false,
    tackleTimer: 0,
  };
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    screen: SCREEN_TITLE,
    players: [],
    ball: { x: PITCH_W / 2, y: PITCH_H / 2, vx: 0, vy: 0, trail: [] },
    carrier: null, // the player currently dribbling the ball, or null
    lastTouch: 'crimson',
    score: { crimson: 0, navy: 0 },
    clock: MATCH_SECONDS,
    bannerTimer: 0,
    bannerTeam: null,
    bannerScorer: null,
    goalFlash: 0,
    crowdExcite: 0,
    netBulge: 0, // 0..1, which goal net is bulging (side: 'left' | 'right')
    netSide: null,
    diveTarget: null, // the keeper's one guess per shot: { goalX, y }
    graceTimer: 0, // seconds after a kickoff during which Navy holds off
    lastShooter: null, // the player who last shot/passed, skipped by blocks
    releaseTimer: 0,
    controlled: null, // the crimson player the human drives
    charge: 0, // 0..1 shot charge while Space is held
    charging: false,
    shootCooldown: 0,
    stats: {
      shots: { crimson: 0, navy: 0 },
      possession: { crimson: 0, navy: 0 }, // seconds of last-touch time
      tackles: { crimson: 0, navy: 0 },
    },
    time: 0,
    seed: random,
  };

  function resetPositions(kickoffTeam) {
    state.players = [];
    for (const key of ['crimson', 'navy']) {
      for (const spec of SQUADS[key]) state.players.push(makePlayer(key, spec));
    }
    // Kickoff: the kicking team's forward stands on the ball at the centre spot.
    for (const p of state.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
    }
    const fw = state.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
    fw.x = PITCH_W / 2 - (kickoffTeam === 'crimson' ? 16 : -16);
    fw.y = PITCH_H / 2;
    state.ball.x = PITCH_W / 2;
    state.ball.y = PITCH_H / 2;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.trail = [];
    state.carrier = null;
    state.lastShooter = null;
    state.releaseTimer = 0;
    state.diveTarget = null;
    state.charge = 0;
    state.charging = false;
    state.controlled = state.players.find((p) => p.team === 'crimson' && p.role === 'MF');
    state.graceTimer = 2.5; // kickoff grace: Navy holds its shape, no early press
  }

  function reset() {
    state.score = { crimson: 0, navy: 0 };
    state.clock = MATCH_SECONDS;
    state.bannerTimer = 0;
    state.bannerTeam = null;
    state.bannerScorer = null;
    state.goalFlash = 0;
    state.crowdExcite = 0;
    state.netBulge = 0;
    state.netSide = null;
    state.stats = {
      shots: { crimson: 0, navy: 0 },
      possession: { crimson: 0, navy: 0 },
      tackles: { crimson: 0, navy: 0 },
    };
    state.time = 0;
    resetPositions('crimson');
    state.screen = SCREEN_TITLE;
  }

  function startMatch() {
    reset();
    state.screen = SCREEN_PLAY;
    return EVENT_NONE;
  }

  function nearestTo(team, x, y, exclude) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== team || p === exclude) continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function goalCentreY() { return PITCH_H / 2; }

  function shoot(player, power, aimY) {
    const team = TEAMS[player.team];
    const gx = team.attackX;
    // Shots are not laser-guided: a rushed shot sprays wide, a charged shot is
    // truer. AI shooters spray more, so most long shots miss or get saved.
    const human = player.team === 'crimson' && player === state.controlled;
    const spread = human ? (1 - power) * 90 + 15 : 70 + random() * 50;
    const gy = aimY !== undefined ? aimY : goalCentreY() + (random() - 0.5) * spread * 2;
    const dx = gx - state.ball.x;
    const dy = gy - state.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = SHOT_MIN_SPEED + (SHOT_MAX_SPEED - SHOT_MIN_SPEED) * power;
    state.ball.vx = (dx / len) * speed;
    state.ball.vy = (dy / len) * speed;
    state.carrier = null;
    state.lastShooter = player;
    state.releaseTimer = 0.3;
    // The defending keeper's dive is picked ONCE per shot, not re-rolled
    // every step: a single guess per shot, so each shot is genuinely its
    // own contest instead of the same stream deciding every shot the same way.
    const tHit = (gx - state.ball.x) / (state.ball.vx || 1);
    const projY = state.ball.y + state.ball.vy * Math.max(0, tHit);
    state.diveTarget = {
      goalX: gx,
      y: Math.max(GOAL_TOP - 10, Math.min(GOAL_BOTTOM + 10, projY + (random() - 0.5) * 36)),
    };
    state.stats.shots[player.team] += 1;
    state.shootCooldown = 0.45;
    return EVENT_KICK;
  }

  function passBall(player, safe) {
    // Best teammate: roughly ahead of where the carrier faces, not the keeper.
    // A safe pass (used when pressed) instead favours the teammate with the
    // fewest opponents nearby — keep the ball, don't force it forward.
    let best = null;
    let bestScore = -Infinity;
    for (const mate of state.players) {
      if (mate.team !== player.team || mate === player || mate.role === 'GK') continue;
      const dx = mate.x - player.x;
      const dy = mate.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      const ahead = (dx * player.faceX + dy * player.faceY) / d;
      let foesNear = 0;
      if (safe) {
        for (const foe of state.players) {
          if (foe.team !== player.team && dist(foe.x, foe.y, mate.x, mate.y) < 70) foesNear += 1;
        }
      }
      const score = (safe ? ahead * 0.5 : ahead * 2) - d / 500 + (mate.role === 'FW' ? 0.35 : 0)
        + (player.role === 'GK' && mate.role === 'DF' ? 1.2 : 0) // keepers play out to a full-back, never through the middle where the press sits
        - foesNear * 0.6;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    if (!best) return EVENT_NONE;
    const dx = best.x - state.ball.x;
    const dy = best.y - state.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const lead = 0.18;
    const tx = best.x + best.vx * lead;
    const ty = best.y + best.vy * lead;
    const tdx = tx - state.ball.x;
    const tdy = ty - state.ball.y;
    const tlen = Math.hypot(tdx, tdy) || 1;
    state.ball.vx = (tdx / tlen) * PASS_SPEED;
    state.ball.vy = (tdy / tlen) * PASS_SPEED;
    state.carrier = null;
    state.lastShooter = player;
    state.releaseTimer = 0.3;
    state.controlled = best;
    return EVENT_KICK;
  }

  function scoreGoal(teamKey, scorer) {
    state.score[teamKey] += 1;
    state.bannerTeam = teamKey;
    state.bannerScorer = scorer;
    state.bannerTimer = GOAL_BANNER_SECONDS;
    state.screen = SCREEN_GOAL;
    state.goalFlash = 1;
    state.crowdExcite = 1;
    state.netSide = teamKey === 'crimson' ? 'right' : 'left';
    state.netBulge = 1;
    state.diveTarget = null;
    state.carrier = null;
    state.ball.vx = 0;
    state.ball.vy = 0;
    return EVENT_GOAL;
  }

  function checkGoal() {
    const b = state.ball;
    if (b.x < -GOAL_DEPTH && b.y > GOAL_TOP && b.y < GOAL_BOTTOM) {
      return scoreGoal('navy', state.players.find((p) => p.team === 'navy' && p.role === 'FW'));
    }
    if (b.x > PITCH_W + GOAL_DEPTH && b.y > GOAL_TOP && b.y < GOAL_BOTTOM) {
      const scorer = state.lastTouch === 'crimson'
        ? state.players.find((p) => p.team === 'crimson' && p.role === 'FW')
        : null;
      return scoreGoal('crimson', scorer || state.controlled);
    }
    return EVENT_NONE;
  }

  function movePlayer(p, mx, my, speed, dt) {
    const len = Math.hypot(mx, my);
    if (len > 0.01) {
      const nx = mx / len;
      const ny = my / len;
      p.x += nx * speed * dt;
      p.y += ny * speed * dt;
      p.faceX = nx;
      p.faceY = ny;
      p.moving = true;
      p.runPhase += dt * 11;
    } else {
      p.moving = false;
    }
    p.x = Math.max(PLAYER_R, Math.min(PITCH_W - PLAYER_R, p.x));
    p.y = Math.max(PLAYER_R, Math.min(PITCH_H - PLAYER_R, p.y));
  }

  function homeTarget(p, shiftX) {
    // Formation holds, but the whole team leans toward the ball.
    const lean = (state.ball.x - PITCH_W / 2) * 0.22;
    const hx = p.homeX + (p.team === 'crimson' ? lean : -lean) + (shiftX || 0);
    return { x: Math.max(40, Math.min(PITCH_W - 40, hx)), y: p.homeY };
  }

  function aiMove(p, dt) {
    const b = state.ball;
    const team = TEAMS[p.team];
    const attacking = state.lastTouch === p.team;
    const goalX = team.defendX;
    const goalY = PITCH_H / 2;

    if (p.role === 'GK') {
      if (state.carrier === p) {
        // A keeper who gathers a loose ball distributes it up-field at once.
        passBall(p);
        return;
      }
      // A keeper holds a central spot and leans with the ball; he only dives
      // once a shot is actually flying at his goal, at its projected crossing
      // point — and a heartbeat late, because a shot wrong-foots a keeper.
      // (Tracking the ball's y perfectly while it is dribbled made every
      // on-target shot a routine catch: 70 shots, 0 goals.)
      const gx = goalX === 0 ? 34 : PITCH_W - 34;
      const towardGoal = (goalX === 0 ? -b.vx : b.vx) > 320;
      const close = Math.abs(b.x - goalX) < 420;
      const dive = state.diveTarget && state.diveTarget.goalX === goalX;
      if (towardGoal && close && dive && state.releaseTimer <= 0.12) {
        movePlayer(p, gx - p.x, state.diveTarget.y - p.y, GK_SPEED * 1.6, dt);
      } else if (towardGoal && close) {
        // Reaction beat: the shot is out, the keeper has not moved yet.
        p.moving = false;
      } else {
        const leanY = PITCH_H / 2 + (b.y - PITCH_H / 2) * 0.3;
        const targetY = Math.max(GOAL_TOP - 20, Math.min(GOAL_BOTTOM + 20, leanY));
        const dx = gx - p.x;
        const dy = targetY - p.y;
        if (Math.hypot(dx, dy) > 6) movePlayer(p, dx, dy, GK_SPEED * 0.7, dt);
        else p.moving = false;
      }
      return;
    }

    if (state.carrier === p) {
      // Dribble at the enemy goal; shoot when in range, pass when crowded.
      const gx = team.attackX;
      const dGoal = dist(p.x, p.y, gx, goalY);
      const presser = nearestTo(p.team === 'crimson' ? 'navy' : 'crimson', p.x, p.y);
      const pressed = presser && dist(presser.x, presser.y, p.x, p.y) < 46;
      if (dGoal < 240 && Math.abs(p.y - goalY) < 140) {
        shoot(p, 0.55 + random() * 0.3);
        return;
      }
      if (pressed && random() < 0.9) {
        passBall(p, true);
        return;
      }
      movePlayer(p, gx - p.x, goalY - p.y, AI_SPEED, dt);
      return;
    }

    if (state.carrier && state.carrier.team === p.team) {
      // Support run: push up-field into space ahead of the carrier.
      const c = state.carrier;
      const dir = p.team === 'crimson' ? 1 : -1;
      const tx = c.x + dir * 170;
      const ty = p.homeY + (c.y - PITCH_H / 2) * 0.35;
      movePlayer(p, tx - p.x, ty - p.y, AI_SPEED * 0.9, dt);
      return;
    }

    const ballFree = !state.carrier;
    const chaser = nearestTo(p.team, b.x, b.y);
    // During kickoff grace Navy holds its shape instead of pressing.
    if (state.graceTimer > 0 && p.team === 'navy' && p.role !== 'GK') {
      const home = homeTarget(p, 0);
      const dx = home.x - p.x;
      const dy = home.y - p.y;
      if (Math.hypot(dx, dy) > 12) movePlayer(p, dx, dy, AI_SPEED * 0.85, dt);
      else p.moving = false;
      return;
    }
    if ((ballFree || state.carrier.team !== p.team) && chaser === p) {
      // Closest player presses the ball, cutting across the carrier's path
      // instead of trailing behind them, and meeting a loose ball where it
      // will be, not where it was.
      const target = state.carrier && state.carrier.team !== p.team
        ? { x: b.x + state.carrier.faceX * 30, y: b.y + state.carrier.faceY * 30 }
        : { x: b.x + b.vx * 0.25, y: b.y + b.vy * 0.25 };
      movePlayer(p, target.x - p.x, target.y - p.y, AI_SPEED * 1.0, dt);
      return;
    }
    if (state.carrier && state.carrier.team !== p.team) {
      // Second-nearest marks the most dangerous opponent.
      const danger = nearestTo(p.team === 'crimson' ? 'navy' : 'crimson', team.attackX, goalY);
      if (danger && dist(p.x, p.y, danger.x, danger.y) < 260) {
        movePlayer(p, danger.x - p.x + 20, danger.y - p.y, AI_SPEED * 0.95, dt);
        return;
      }
    }
    // Otherwise hold formation.
    const home = homeTarget(p, attacking ? (p.team === 'crimson' ? 60 : -60) : 0);
    const dx = home.x - p.x;
    const dy = home.y - p.y;
    if (Math.hypot(dx, dy) > 12) movePlayer(p, dx, dy, AI_SPEED * 0.85, dt);
    else p.moving = false;
  }

  // One fixed step. `input` drives the controlled crimson player:
  // { mx, my, shootHeld, shootReleased, passPressed, switchPressed }.
  // Returns an event bitmask for sounds.
  function step(dt, input) {
    let events = EVENT_NONE;
    state.time += dt;
    state.graceTimer = Math.max(0, state.graceTimer - dt);
    state.releaseTimer = Math.max(0, state.releaseTimer - dt);
    state.goalFlash = Math.max(0, state.goalFlash - dt * 0.7);
    state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.25);
    state.netBulge = Math.max(0, state.netBulge - dt * 0.5);
    state.shootCooldown = Math.max(0, state.shootCooldown - dt);

    if (state.screen === SCREEN_GOAL) {
      state.bannerTimer -= dt;
      // Players jog back toward their spots during the celebration.
      for (const p of state.players) {
        const home = homeTarget(p, 0);
        const dx = home.x - p.x;
        const dy = home.y - p.y;
        if (Math.hypot(dx, dy) > 14) movePlayer(p, dx, dy, AI_SPEED * 0.6, dt);
      }
      if (state.bannerTimer <= 0) {
        const conceding = state.bannerTeam === 'crimson' ? 'navy' : 'crimson';
        resetPositions(conceding);
        state.screen = SCREEN_PLAY;
      }
      return events;
    }

    if (state.screen !== SCREEN_PLAY) {
      // Title screen: a gentle attract mode — players sway in formation.
      for (const p of state.players) {
        p.runPhase += dt * 2;
        p.y = p.homeY + Math.sin(p.runPhase) * 2;
      }
      state.ball.x = PITCH_W / 2 + Math.sin(state.time * 0.8) * 4;
      return events;
    }

    // Clock runs only while the ball is in play.
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.screen = SCREEN_FULLTIME;
      return EVENT_FULLTIME;
    }

    // ---- controlled player (human) ----
    const ctrl = state.controlled;
    if (ctrl && state.carrier !== ctrl) {
      // Auto-switch control to the crimson player nearest a loose ball.
      if (!state.carrier && state.lastTouch === 'navy') {
        const near = nearestTo('crimson', state.ball.x, state.ball.y);
        if (near && near.role !== 'GK') state.controlled = near;
      }
    }
    const active = state.controlled;
    if (active) {
      const carrying = state.carrier === active;
      const speed = PLAYER_SPEED * (carrying ? DRIBBLE_SPEED : 1);
      movePlayer(active, input.mx, input.my, speed, dt);
      if (input.shootReleased && carrying && state.shootCooldown <= 0) {
        const aimY = input.my < -0.3 ? PITCH_H / 2 - 95 : input.my > 0.3 ? PITCH_H / 2 + 95 : undefined;
        events |= shoot(active, Math.max(0.25, state.charge), aimY);
        state.charge = 0;
        state.charging = false;
      } else if (input.shootHeld && carrying && state.shootCooldown <= 0) {
        state.charging = true;
        state.charge = Math.min(1, state.charge + dt / CHARGE_SECONDS);
      } else {
        state.charging = false;
        state.charge = 0;
      }
      if (input.passPressed && carrying) {
        events |= passBall(active);
      } else if (input.switchPressed && !carrying) {
        const near = nearestTo('crimson', state.ball.x, state.ball.y, active);
        if (near && near.role !== 'GK') state.controlled = near;
      }
    }

    // ---- everyone else: AI ----
    for (const p of state.players) {
      if (p === state.controlled) continue;
      aiMove(p, dt);
    }

    // ---- ball ----
    const b = state.ball;
    if (state.carrier) {
      const c = state.carrier;
      b.x = c.x + c.faceX * (PLAYER_R + BALL_R + 1);
      b.y = c.y + c.faceY * (PLAYER_R + BALL_R + 1);
      b.vx = 0;
      b.vy = 0;
      state.stats.possession[c.team] += dt;
      // Tackle: an opponent glued to the carrier can poke it loose.
      const foe = nearestTo(c.team === 'crimson' ? 'navy' : 'crimson', c.x, c.y);
      if (foe && dist(foe.x, foe.y, c.x, c.y) < PLAYER_R + 6) {
        foe.tackleTimer += dt;
        // A human tackle lands fast; an AI tackle needs a longer hold, so
        // the AI keeps the ball long enough to build an attack.
        const need = foe === state.controlled ? 0.35 : 0.55;
        if (foe.tackleTimer > need) {
          foe.tackleTimer = 0;
          const a = random() * Math.PI * 2;
          b.vx = Math.cos(a) * 260;
          b.vy = Math.sin(a) * 260;
          b.x = c.x + Math.cos(a) * (PLAYER_R + BALL_R + 2);
          b.y = c.y + Math.sin(a) * (PLAYER_R + BALL_R + 2);
          state.carrier = null;
          state.lastTouch = foe.team;
          state.stats.tackles[foe.team] += 1;
          events |= EVENT_TACKLE;
        }
      } else if (foe) {
        foe.tackleTimer = Math.max(0, foe.tackleTimer - dt * 2);
      }
    } else {
      // No carrier: the ball is loose or flying, but possession still belongs
      // to the team that last touched it until the other team takes it.
      state.stats.possession[state.lastTouch] += dt;
      const prevX = b.x;
      const prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const damp = Math.exp(-BALL_FRICTION * dt);
      b.vx *= damp;
      b.vy *= damp;
      if (Math.hypot(b.vx, b.vy) < 12) { b.vx = 0; b.vy = 0; }
      // Fast balls are stopped by whoever they fly through: a keeper catches,
      // a teammate takes a pass cleanly, an opponent deflects the shot. The
      // check is swept along the ball's path, so a 900 px/s shot cannot
      // teleport through the keeper standing on its line. For a quarter of a
      // second after release every player is skipped: a shot leaves the foot
      // before the defender who was tackling the shooter can react to it —
      // otherwise that defender, standing in the shooting lane, deflects
      // every shot and the deflection, not the shot, decides the goal.
      const ballSpeed = Math.hypot(b.vx, b.vy);
      if (ballSpeed >= 300 && state.releaseTimer <= 0.05) {
        for (const p of state.players) {
          const reach = p.role === 'GK' ? PLAYER_R + BALL_R - 4 : PLAYER_R + BALL_R - 9;
          const segX = b.x - prevX;
          const segY = b.y - prevY;
          const segLen2 = segX * segX + segY * segY || 1;
          let t = ((p.x - prevX) * segX + (p.y - prevY) * segY) / segLen2;
          t = Math.max(0, Math.min(1, t));
          const cx = prevX + segX * t;
          const cy = prevY + segY * t;
          if (dist(p.x, p.y, cx, cy) < reach) {
            if (p.role === 'GK' || p.team === state.lastTouch) {
              // Keeper catch, or a teammate gathering a pass.
              state.carrier = p;
              state.lastTouch = p.team;
              state.diveTarget = null;
              b.x = p.x + p.faceX * (PLAYER_R + BALL_R + 1);
              b.y = p.y + p.faceY * (PLAYER_R + BALL_R + 1);
              b.vx = 0;
              b.vy = 0;
              b.trail = [];
            } else {
              // Deflection off a defender: the shot dies on the block.
              const nx = (b.x - p.x) / (dist(p.x, p.y, b.x, b.y) || 1);
              const ny = (b.y - p.y) / (dist(p.x, p.y, b.x, b.y) || 1);
              const dot = b.vx * nx + b.vy * ny;
              b.vx = (b.vx - 2 * dot * nx) * 0.35;
              b.vy = (b.vy - 2 * dot * ny) * 0.35;
              b.x = p.x + nx * (PLAYER_R + BALL_R + 2);
              b.y = p.y + ny * (PLAYER_R + BALL_R + 2);
              state.lastTouch = p.team;
              state.diveTarget = null;
            }
            break;
          }
        }
      }
      // Walls bounce, except inside the goal mouths where the ball goes in.
      const inMouth = b.y > GOAL_TOP && b.y < GOAL_BOTTOM;
      if (b.y < BALL_R) { b.y = BALL_R; b.vy = Math.abs(b.vy) * BALL_WALL_BOUNCE; }
      if (b.y > PITCH_H - BALL_R) { b.y = PITCH_H - BALL_R; b.vy = -Math.abs(b.vy) * BALL_WALL_BOUNCE; }
      if (b.x < BALL_R && !inMouth) { b.x = BALL_R; b.vx = Math.abs(b.vx) * BALL_WALL_BOUNCE; }
      if (b.x > PITCH_W - BALL_R && !inMouth) { b.x = PITCH_W - BALL_R; b.vx = -Math.abs(b.vx) * BALL_WALL_BOUNCE; }
      // A player running onto a loose ball takes it.
      for (const p of state.players) {
        const d = dist(p.x, p.y, b.x, b.y);
        const speed = Math.hypot(b.vx, b.vy);
        if (d < PLAYER_R + BALL_R + 2 && speed < 300) {
          state.carrier = p;
          state.lastTouch = p.team;
          state.diveTarget = null;
          if (p.team === 'crimson' && p.role !== 'GK') state.controlled = p;
          break;
        }
      }
      const goalEvent = checkGoal();
      if (goalEvent) return goalEvent;
    }

    // Ball trail for the renderer's motion streak (only when the ball flies).
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 380) {
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 14) b.trail.shift();
    } else if (b.trail.length > 0) {
      b.trail.shift();
    }
    return events;
  }

  reset();

  return {
    state,
    reset,
    startMatch,
    step,
    SCREEN_TITLE,
    SCREEN_PLAY,
    SCREEN_GOAL,
    SCREEN_FULLTIME,
  };
}
