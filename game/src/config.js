// Golden Hour Strikers — shared constants: canvas, pitch, teams, timing.
// Every number here is a design decision of this game, not a copy of any other game.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// HUD bar across the top of the screen.
export const HUD_H = 64;

// The pitch sits inside the crowd stands; all pitch math is in pitch-local
// coordinates (0..PITCH_W, 0..PITCH_H) and translated when drawn.
export const PITCH_X = 96;
export const PITCH_Y = 108;
export const PITCH_W = 1088;
export const PITCH_H = 544;
export const GOAL_MOUTH = 150; // goal mouth height, centred on the halfway line
export const GOAL_DEPTH = 26; // how deep the net sits behind the goal line

// Match length: a 2-minute match, clock counts 2:00 down to 0:00.
export const MATCH_SECONDS = 120;
export const GOAL_BANNER_SECONDS = 2.6;

export const STEP = 1 / 60;

// Colours — deep green pitch, warm gold light, crimson vs navy kits.
export const COLORS = {
  pitchA: '#1f7a3d',
  pitchB: '#2ea44f',
  chalk: '#f4fbf4',
  gold: '#ffd166',
  goldDeep: '#f4a259',
  crimson: '#e63946',
  crimsonDark: '#9d1c26',
  navy: '#1d3557',
  navyDark: '#12233d',
  skin: '#e8b98a',
  skinDark: '#c98d5f',
  ballWhite: '#f8f8f2',
  hud: '#101820',
  hudGlass: 'rgba(12, 20, 28, 0.88)',
  boardGreen: '#0f5132',
  boardGold: '#ffd166',
};

// Teams. Crimson attacks the right-hand goal, Navy attacks the left-hand goal.
export const TEAMS = {
  crimson: {
    name: 'CRIMSON',
    short: 'CRI',
    kit: COLORS.crimson,
    kitDark: COLORS.crimsonDark,
    attackX: PITCH_W, // goal they shoot at (right)
    defendX: 0,
  },
  navy: {
    name: 'NAVY',
    short: 'NAV',
    kit: COLORS.navy,
    kitDark: COLORS.navyDark,
    attackX: 0, // goal they shoot at (left)
    defendX: PITCH_W,
  },
};

// Squad: number, name, role, home position (pitch-local). 5v5: GK + 2 DF + MF + FW.
export const SQUADS = {
  crimson: [
    { num: 1, name: 'Adi', role: 'GK', home: [42, 272] },
    { num: 4, name: 'Bima', role: 'DF', home: [285, 148] },
    { num: 5, name: 'Cakra', role: 'DF', home: [285, 396] },
    { num: 8, name: 'Dewa', role: 'MF', home: [520, 272] },
    { num: 9, name: 'Eko', role: 'FW', home: [745, 272] },
  ],
  navy: [
    { num: 1, name: 'Fajar', role: 'GK', home: [1046, 272] },
    { num: 3, name: 'Guntur', role: 'DF', home: [803, 148] },
    { num: 4, name: 'Hadi', role: 'DF', home: [803, 396] },
    { num: 7, name: 'Irfan', role: 'MF', home: [568, 272] },
    { num: 10, name: 'Jaya', role: 'FW', home: [343, 272] },
  ],
};

export const PLAYER_R = 13;
export const BALL_R = 7;
export const PLAYER_SPEED = 232; // px/s for the controlled player
export const AI_SPEED = 205;
export const GK_SPEED = 250;
export const DRIBBLE_SPEED = 0.92; // carrying the ball is slightly slower
export const BALL_FRICTION = 1.15; // exponential damping per second
export const BALL_WALL_BOUNCE = 0.55;
export const SHOT_MIN_SPEED = 470;
export const SHOT_MAX_SPEED = 940;
export const PASS_SPEED = 430;
export const CHARGE_SECONDS = 0.8; // hold Space this long for a full-power shot

// Ad-board slogans around the pitch — original lines, no real brands.
export const BOARDS = [
  'CHECK FIRST',
  'GOLDEN HOUR FC',
  'PLAY BRAVE',
  'GOLDEN HOUR STRIKERS',
  'NO SHORTCUTS',
  'CHECK FIRST',
  'GOLDEN HOUR FC',
  'PLAY BRAVE',
];
