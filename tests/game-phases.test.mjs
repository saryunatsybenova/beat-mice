import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
const { GameState } = await vite.ssrLoadModule('/src/game/GameState.ts');
const { BALANCE } = await vite.ssrLoadModule('/src/game/settings.ts');

test('each phase starts once at its score threshold and uses its configured timing', () => {
  const state = new GameState();
  state.start();
  for (const [stage, threshold, interval, visible] of [
    [2, 10, 1100, 1000], [3, 50, 1100, 1000], [4, 120, 1100, 1000], [5, 200, 880, 1000],
    [6, 300, 748, 1000], [7, 450, 635.8, 900],
    [8, 650, 540.43, 855], [9, 800, 459.3655, 812.25], [10, 1000, 390.460675, 771.6375],
  ]) {
    state.score = threshold - 2;
    state.streak = 0;
    assert.equal(state.hit().enteredPhase, undefined);
    assert.equal(state.gameStage, stage - 1);
    assert.equal(state.score, threshold - 1);
    assert.equal(state.hit().enteredPhase, stage);
    assert.equal(state.score, threshold);
    assert.equal(state.phase, 'transition');
    assert.ok(Math.abs(state.spawnIntervalMs - interval) < 1e-9);
    assert.ok(Math.abs(state.mouseVisibleMs - visible) < 1e-9);
    assert.equal(state.finishPhaseTransition(), true);
    assert.equal(state.gameStage, stage);
    assert.equal(state.phase, 'playing');
  }
  assert.equal(state.hit().enteredPhase, undefined);
  assert.equal(state.spawnIntervalMs, BALANCE.phases[10].spawnIntervalMs);
  state.reset();
  assert.equal(state.gameStage, 1);
  assert.equal(state.spawnIntervalMs, 1_400);
});

test('a bonus reward can jump past phase 5 and pausing leaves the transition intact', () => {
  const state = new GameState();
  state.start();
  state.gameStage = 4;
  state.score = 194;
  state.streak = 5;
  state.activateCoinBonus();
  state.activateShield();
  const lives = state.lives;
  assert.deepEqual(state.hit(BALANCE.goldenHitPoints), { points: 20, coinBonus: 10, enteredPhase: 5 });
  state.pause();
  assert.equal(state.finishPhaseTransition(), false);
  state.resume();
  state.finishPhaseTransition();
  assert.equal(state.score, 214);
  assert.equal(state.lives, lives);
  assert.equal(state.scoreMultiplier, 2);
  assert.equal(state.streak, 6);
  assert.equal(state.hasShield, true);
});

test('a single reward selects the highest reached phase and only one transition', () => {
  const state = new GameState();
  state.start();
  assert.equal(state.hit(210).enteredPhase, 5);
  assert.equal(state.gameStage, 5);
  assert.equal(state.phase, 'transition');
  assert.equal(state.finishPhaseTransition(), true);
  assert.equal(state.phase, 'playing');
  assert.equal(state.score, 210);
});

test('299 to 450 applies phase 7 immediately and never reapplies its multipliers', () => {
  const state = new GameState();
  state.start();
  assert.equal(state.hit(299).enteredPhase, 5);
  state.finishPhaseTransition();
  assert.equal(state.hit(151).enteredPhase, 7);
  assert.equal(state.score, 450);
  assert.equal(state.spawnIntervalMs, 635.8);
  assert.equal(state.mouseVisibleMs, 900);
  assert.equal(state.finishPhaseTransition(), true);
  for (let i = 0; i < 10; i++) {
    assert.equal(state.hit().enteredPhase, undefined);
    assert.equal(state.spawnIntervalMs, 635.8);
  }
});

test('one award can jump across all three new thresholds', () => {
  const state = new GameState();
  state.start();
  assert.equal(state.hit(649).enteredPhase, 7);
  state.finishPhaseTransition();
  assert.equal(state.hit(351).enteredPhase, 10);
  assert.equal(state.score, 1000);
  assert.equal(state.finishPhaseTransition(), true);
  const timing = state.spawnIntervalMs;
  assert.equal(state.hit().enteredPhase, undefined);
  assert.equal(state.spawnIntervalMs, timing);
});
