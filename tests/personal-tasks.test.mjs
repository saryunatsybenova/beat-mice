import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
const { ProgressStore } = await vite.ssrLoadModule('/src/game/ProgressStore.ts');
const { MOUSE_LOOKS, PERSONAL_TASKS } = await vite.ssrLoadModule('/src/game/settings.ts');
const { t } = await vite.ssrLoadModule('/src/game/localization.ts');

function mockStorage(initial = {}) {
  let value = JSON.stringify({ version: 3, bestScore: 0, totalPoints: 0, hasBestScore: false, ...initial });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => value, setItem: (_key, updated) => { value = updated; } },
  });
}

function complete(store, task, amount) {
  const party = store.startTask();
  const score = task.metric.startsWith('score') ? amount : 0;
  const streak = task.metric === 'streak' ? amount : 0;
  party.recordScore(score);
  if (!score && task.metric !== 'streak' && !task.metric.startsWith('score')) {
    for (let i = 0; i < amount; i++) party.count(task.metric);
  }
  assert.equal(party.preview(score, streak), Math.min(amount, task.goal));
  return store.addCompletedGame(score, party, streak).completedTask;
}

test('each task is below, on and above its goal; rewards stay earned after loading', () => {
  for (const [index, task] of PERSONAL_TASKS.entries()) {
    for (const offset of [-1, 0, 1]) {
      mockStorage({ completedTasks: PERSONAL_TASKS.slice(0, index).map(({ id }) => id) });
      const store = new ProgressStore();
      const won = complete(store, task, task.goal + offset);
      const progress = new ProgressStore().snapshot;
      assert.equal(won?.id, offset >= 0 ? task.id : undefined);
      assert.equal(progress.unlockedLooks.includes(task.reward), offset >= 0);
      assert.equal(progress.activeTask, offset >= 0 ? PERSONAL_TASKS[index + 1]?.id ?? null : task.id);
      assert.equal(progress.selectedLook, 'standard');
      if (offset >= 0) assert.equal(progress.taskProgress, 0);
    }
  }
});

test('sums only completed parties for the assigned action, drops spills and returns both kinds of rewards', () => {
  mockStorage({ totalPoints: 95 });
  const store = new ProgressStore();
  const abandoned = store.startTask();
  for (let i = 0; i < 30; i++) abandoned.count('normal');
  assert.equal(abandoned.preview(0, 0), 30);
  assert.equal(store.snapshot.taskProgress, 0);
  assert.equal(complete(store, PERSONAL_TASKS[0], 15), undefined);
  const second = store.startTask();
  for (let i = 0; i < 20; i++) {
    second.count('normal');
    second.count('golden');
  }
  assert.deepEqual(store.addCompletedGame(5, second), {
    gardenRewards: ['flowerbed'], completedTask: PERSONAL_TASKS[0], newMouseCatcherTrophy: false,
  });
  assert.equal(second.finish(5, 0), undefined);
  assert.equal(store.snapshot.activeTask, 'goldenCatch');
  assert.equal(store.snapshot.taskProgress, 0);
  assert.equal(store.startTask().preview(0, 0), 0);
});

test('score and streak never add across parties', () => {
  for (const index of [2, 5]) {
    const task = PERSONAL_TASKS[index];
    mockStorage({ completedTasks: PERSONAL_TASKS.slice(0, index).map(({ id }) => id) });
    const store = new ProgressStore();
    for (let i = 0; i < 2; i++) assert.equal(complete(store, task, task.goal - 1), undefined);
    assert.equal(store.snapshot.taskProgress, 0);
    assert.equal(complete(store, task, task.goal).id, task.id);
  }
});

test('migration keeps garden, ignores unknown IDs and restores an available selected look', () => {
  mockStorage({ version: 2, totalPoints: 250, bestScore: 151, hasBestScore: true,
    unlockedRewards: ['flowerbed', 'bench'], hiddenRewards: ['bench'],
    completedTasks: ['firstCatches'], unlockedLooks: ['spotted'], selectedLook: 'spotted' });
  let store = new ProgressStore();
  assert.equal(store.snapshot.activeTask, 'goldenCatch');
  assert.equal(store.snapshot.taskProgress, 0);
  assert.deepEqual(store.snapshot.hiddenRewards, ['bench']);
  assert.equal(store.snapshot.bestScore, 151);
  assert.equal(store.snapshot.selectedLook, 'spotted');
  store = new ProgressStore();
  assert.equal(store.snapshot.selectedLook, 'spotted');
  assert.equal(store.snapshot.activeTask, 'goldenCatch');
  mockStorage({ completedTasks: ['unknown', 'firstCatches', 'firstCatches'], activeTask: 'unknown',
    taskProgress: 9, unlockedLooks: ['missing'], selectedLook: 'missing' });
  store = new ProgressStore();
  assert.deepEqual(store.snapshot.completedTasks, ['firstCatches']);
  assert.deepEqual(store.snapshot.unlockedLooks, ['standard', 'spotted']);
  assert.equal(store.snapshot.selectedLook, 'standard');
  assert.equal(store.snapshot.taskProgress, 0);
});

test('migration preserves explicit unlocks and selections while locking former defaults', () => {
  const legacyLooks = {
    spotted: 'Панда', freckles: 'Печенька', rosy: 'Градиент',
    striped: 'Зебра', fluffy: 'Облачко', starry: 'Звездочёт', split: 'Половинка', meme67: '67',
  };
  for (const [id, label] of Object.entries(legacyLooks)) {
    mockStorage({ unlockedLooks: [id], selectedLook: id, activeTask: 'firstCatches', taskProgress: 7 });
    const store = new ProgressStore();
    assert.equal(t(MOUSE_LOOKS[id]), label);
    assert.equal(store.snapshot.selectedLook, id);
    assert.ok(store.snapshot.unlockedLooks.includes(id));
    assert.equal(store.snapshot.taskProgress, 7);
    assert.equal(new ProgressStore().snapshot.selectedLook, id);
  }
  mockStorage();
  const store = new ProgressStore();
  assert.deepEqual(store.snapshot.unlockedLooks, ['standard']);
  assert.equal(t(MOUSE_LOOKS.verity), 'Верити');
  for (const id of ['split', 'meme67', 'verity']) {
    mockStorage({ unlockedLooks: ['standard', 'split', 'meme67', 'verity'], selectedLook: id });
    assert.deepEqual(new ProgressStore().snapshot.unlockedLooks, ['standard', id]);
    assert.equal(new ProgressStore().snapshot.selectedLook, id);
  }
  mockStorage({ unlockedLooks: ['standard', 'split', 'meme67'] });
  assert.deepEqual(new ProgressStore().snapshot.unlockedLooks, ['standard']);
  mockStorage({ unlockedLooks: ['verity'] });
  assert.deepEqual(new ProgressStore().snapshot.unlockedLooks, ['standard', 'verity']);
  assert.equal(JSON.parse(localStorage.getItem('whack-a-mouse.progress')).version, 4);
});

test('Облачко keeps 5 of 12 pickups after reload, adds 7 once and restores the unlocked look', () => {
  const task = PERSONAL_TASKS.find(({ id }) => id === 'gardenHelp');
  mockStorage({ version: 2, activeTask: task.id, taskProgress: 0 });
  let store = new ProgressStore();
  assert.equal(complete(store, task, 5), undefined);
  store = new ProgressStore();
  assert.equal(store.snapshot.taskProgress, 5);
  const party = store.startTask();
  for (let i = 0; i < 7; i++) party.count('items');
  assert.equal(party.preview(0, 0), 12);
  assert.equal(store.addCompletedGame(0, party).completedTask?.id, task.id);
  assert.ok(new ProgressStore().snapshot.unlockedLooks.includes('fluffy'));
  assert.equal(new ProgressStore().snapshot.activeTask, 'gardenMaster');

  mockStorage({ version: 2, activeTask: task.id, taskProgress: 5 });
  assert.equal(new ProgressStore().snapshot.taskProgress, 5);
  mockStorage({ activeTask: task.id, taskProgress: 5, completedTasks: [] });
  assert.equal(new ProgressStore().snapshot.taskProgress, 5);
  mockStorage({ activeTask: task.id, taskProgress: 12 });
  assert.ok(new ProgressStore().snapshot.unlockedLooks.includes('fluffy'));
});

test('guarded score tasks latch at the threshold and fail on earlier mistakes', () => {
  for (const metric of ['scoreWithoutDecoys', 'scoreWithoutLifeLoss']) {
    const index = PERSONAL_TASKS.findIndex(task => task.metric === metric);
    const task = PERSONAL_TASKS[index];
    mockStorage({ completedTasks: PERSONAL_TASKS.slice(0, index).map(({ id }) => id) });
    const store = new ProgressStore();
    const failed = store.startTask();
    failed.recordScore(task.goal - 1);
    failed.invalidateScore(metric);
    failed.recordScore(task.goal + 1);
    assert.equal(failed.preview(task.goal + 1, 0), 0);
    assert.equal(store.addCompletedGame(task.goal + 1, failed).completedTask, undefined);
    const passed = store.startTask();
    passed.recordScore(task.goal);
    passed.invalidateScore(metric);
    assert.equal(passed.preview(task.goal + 1, 0), task.goal);
    assert.equal(store.addCompletedGame(task.goal + 1, passed).completedTask?.id, task.id);
    assert.ok(new ProgressStore().snapshot.unlockedLooks.includes(task.reward));
  }
});

test('tasks and unlocked looks remain usable in memory when storage is unavailable', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw Error('disabled'); },
  });
  const store = new ProgressStore();
  assert.equal(complete(store, PERSONAL_TASKS[0], 30).id, 'firstCatches');
  store.selectLook('spotted');
  assert.equal(store.snapshot.selectedLook, 'spotted');
  assert.deepEqual(store.snapshot.completedTasks, ['firstCatches']);
});
