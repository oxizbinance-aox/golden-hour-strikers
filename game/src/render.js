// Golden Hour Strikers — rendering. Everything is drawn on one canvas:
// golden-hour pitch, crowd stands, goals with nets, round-shaded players,
// ball with a motion trail, the glass scoreboard HUD, and the title / goal /
// full-time screens. No images, no fonts to fetch: canvas shapes and text only.
import {
  BALL_R, BOARDS, CANVAS_H, CANVAS_W, COLORS, GOAL_DEPTH, GOAL_MOUTH,
  HUD_H, PITCH_H, PITCH_W, PITCH_X, PITCH_Y, PLAYER_R, TEAMS,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_FULLTIME = 'fulltime';

const GOAL_TOP = (PITCH_H - GOAL_MOUTH) / 2;
const GOAL_BOTTOM = (PITCH_H + GOAL_MOUTH) / 2;

// Deterministic crowd: the same faces in the stands every visit.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CROWD_COLORS = ['#ffd166', '#e63946', '#f4f1de', '#8ecae6', '#ffb703', '#ffffff', '#ef8354', '#90be6d'];

function buildCrowd() {
  const rnd = mulberry32(20261207);
  const dots = [];
  const bands = [
    { x0: 8, y0: 68, x1: 1272, y1: 100 }, // top stand
    { x0: 8, y0: 660, x1: 1272, y1: 700 }, // bottom stand
    { x0: 8, y0: 108, x1: 88, y1: 652 }, // left stand
    { x0: 1192, y0: 108, x1: 1272, y1: 652 }, // right stand
  ];
  for (const b of bands) {
    const area = (b.x1 - b.x0) * (b.y1 - b.y0);
    const count = Math.floor(area / 260);
    for (let i = 0; i < count; i += 1) {
      dots.push({
        x: b.x0 + rnd() * (b.x1 - b.x0),
        y: b.y0 + rnd() * (b.y1 - b.y0),
        r: 2.2 + rnd() * 2.4,
        color: CROWD_COLORS[Math.floor(rnd() * CROWD_COLORS.length)],
        phase: rnd() * 6.28,
        speed: 6 + rnd() * 5,
      });
    }
  }
  return dots;
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const crowd = buildCrowd();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = CANVAS_W * dpr;
  canvas.height = CANVAS_H * dpr;
  ctx.scale(dpr, dpr);

  // Button rectangles, in canvas pixels, refreshed every draw for click tests.
  const buttons = { mute: null, kickoff: null, restart: null };

  function drawStands(state) {
    ctx.fillStyle = '#0d1b12';
    ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
    // Stand tiers: a darker band with a lighter walkway line.
    ctx.fillStyle = '#14261a';
    ctx.fillRect(0, HUD_H, CANVAS_W, 40);
    ctx.fillRect(0, 656, CANVAS_W, 44);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.16)';
    ctx.fillRect(0, 102, CANVAS_W, 3);
    ctx.fillRect(0, 653, CANVAS_W, 3);
    // Crowd dots, bouncing when the crowd is excited (after a goal).
    const bounce = state.crowdExcite;
    for (const d of crowd) {
      const lift = bounce > 0 ? Math.abs(Math.sin(state.time * d.speed + d.phase)) * 7 * bounce : 0;
      ctx.fillStyle = d.color;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(d.x, d.y - lift, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBoards() {
    // Advertising boards ringing the pitch: dark green, gold lettering.
    const boards = [];
    for (let i = 0; i < 4; i += 1) {
      boards.push({ x: PITCH_X + (i * PITCH_W) / 4 + 8, y: PITCH_Y - 16, w: PITCH_W / 4 - 16, text: BOARDS[i] });
      boards.push({ x: PITCH_X + (i * PITCH_W) / 4 + 8, y: PITCH_Y + PITCH_H + 4, w: PITCH_W / 4 - 16, text: BOARDS[i + 4] });
    }
    ctx.font = '700 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const b of boards) {
      ctx.fillStyle = COLORS.boardGreen;
      roundRect(ctx, b.x, b.y, b.w, 12, 3);
      ctx.fill();
      ctx.fillStyle = COLORS.boardGold;
      ctx.fillText(b.text, b.x + b.w / 2, b.y + 6.5);
    }
  }

  function drawPitch() {
    // Mowing stripes, then chalk lines, then a warm golden-hour wash.
    const stripes = 8;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? COLORS.pitchA : COLORS.pitchB;
      ctx.fillRect(PITCH_X + (i * PITCH_W) / stripes, PITCH_Y, PITCH_W / stripes + 1, PITCH_H);
    }
    ctx.strokeStyle = COLORS.chalk;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.92;
    ctx.strokeRect(PITCH_X, PITCH_Y, PITCH_W, PITCH_H);
    // Halfway line + centre circle + spot.
    ctx.beginPath();
    ctx.moveTo(PITCH_X + PITCH_W / 2, PITCH_Y);
    ctx.lineTo(PITCH_X + PITCH_W / 2, PITCH_Y + PITCH_H);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH_X + PITCH_W / 2, PITCH_Y + PITCH_H / 2, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.chalk;
    ctx.beginPath();
    ctx.arc(PITCH_X + PITCH_W / 2, PITCH_Y + PITCH_H / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes, spots, corner arcs.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH_X : PITCH_X + PITCH_W;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x0, x0 + dir * 132), PITCH_Y + (PITCH_H - 280) / 2, 132, 280);
      ctx.strokeRect(Math.min(x0, x0 + dir * 58), PITCH_Y + (PITCH_H - 168) / 2, 58, 168);
      ctx.beginPath();
      ctx.arc(x0 + dir * 96, PITCH_Y + PITCH_H / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      const cx = side === 0 ? PITCH_X : PITCH_X + PITCH_W;
      const cyTop = PITCH_Y;
      const cyBot = PITCH_Y + PITCH_H;
      ctx.beginPath();
      ctx.arc(cx, cyTop, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cyBot, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Golden-hour wash: warm light from the top, vignette at the edges.
    const wash = ctx.createLinearGradient(0, PITCH_Y, 0, PITCH_Y + PITCH_H);
    wash.addColorStop(0, 'rgba(255, 209, 102, 0.14)');
    wash.addColorStop(0.55, 'rgba(255, 209, 102, 0.03)');
    wash.addColorStop(1, 'rgba(10, 20, 40, 0.12)');
    ctx.fillStyle = wash;
    ctx.fillRect(PITCH_X, PITCH_Y, PITCH_W, PITCH_H);
    // Floodlight glow in the corners.
    for (const [gx, gy] of [[PITCH_X, PITCH_Y], [PITCH_X + PITCH_W, PITCH_Y]]) {
      const glow = ctx.createRadialGradient(gx, gy, 10, gx, gy, 260);
      glow.addColorStop(0, 'rgba(255, 230, 160, 0.20)');
      glow.addColorStop(1, 'rgba(255, 230, 160, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(gx - 260, gy - 260, 520, 520);
    }
  }

  function drawGoal(side, state) {
    // side 'left' (Navy defends) or 'right' (Crimson defends). Posts + net mesh.
    const gx = side === 'left' ? PITCH_X : PITCH_X + PITCH_W;
    const dir = side === 'left' ? -1 : 1;
    const top = PITCH_Y + GOAL_TOP;
    const bottom = PITCH_Y + GOAL_BOTTOM;
    const bulge = state.netSide === side ? state.netBulge * 10 : 0;
    // Net: a mesh box behind the line.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    const nx0 = gx;
    const nx1 = gx + dir * (GOAL_DEPTH + bulge);
    ctx.beginPath();
    ctx.moveTo(nx0, top);
    ctx.lineTo(nx1, top - 6);
    ctx.lineTo(nx1, bottom + 6);
    ctx.lineTo(nx0, bottom);
    ctx.closePath();
    ctx.stroke();
    for (let i = 1; i < 5; i += 1) {
      const y = top + ((bottom - top) * i) / 5;
      ctx.beginPath();
      ctx.moveTo(nx0, y);
      ctx.lineTo(nx1, y + (i % 2 === 0 ? -3 : 3));
      ctx.stroke();
    }
    for (let i = 1; i < 3; i += 1) {
      const x = gx + dir * ((GOAL_DEPTH + bulge) * i) / 3;
      ctx.beginPath();
      ctx.moveTo(x, top - 2);
      ctx.lineTo(x, bottom + 2);
      ctx.stroke();
    }
    // Posts: thick white uprights with a crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx, bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx - 4, top);
    ctx.lineTo(gx + 4, top);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx - 4, bottom);
    ctx.lineTo(gx + 4, bottom);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  function drawPlayer(p, state) {
    const x = PITCH_X + p.x;
    const bob = p.moving ? Math.sin(p.runPhase) * 1.6 : Math.sin(p.runPhase) * 0.8;
    const y = PITCH_Y + p.y + bob * 0.4;
    const team = TEAMS[p.team];
    // Long soft shadow, stretched toward the evening sun (down-right).
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x + 7, PITCH_Y + p.y + 12, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player: gold ring + marker.
    if (state.controlled === p && state.screen === SCREEN_PLAY) {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, PLAYER_R + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath();
      ctx.moveTo(x, y - PLAYER_R - 14);
      ctx.lineTo(x - 5, y - PLAYER_R - 22);
      ctx.lineTo(x + 5, y - PLAYER_R - 22);
      ctx.closePath();
      ctx.fill();
    }
    // Body: round-shaded kit circle.
    const grad = ctx.createRadialGradient(x - 4, y - 5, 2, x, y, PLAYER_R + 2);
    grad.addColorStop(0, team.kit);
    grad.addColorStop(1, team.kitDark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    // Shorts: darker band across the lower body.
    ctx.fillStyle = team.kitDark;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER_R, Math.PI * 0.15, Math.PI * 0.85);
    ctx.closePath();
    ctx.fill();
    // Head: skin-tone circle above the body.
    ctx.fillStyle = COLORS.skin;
    ctx.beginPath();
    ctx.arc(x, y - 4, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Hair cap.
    ctx.fillStyle = p.team === 'crimson' ? '#2b1a12' : '#101418';
    ctx.beginPath();
    ctx.arc(x, y - 6, 6.5, Math.PI, Math.PI * 2);
    ctx.fill();
    // Direction tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + p.faceX * 6, y + p.faceY * 6);
    ctx.lineTo(x + p.faceX * 12, y + p.faceY * 12);
    ctx.stroke();
    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), x, y + 6);
    // Shot-charge bar above the controlled player.
    if (state.controlled === p && state.charging) {
      const w = 34;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, x - w / 2, y - PLAYER_R - 32, w, 6, 3);
      ctx.fill();
      ctx.fillStyle = state.charge > 0.75 ? '#ff5d5d' : COLORS.gold;
      roundRect(ctx, x - w / 2 + 1, y - PLAYER_R - 31, (w - 2) * state.charge, 4, 2);
      ctx.fill();
    }
  }

  function drawBall(state) {
    const b = state.ball;
    // Motion trail when the ball flies.
    if (b.trail.length > 1) {
      for (let i = 0; i < b.trail.length; i += 1) {
        const t = b.trail[i];
        const a = (i / b.trail.length) * 0.45;
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(PITCH_X + t.x, PITCH_Y + t.y, BALL_R * (0.4 + 0.6 * (i / b.trail.length)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const x = PITCH_X + b.x;
    const y = PITCH_Y + b.y;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 9, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createRadialGradient(x - 2, y - 3, 1, x, y, BALL_R + 1);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#d8d8ce');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22242a';
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 4, y + 3, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 4, y + 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHUD(state, muted) {
    ctx.fillStyle = COLORS.hudGlass;
    ctx.fillRect(0, 0, CANVAS_W, HUD_H);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(0, HUD_H - 3, CANVAS_W, 3);
    // Title, left.
    ctx.fillStyle = COLORS.gold;
    ctx.font = '800 22px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOLDEN HOUR', 20, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('STRIKERS', 20, 46);
    // Scoreboard, centre.
    const cx = CANVAS_W / 2;
    const cy = HUD_H / 2;
    ctx.font = '800 20px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.crimson;
    roundRect(ctx, cx - 218, cy - 21, 108, 42, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('CRIMSON', cx - 126, cy);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(state.score.crimson), cx - 88, cy + 1);
    ctx.fillText('–', cx, cy + 1);
    ctx.fillText(String(state.score.navy), cx + 88, cy + 1);
    ctx.fillStyle = '#2a4d7f';
    roundRect(ctx, cx + 110, cy - 21, 108, 42, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NAVY', cx + 126, cy);
    // Clock, monospace, right of the score.
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(fmtClock(state.clock), cx + 238, cy + 1);
    // Mute button, far right.
    const mb = { x: CANVAS_W - 108, y: 14, w: 88, h: 36 };
    buttons.mute = mb;
    ctx.fillStyle = muted ? '#5a2a2a' : '#1f3a2d';
    roundRect(ctx, mb.x, mb.y, mb.w, mb.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(muted ? 'MUTED' : 'SOUND ON', mb.x + mb.w / 2, mb.y + mb.h / 2 + 1);
    // Footer hint strip.
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / ARROWS move   ·   SPACE hold to shoot, release to fire   ·   X pass / switch   ·   M mute   ·   P pause', CANVAS_W / 2, 711);
  }

  function drawGoalBanner(state) {
    ctx.fillStyle = `rgba(0,0,0,${(state.goalFlash * 0.25).toFixed(2)})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const team = TEAMS[state.bannerTeam];
    const cx = CANVAS_W / 2;
    const cy = 300;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = team.kit;
    ctx.font = '900 92px Arial, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 6;
    ctx.fillText('GOAL!', cx, cy);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const scorer = state.bannerScorer;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px Arial, sans-serif';
    ctx.fillText(scorer ? `${scorer.name}  #${scorer.num}  scores for ${team.name}` : `${team.name} scores!`, cx, cy + 72);
    ctx.font = '800 34px Arial, sans-serif';
    ctx.fillText(`CRIMSON ${state.score.crimson}  –  ${state.score.navy} NAVY`, cx, cy + 118);
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(8, 16, 12, 0.55)';
    ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
    const cx = CANVAS_W / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.gold;
    ctx.font = '900 64px Arial, sans-serif';
    ctx.fillText('GOLDEN HOUR', cx, 210);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('STRIKERS', cx, 278);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('Five-a-side arcade soccer at sunset. You are Crimson — beat Navy before the clock runs out.', cx, 336);
    ctx.font = '15px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('WASD / ARROWS — move     SPACE — hold to charge, release to shoot     X — pass / switch player', cx, 392);
    ctx.fillText('M — mute     P — pause     Click the buttons, or just play with the keyboard.', cx, 418);
    const kb = { x: cx - 150, y: 448, w: 300, h: 56 };
    buttons.kickoff = kb;
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, kb.x, kb.y, kb.w, kb.h, 12);
    ctx.fill();
    ctx.fillStyle = '#1a1206';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('KICK OFF', cx, kb.y + kb.h / 2 + 1);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '13px Arial, sans-serif';
    ctx.fillText('or press SPACE', cx, kb.y + kb.h + 24);
  }

  function drawFullTime(state) {
    ctx.fillStyle = 'rgba(8, 16, 12, 0.78)';
    ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
    const cx = CANVAS_W / 2;
    const c = state.score.crimson;
    const n = state.score.navy;
    const result = c > n ? 'CRIMSON WIN!' : c < n ? 'NAVY WIN!' : 'IT\'S A DRAW';
    const resultColor = c > n ? COLORS.gold : c < n ? '#8ecae6' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px Arial, sans-serif';
    ctx.fillText('FULL TIME', cx, 190);
    ctx.fillStyle = resultColor;
    ctx.font = '800 30px Arial, sans-serif';
    ctx.fillText(result, cx, 248);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px Arial, sans-serif';
    ctx.fillText(`CRIMSON ${c}  –  ${n} NAVY`, cx, 312);
    // Final stats.
    const possC = state.stats.possession.crimson;
    const possN = state.stats.possession.navy;
    const possTotal = possC + possN;
    const possPct = possTotal > 0 ? Math.round((possC / possTotal) * 100) : 50;
    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(`Shots   CRIMSON ${state.stats.shots.crimson}  –  ${state.stats.shots.navy} NAVY`, cx, 372);
    ctx.fillText(`Possession   CRIMSON ${possPct}%  –  ${100 - possPct}% NAVY`, cx, 402);
    ctx.fillText(`Tackles   CRIMSON ${state.stats.tackles.crimson}  –  ${state.stats.tackles.navy} NAVY`, cx, 432);
    const rb = { x: cx - 150, y: 470, w: 300, h: 56 };
    buttons.restart = rb;
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, rb.x, rb.y, rb.w, rb.h, 12);
    ctx.fill();
    ctx.fillStyle = '#1a1206';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('PLAY AGAIN', cx, rb.y + rb.h / 2 + 1);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '13px Arial, sans-serif';
    ctx.fillText('or press SPACE', cx, rb.y + rb.h + 24);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 16, 12, 0.6)';
    ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2);
    ctx.font = '16px Arial, sans-serif';
    ctx.fillText('Press P to resume', CANVAS_W / 2, CANVAS_H / 2 + 44);
  }

  function draw(state, opts) {
    const muted = opts && opts.muted;
    const paused = opts && opts.paused;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#0d1b12';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    buttons.kickoff = null;
    buttons.restart = null;
    drawStands(state);
    drawPitch();
    drawGoal('left', state);
    drawGoal('right', state);
    drawBoards();
    // Players sorted by y so nearer ones draw over farther ones.
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) drawPlayer(p, state);
    drawBall(state);
    drawHUD(state, muted);
    if (state.screen === SCREEN_GOAL) drawGoalBanner(state);
    else if (state.screen === SCREEN_TITLE) drawTitle(state);
    else if (state.screen === SCREEN_FULLTIME) drawFullTime(state);
    if (paused && state.screen === SCREEN_PLAY) drawPaused();
  }

  return { draw, buttons };
}
