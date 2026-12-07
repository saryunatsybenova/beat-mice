import { MOUSE_LOOKS, PERSONAL_TASKS } from './settings';

export type MouseLook = keyof typeof MOUSE_LOOKS;
export type PersonalTask = typeof PERSONAL_TASKS[number];
export type TaskId = PersonalTask['id'];
type CountedAction = 'normal' | 'golden' | 'helmet' | 'items';
type GuardedScore = 'scoreWithoutDecoys' | 'scoreWithoutLifeLoss';
type TaskResult = { id: TaskId; amount: number };

export interface CollectionProgress {
  activeTask: TaskId | null;
  taskProgress: number;
  completedTasks: readonly TaskId[];
  unlockedLooks: readonly MouseLook[];
  selectedLook: MouseLook;
}

export function isCumulative(task: PersonalTask): boolean {
  return task.metric === 'normal' || task.metric === 'golden' || task.metric === 'helmet' || task.metric === 'items';
}

export function readCollection(data: Record<string, unknown> = {}): CollectionProgress {
  const completedIds = new Set<unknown>(Array.isArray(data.completedTasks) ? data.completedTasks : []);
  const amount = data.taskProgress;
  const validAmount = typeof amount === 'number' && Number.isInteger(amount) && amount >= 0;
  const gardenHelp = PERSONAL_TASKS.find(({ id }) => id === 'gardenHelp')!;
  if (data.activeTask === gardenHelp.id && validAmount) {
    // Активное задание подтверждает, что предыдущие задания уже пройдены.
    for (const task of PERSONAL_TASKS) {
      if (task === gardenHelp) break;
      completedIds.add(task.id);
    }
    if (amount >= gardenHelp.goal) completedIds.add(gardenHelp.id);
  }
  const completed = PERSONAL_TASKS.filter(({ id }) => completedIds.has(id));
  const active = PERSONAL_TASKS.find(({ id }) => !completedIds.has(id));
  const looks: unknown[] = Array.isArray(data.unlockedLooks) ? data.unlockedLooks : [];
  // Версия 3 записывала в unlockedLooks сначала два стартовых образа, затем три.
  const legacyDefaults: readonly MouseLook[] = data.version === 3 && looks.includes('split') && looks.includes('meme67')
    ? ['split', 'meme67', 'verity'] : [];
  const unlockedLooks = (Object.keys(MOUSE_LOOKS) as MouseLook[]).filter(look =>
    look === 'standard' || look === data.selectedLook || completed.some(task => task.reward === look) ||
    (looks.includes(look) && !legacyDefaults.includes(look)));
  const selectedLook = unlockedLooks.find(look => look === data.selectedLook) ?? 'standard';
  const taskProgress = active && active.id === data.activeTask && isCumulative(active) &&
    validAmount && amount < active.goal ? amount : 0;
  return { activeTask: active?.id ?? null, taskProgress, completedTasks: completed.map(({ id }) => id),
    unlockedLooks, selectedLook };
}

/** Привязывает действия к заданию, назначенному на момент старта партии. */
export class PartyTask {
  private amount = 0;
  private guardedScoreFailed = false;
  private finished = false;

  constructor(readonly task: PersonalTask | undefined, private readonly confirmed: number) {}

  count(action: CountedAction): void {
    if (!this.finished && this.task?.metric === action) this.amount++;
  }

  recordScore(score: number): void {
    if (this.finished || this.guardedScoreFailed || !this.task) return;
    if (this.task.metric === 'scoreWithoutDecoys' || this.task.metric === 'scoreWithoutLifeLoss') {
      this.amount = Math.max(this.amount, Math.min(this.task.goal, score));
    }
  }

  invalidateScore(metric: GuardedScore): void {
    if (this.finished || this.task?.metric !== metric || this.amount >= this.task.goal) return;
    this.guardedScoreFailed = true;
    this.amount = 0;
  }

  preview(score: number, bestStreak: number): number {
    if (!this.task) return 0;
    const confirmed = isCumulative(this.task) ? this.confirmed : 0;
    return Math.min(this.task.goal, confirmed + this.partyAmount(score, bestStreak));
  }

  finish(score: number, bestStreak: number): TaskResult | undefined {
    if (this.finished || !this.task) return;
    this.finished = true;
    return { id: this.task.id, amount: this.partyAmount(score, bestStreak) };
  }

  private partyAmount(score: number, bestStreak: number): number {
    if (this.task?.metric === 'score') return score;
    if (this.task?.metric === 'streak') return bestStreak;
    return this.amount;
  }
}
