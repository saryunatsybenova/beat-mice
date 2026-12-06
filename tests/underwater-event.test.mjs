import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
const { UNDERWATER_SCHEDULE, getUnderwaterStatus } = await vite.ssrLoadModule('/src/game/underwaterEvent.ts');

const schedule = { ...UNDERWATER_SCHEDULE, enabled: true, days: [1], start: { hour: 18, minute: 0 } };
const utc = Date.parse;

test('a disabled event or an empty schedule produces no boundary', () => {
  const at = utc('2026-12-07T08:00:00Z');
  assert.deepEqual(getUnderwaterStatus(at, { ...schedule, enabled: false }), { active: false });
  assert.deepEqual(getUnderwaterStatus(at, { ...schedule, days: [] }), { active: false });
});

test('Monday 18:00 in Vladivostok starts inclusively and ends after an hour', () => {
  const start = utc('2026-12-07T08:00:00Z');
  const end = utc('2026-12-07T09:00:00Z');
  const next = utc('2026-12-14T08:00:00Z');
  assert.deepEqual(getUnderwaterStatus(start - 1, schedule), { active: false, boundary: start });
  assert.deepEqual(getUnderwaterStatus(start, schedule), { active: true, boundary: end });
  assert.deepEqual(getUnderwaterStatus(end - 1, schedule), { active: true, boundary: end });
  assert.deepEqual(getUnderwaterStatus(end, schedule), { active: false, boundary: next });
});

test('a late Sunday event remains active after midnight and ends on Monday', () => {
  const late = { ...schedule, days: [0], start: { hour: 23, minute: 40 } };
  const start = utc('2026-12-06T13:40:00Z');
  const end = utc('2026-12-06T14:40:00Z');
  assert.deepEqual(getUnderwaterStatus(start - 1, late), { active: false, boundary: start });
  assert.deepEqual(getUnderwaterStatus(start, late), { active: true, boundary: end });
  assert.deepEqual(getUnderwaterStatus(utc('2026-12-06T14:10:00Z'), late), { active: true, boundary: end });
  assert.deepEqual(getUnderwaterStatus(end, late), { active: false, boundary: utc('2026-12-13T13:40:00Z') });
});

test('the device time zone does not change the event window', () => {
  const previous = process.env.TZ;
  const now = utc('2026-12-07T08:00:00Z');
  try {
    for (const zone of ['Pacific/Honolulu', 'Europe/Berlin', 'Asia/Vladivostok']) {
      process.env.TZ = zone;
      assert.deepEqual(getUnderwaterStatus(now, schedule), { active: true, boundary: utc('2026-12-07T09:00:00Z') }, zone);
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});
