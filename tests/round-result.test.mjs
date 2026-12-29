import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
const { GameState } = await vite.ssrLoadModule('/src/game/GameState.ts');
const { ProgressStore } = await vite.ssrLoadModule('/src/game/ProgressStore.ts');
const { finishRound } = await vite.ssrLoadModule('/src/game/roundResult.ts');
const { enableVkAds } = await vite.ssrLoadModule('/src/game/vk.ts');

function setup(saved, fail = false) {
  let value = JSON.stringify({ version: 3, bestScore: 3, totalPoints: 95, hasBestScore: true, ...saved });
  let writes = 0;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => value,
      setItem: (_key, next) => { if (fail) throw Error('quota'); value = next; writes++; },
    },
  });
  const state = new GameState();
  state.start();
  return { state, progress: new ProgressStore(), writes: () => writes };
}

test('one result freezes the score, statistics, garden and task, including one storage write', () => {
  const { state, progress, writes } = setup({ activeTask: 'firstCatches', taskProgress: 29 });
  const task = progress.startTask();
  assert.equal(finishRound(state, progress, task, 3), undefined);
  state.registerHelmetHit();
  state.hit(3);
  state.hit(1);
  state.hit(5);
  task.count('normal');
  progress.recordScore(state.score);
  state.activateShield();
  assert.deepEqual(state.applyMistake(true, true), { protected: true, brokeStreak: false });
  assert.equal(state.lives, 5);
  state.applyMistake(false, true);
  for (let index = 0; index < 5; index++) state.applyMistake(true, false);
  const before = writes();
  const result = finishRound(state, progress, task, 3);
  assert.equal(writes(), before + 1);
  assert.deepEqual([result.score, result.caughtMice, result.successfulPresses, result.mistakenPresses, result.accuracy],
    [9, 3, 4, 2, 67]);
  assert.equal(result.newRecord, true);
  assert.equal(result.bestScore, 9);
  assert.equal(result.totalPoints, 104);
  assert.deepEqual(result.gardenRewards, ['flowerbed']);
  assert.equal(result.completedTask.id, 'firstCatches');
  assert.equal(result.task.title, 'Золотой улов');
  assert.equal(result.task.amount, 0);
  assert.equal(result.garden.remaining, 146);
  assert.equal(state.hit(), undefined);
  state.registerHelmetHit();
  assert.equal(state.applyMistake(false, true), undefined);
  assert.equal(finishRound(state, progress, task, 3), undefined);
  assert.equal(writes(), before + 1);
  state.reset();
  assert.deepEqual(state.roundStats, { caughtMice: 0, successfulPresses: 0, mistakenPresses: 0 });
  assert.equal(result.caughtMice, 3);
});

test('no presses yield absent accuracy; failed persistence is reported and progress stays in memory', () => {
  const { state, progress } = setup({}, true);
  for (let index = 0; index < 5; index++) state.applyMistake(true);
  const result = finishRound(state, progress, progress.startTask(), undefined);
  assert.equal(result.accuracy, undefined);
  assert.equal(result.newRecord, false);
  assert.equal(result.canSave, false);
  assert.equal(result.totalPoints, 95);
});

test('a first record follows the existing rule and unfinished score does not credit totals or tasks', () => {
  const { state, progress } = setup({ hasBestScore: false, bestScore: 0 });
  const task = progress.startTask();
  state.hit(1);
  task.count('normal');
  progress.recordScore(state.score);
  assert.equal(finishRound(state, progress, task, undefined), undefined);
  assert.equal(progress.snapshot.bestScore, 1);
  assert.equal(progress.snapshot.totalPoints, 95);
  assert.equal(progress.snapshot.taskProgress, 0);
  for (let index = 0; index < 5; index++) state.applyMistake(true);
  const result = finishRound(state, progress, task, undefined);
  assert.equal(result.newRecord, false);
  assert.equal(result.task.amount, 1);
});

test('phase 10 trophy requires a completed score above 1000 and is awarded once', () => {
  const { progress } = setup({ bestScore: 1200 });
  assert.equal(progress.snapshot.hasMouseCatcherTrophy, false);
  function play(store, score) {
    const state = new GameState();
    state.start();
    state.hit(score);
    state.finishPhaseTransition();
    assert.equal(finishRound(state, store, undefined, undefined), undefined);
    for (let i = 0; i < 5; i++) state.applyMistake(true, false);
    return finishRound(state, store, undefined, undefined);
  }
  assert.equal(play(progress, 1000).newMouseCatcherTrophy, false);
  assert.equal(play(progress, 1001).newMouseCatcherTrophy, true);
  const reloaded = new ProgressStore();
  assert.equal(reloaded.snapshot.hasMouseCatcherTrophy, true);
  assert.equal(play(reloaded, 1001).newMouseCatcherTrophy, false);
});

test('VK garden bonus requires a confirmed reward ad and is credited once per result', async () => {
  const calls = [];
  let available = true;
  let show = async () => ({ result: true });
  const client = {
    async send(method, options) {
      calls.push({ method, options });
      if (method === 'VKWebAppCheckNativeAds') return { result: available };
      return show();
    },
  };
  const { progress } = setup();
  function finish() {
    const state = new GameState();
    state.start();
    for (let i = 0; i < 5; i++) state.applyMistake(true);
    return finishRound(state, progress, undefined, undefined);
  }
  assert.equal(await finish().gardenAd, undefined);
  enableVkAds(client, '123');
  assert.equal(await finish().gardenAd, undefined);
  assert.equal(calls.length, 0);

  enableVkAds(client, '55006504');
  available = false;
  assert.equal(await finish().gardenAd, undefined);
  available = true;
  const round = finish();
  const offer = await round.gardenAd;
  assert.equal(offer.attempt, undefined);
  assert.equal(calls.length, 2);
  const before = progress.snapshot;
  const first = offer.show();
  assert.equal(offer.show(), first);
  assert.equal(progress.snapshot.totalPoints, 95);
  assert.equal(await first, true);
  assert.equal((await round.gardenAd).show(), first);
  assert.deepEqual(calls.map(call => call.method),
    ['VKWebAppCheckNativeAds', 'VKWebAppCheckNativeAds', 'VKWebAppShowNativeAds']);
  for (const { options } of calls) assert.deepEqual(options, { ad_format: 'reward', use_waterfall: false });
  assert.equal(round.score, 0);
  assert.deepEqual(round.gardenRewards, []);
  assert.deepEqual(new ProgressStore().snapshot, { ...before, totalPoints: 105, unlockedRewards: ['flowerbed'] });
  assert.deepEqual(progress.takeGardenNotice(), ['flowerbed']);

  show = async () => ({ result: false });
  assert.equal(await (await finish().gardenAd).show(), false);
  show = async () => { throw Error('cancelled'); };
  assert.equal(await (await finish().gardenAd).show(), false);
  assert.equal(progress.snapshot.totalPoints, 105);
});
