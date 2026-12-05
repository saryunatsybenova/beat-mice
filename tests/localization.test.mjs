import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
const { MESSAGES, count, getLanguage, readLanguage, selectLanguage, t } =
  await vite.ssrLoadModule('/src/game/localization.ts');

test('every message has both languages and the same placeholders', () => {
  const placeholders = value => [...new Set(value.match(/\{\w+\}/g) ?? [])].sort();
  for (const [key, [ru, zh]] of Object.entries(MESSAGES)) {
    assert.ok(ru.trim() && zh.trim(), key);
    assert.deepEqual(placeholders(ru), placeholders(zh), key);
  }
});

test('language uses a separate setting with Russian as the default', () => {
  const progressKey = 'whack-a-mouse.progress';
  const languageKey = 'whack-a-mouse.language';
  const fixture = JSON.stringify({ version: 3, bestScore: 82, selectedLook: 'spotted' });
  const saved = new Map([[progressKey, fixture]]);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) },
  });
  readLanguage();
  assert.equal(getLanguage(), 'ru');
  assert.equal(count('point', 1), '1 очко');
  assert.equal(count('point', 3), '3 очка');
  assert.equal(count('point', 5), '5 очков');
  selectLanguage('zh-CN');
  readLanguage();
  assert.equal(getLanguage(), 'zh-CN');
  assert.equal(t('phase', { stage: 2 }), '第 2 阶段');
  assert.equal(count('point', 3), '3 分');
  assert.equal(t('look.meme67'), '67');
  saved.set(languageKey, 'invalid-language');
  readLanguage();
  assert.equal(getLanguage(), 'ru');
  assert.equal(saved.get(progressKey), fixture);
});
