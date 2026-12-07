// Golden Hour Strikers — boot and the one loop. Input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is there.
// Screens: title, play, goal banner, full-time. Space / click starts and
// restarts; P pauses; M mutes.
//
// ?seed=N fixes the random pattern. ?shot=kickoff|play|goal|fulltime stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FULLTIME, EVENT_GOAL, EVENT_KICK, EVENT_TACKLE } from './world.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(message) {
  status.textContent = message;
}

function inside(rect, x, y) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, { muted: false, paused: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let paused = false;
  let accumulator = 0;
  let last = performance.now();

  const input = createInput(canvas, {
    onUnlockAudio: () => audio.unlock(),
    onMute: () => {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    },
    onPause: () => {
      if (screen === SCREEN_PLAY) {
        paused = !paused;
        announce(paused ? 'Paused.' : 'Playing.');
      }
    },
    onConfirm: () => {
      audio.unlock();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_FULLTIME) startGame();
    },
  });

  function startGame() {
    world.startMatch();
    screen = SCREEN_PLAY;
    paused = false;
    audio.whistle(false);
    announce('Playing. Crimson versus Navy, two minutes.');
  }

  function handleEvents(events) {
    if (events & EVENT_GOAL) {
      audio.cheer();
      audio.whistle(false);
      screen = SCREEN_GOAL;
      const s = world.state;
      announce(`Goal! ${s.bannerScorer ? s.bannerScorer.name : ''} scores. Crimson ${s.score.crimson}, Navy ${s.score.navy}.`);
    }
    if (events & EVENT_FULLTIME) {
      screen = SCREEN_FULLTIME;
      audio.whistle(true);
      const s = world.state;
      announce(`Full time. Crimson ${s.score.crimson}, Navy ${s.score.navy}.`);
    }
    if (events & EVENT_KICK) audio.kick(0.6);
    if (events & EVENT_TACKLE) audio.bounce();
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    const b = renderer.buttons;
    if (inside(b.mute, click.x, click.y)) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
      return;
    }
    if (screen === SCREEN_TITLE && inside(b.kickoff, click.x, click.y)) startGame();
    else if (screen === SCREEN_FULLTIME && inside(b.restart, click.x, click.y)) startGame();
    else if (screen === SCREEN_TITLE) startGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClick();
    const inputState = input.read();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_GOAL || screen === SCREEN_FULLTIME) {
      if (!paused) {
        while (accumulator >= STEP) {
          const events = world.step(STEP, inputState);
          handleEvents(events);
          screen = world.state.screen;
          accumulator -= STEP;
          if (screen === SCREEN_TITLE) break;
        }
      } else {
        accumulator = 0;
      }
    }
    renderer.draw(world.state, { muted: audio.muted, paused });
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Golden Hour Strikers. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
