export interface UnderwaterSchedule {
  enabled: boolean;
  days: readonly number[]; // Sunday = 0, Saturday = 6.
  start: { hour: number; minute: number };
  durationMinutes: number;
  timeZone: string;
}

export const UNDERWATER_SCHEDULE: UnderwaterSchedule = {
  enabled: true,
  days: [0, 6],
  start: { hour: 21, minute: 0 },
  durationMinutes: 60,
  timeZone: 'Asia/Vladivostok',
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export interface UnderwaterStatus {
  active: boolean;
  boundary?: number;
  preview?: boolean;
}

export function getUnderwaterStatus(now: number, schedule = UNDERWATER_SCHEDULE): UnderwaterStatus {
  const { enabled, days, start, durationMinutes, timeZone } = schedule;
  if (!enabled || !days.length || durationMinutes <= 0) return { active: false };

  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
  });
  const localClock = (instant: number) => {
    const parts = Object.fromEntries(clock.formatToParts(instant).map(part => [part.type, Number(part.value)]));
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  };
  const localToday = Math.floor(localClock(now) / DAY) * DAY;
  const duration = durationMinutes * MINUTE;
  let end = -Infinity;
  let nextStart = Infinity;
  for (let day = -Math.ceil(duration / DAY); day <= 7; day++) {
    const localDate = localToday + day * DAY;
    if (!days.includes(new Date(localDate).getUTCDay())) continue;
    const localStart = localDate + (start.hour * 60 + start.minute) * MINUTE;
    // Sample both sides of the date to handle time zones that change offset.
    const offsets = [localStart - DAY, localStart, localStart + DAY].map(time => localClock(time) - time);
    const candidates = offsets.map(offset => localStart - offset).filter(time => localClock(time) === localStart);
    if (!candidates.length) continue;
    const from = Math.min(...candidates);
    const until = from + duration;
    if (from <= now && now < until) end = Math.max(end, until);
    if (from > now) nextStart = Math.min(nextStart, from);
  }
  if (end > now) return { active: true, boundary: end };
  return Number.isFinite(nextStart) ? { active: false, boundary: nextStart } : { active: false };
}

export function currentUnderwaterStatus(): UnderwaterStatus {
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('underwater') === '1') {
    return { active: true, preview: true };
  }
  return getUnderwaterStatus(Date.now());
}

export function formatUnderwaterBoundary(instant: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: UNDERWATER_SCHEDULE.timeZone, weekday: 'short',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(instant);
}
