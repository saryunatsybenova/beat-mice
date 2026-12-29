import type { GameState } from './GameState';
import { gardenProgress } from './gardenProgress';
import { isCumulative, type PartyTask } from './personalTasks';
import type { ProgressStore } from './ProgressStore';
import { PERSONAL_TASKS } from './settings';
import { t } from './localization';
import { GARDEN_BONUS, prepareGardenAd } from './vk';

export function finishRound(state: GameState, progress: ProgressStore, party: PartyTask | undefined,
  recordAtStart: number | undefined) {
  if (!state.end()) return;

  const { score, gameStage, bestStreak } = state;
  const stats = state.roundStats;
  const { gardenRewards, completedTask, newMouseCatcherTrophy } = progress.addCompletedGame(score, party, bestStreak, gameStage);
  const saved = progress.snapshot;
  const task = PERSONAL_TASKS.find(({ id }) => id === saved.activeTask);
  const presses = stats.successfulPresses + stats.mistakenPresses;
  return {
    score, gameStage, bestStreak, ...stats,
    accuracy: presses ? Math.round(stats.successfulPresses / presses * 100) : undefined,
    bestScore: saved.bestScore,
    newRecord: recordAtStart !== undefined && score > recordAtStart,
    totalPoints: saved.totalPoints,
    gardenAd: prepareGardenAd(() => progress.addGardenBonus(GARDEN_BONUS)),
    canSave: progress.canSave,
    gardenRewards, completedTask, newMouseCatcherTrophy,
    garden: gardenProgress(saved.totalPoints, saved.unlockedRewards),
    task: task && {
      title: t(`taskTitle.${task.id}`), goal: task.goal,
      amount: isCumulative(task) ? saved.taskProgress : party?.task?.id === task.id ? party.preview(score, bestStreak) : 0,
      cumulative: isCumulative(task),
    },
  };
}

export type RoundResult = NonNullable<ReturnType<typeof finishRound>>;
