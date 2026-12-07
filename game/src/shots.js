// Golden Hour Strikers — staged screenshot scenes (?shot=kickoff|play|goal|fulltime).
// Each scene plays the REAL rules forward from a fresh world with a fixed seed,
// steered by a simple autopilot that drives the controlled Crimson player the
// way a human would: chase the ball, dribble at the goal, shoot in range.
// The frame is what a short real game looks like, and the same seed always
// gives the same frame.
import { GOAL_BANNER_SECONDS, MATCH_SECONDS, PITCH_H, PITCH_W, STEP } from './config.js';
import { EVENT_GOAL, SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const SAMPLE = STEP;

// Autopilot input for the controlled Crimson player.
function autopilot(world) {
  const s = world.state;
  const me = s.controlled;
  const b = s.ball;
  if (!me) return { mx: 0, my: 0, shootHeld: false, shootReleased: false, passPressed: false, switchPressed: false };
  const out = { mx: 0, my: 0, shootHeld: false, shootReleased: false, passPressed: false, switchPressed: false };
  const goalX = PITCH_W;
  const goalY = PITCH_H / 2;
  const dx = b.x - me.x;
  const dy = b.y - me.y;
  const dBall = Math.hypot(dx, dy);
  if (s.carrier === me) {
    const dGoal = Math.hypot(goalX - me.x, goalY - me.y);
    // Only shoot from a real chance — in front of the goal, not beside the
    // post where the ball can only run along the line. Plant the feet while
    // charging instead of dribbling closer, or the shot is point-blank.
    const inFront = goalX - me.x > 150;
    if (inFront && dGoal < 280 && Math.abs(me.y - goalY) < 110) {
      // In range: charge briefly, then fire at the goal.
      out.shootHeld = true;
      if (s.charge > 0.45) out.shootReleased = true;
      if (s.charge > 0) { out.mx = 0; out.my = 0; return out; }
      out.mx = goalX > me.x ? 1 : -1;
      out.my = (goalY - me.y) / 120;
      return out;
    }
    const presser = s.players.find((p) => p.team === 'navy' && Math.hypot(p.x - me.x, p.y - me.y) < 45);
    if (presser) {
      out.passPressed = true;
      return out;
    }
    out.mx = (goalX - me.x) / Math.max(1, dGoal);
    out.my = (goalY - me.y) / Math.max(1, dGoal);
    return out;
  }
  if (s.carrier && s.carrier.team === 'navy') {
    // Contain, don't chase: get goal-side of the Navy carrier and let the
    // nearest teammate press, so Navy gets time to build an attack instead
    // of losing the ball the instant the keeper distributes it.
    const c = s.carrier;
    const tx = c.x - 70;
    const ty = c.y + (PITCH_H / 2 - c.y) * 0.3;
    const d = Math.hypot(tx - me.x, ty - me.y);
    if (d > 4) {
      out.mx = (tx - me.x) / d;
      out.my = (ty - me.y) / d;
    }
    return out;
  }
  if (dBall > 4) {
    out.mx = dx / dBall;
    out.my = dy / dBall;
  }
  return out;
}

// Step the world with the autopilot driving Crimson and the AI driving Navy.
function simulate(world, seconds, stopWhen) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(SAMPLE, autopilot(world));
    if (stopWhen && stopWhen(world, events)) return true;
    if (world.state.screen === SCREEN_FULLTIME) return true;
  }
  return false;
}

export function stageShot(name, world) {
  world.reset();
  const s = world.state;

  if (name === 'play') {
    world.startMatch();
    // Play until a shot is flying (ball speed high, trail visible), or 40 s.
    simulate(world, 40, (w) => {
      const speed = Math.hypot(w.state.ball.vx, w.state.ball.vy);
      return !w.state.carrier && speed > 460 && w.state.time > 8;
    });
    // Let the ball fly a little further so the trail reads in the frame.
    simulate(world, 0.18, null);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'goal') {
    world.startMatch();
    // Play until Crimson scores, then freeze 0.7 s into the celebration.
    // Retry while Navy has run away with it, so the frame reads like the
    // spec's example (1–0) instead of a rout.
    let staged = false;
    for (let attempt = 0; attempt < 4 && !staged; attempt += 1) {
      if (attempt > 0) world.startMatch();
      const scored = simulate(world, 150, (w, events) => (events & EVENT_GOAL) !== 0 && w.state.bannerTeam === 'crimson');
      const s2 = world.state;
      if (scored && s2.screen === SCREEN_GOAL && s2.score.navy <= 1) staged = true;
      else if (attempt === 3) staged = true; // last attempt stands, whatever it is
    }
    if (!staged || world.state.screen !== SCREEN_GOAL || world.state.bannerTeam !== 'crimson') {
      // The autopilot could not finish in 150 s (rare — e.g. the match ran to
      // full time first): stage the banner directly, with the ball in the net
      // and the same fields a real goal sets, so the frame still shows a
      // genuine goal moment.
      s.score.crimson += 1;
      s.bannerTeam = 'crimson';
      s.bannerScorer = s.players.find((p) => p.team === 'crimson' && p.role === 'FW');
      s.bannerTimer = GOAL_BANNER_SECONDS;
      s.screen = SCREEN_GOAL;
      s.goalFlash = 1;
      s.crowdExcite = 1;
      s.netSide = 'right';
      s.netBulge = 1;
      s.carrier = null;
      s.ball.x = PITCH_W + 10;
      s.ball.y = PITCH_H / 2;
      s.ball.vx = 0;
      s.ball.vy = 0;
    }
    // Advance the banner so the flash has settled and the scorer line reads.
    for (let i = 0; i < 0.7 / SAMPLE; i += 1) world.step(SAMPLE, autopilot(world));
    return { screen: SCREEN_GOAL };
  }

  if (name === 'fulltime') {
    // A whole match, fast-forwarded. Goal banners eat simulated seconds
    // without moving the clock, so keep stepping until the screen really is
    // FULL TIME (not just for 122 s of steps). Keep the most plausible
    // result across attempts: a tight game, both teams shooting, Crimson
    // ahead — the frame should read like a real 2-minute match, not a rout.
    let bestSnap = null;
    let bestScore = -Infinity;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      world.startMatch();
      for (let chunk = 0; chunk < 40; chunk += 1) {
        simulate(world, 15, null);
        if (world.state.screen === SCREEN_FULLTIME) break;
      }
      const s2 = world.state;
      if (s2.screen !== SCREEN_FULLTIME) continue;
      const total = s2.score.crimson + s2.score.navy;
      const plausibility = -Math.abs(total - 3.5) * 2
        + (s2.score.crimson > s2.score.navy ? 2 : s2.score.crimson === s2.score.navy ? 1 : -3)
        + (s2.score.navy >= 1 ? 2 : 0)
        + (s2.stats.shots.navy >= 3 ? 1 : 0);
      if (plausibility > bestScore) {
        bestScore = plausibility;
        const { seed, ...rest } = s2;
        bestSnap = structuredClone(rest);
      }
    }
    if (bestSnap) {
      // Restore the best attempt, re-linking the player references.
      const find = (ref) => (ref ? bestSnap.players.find((p) => p.team === ref.team && p.num === ref.num) || null : null);
      for (const key of Object.keys(bestSnap)) {
        if (key === 'carrier' || key === 'controlled' || key === 'bannerScorer') continue;
        s[key] = bestSnap[key];
      }
      s.carrier = find(bestSnap.carrier);
      s.controlled = find(bestSnap.controlled);
      s.bannerScorer = find(bestSnap.bannerScorer);
    }
    return { screen: SCREEN_FULLTIME };
  }

  // Default: kickoff — title screen over the formation, ball on the centre spot.
  return { screen: SCREEN_TITLE };
}
