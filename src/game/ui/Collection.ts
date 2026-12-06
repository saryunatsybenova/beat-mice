import type Phaser from 'phaser';
import { isCumulative, type MouseLook, type PersonalTask } from '../personalTasks';
import type { ProgressStore } from '../ProgressStore';
import { MOUSE_LOOKS, PERSONAL_TASKS } from '../settings';
import { applyLookAtlas, lookIcon, looks } from './lookPreview';
import { t, themeText } from '../localization';

function requirement(task: PersonalTask): string {
  return themeText(`taskGoal.${task.metric}`, { goal: task.goal });
}

export class Collection {
  private readonly dialog = document.createElement('dialog');
  private readonly cards = new Map<MouseLook, { status: HTMLElement; button: HTMLButtonElement }>();
  private readonly list: HTMLElement;
  private readonly taskPanel: HTMLElement;
  private readonly scroll: HTMLElement;

  constructor(scene: Phaser.Scene, private readonly store: ProgressStore) {
    this.dialog.className = 'legend collection';
    this.dialog.setAttribute('aria-labelledby', 'collection-title');
    this.dialog.innerHTML = `
      <header><h2 id="collection-title">${t('collection')}</h2>
      <form method="dialog"><button class="legend-close" autofocus></button></form></header>
      <nav class="legend-tabs" aria-label="${t('collectionNav')}">
        <button type="button" aria-controls="collection-looks">${t('looks')}</button>
        <button type="button" aria-controls="collection-task">${t('task')}</button>
      </nav>
      <div class="legend-scroll" tabindex="0" role="region" aria-label="${t('collectionContent')}">
        <ul class="legend-list" id="collection-looks"></ul>
        <section id="collection-task" hidden></section>
      </div>`;
    this.list = this.dialog.querySelector('#collection-looks')!;
    this.taskPanel = this.dialog.querySelector('#collection-task')!;
    this.scroll = this.dialog.querySelector('.legend-scroll')!;
    const tabs = [...this.dialog.querySelectorAll<HTMLButtonElement>('nav button')];
    tabs.forEach((tab, index) => tab.addEventListener('click', () => this.selectTab(index === 1)));
    for (const look of looks) this.addCard(look);
    document.body.append(this.dialog);
    applyLookAtlas(scene, this.dialog);
  }

  open(fromResult: boolean): void {
    if (this.dialog.open) return;
    this.dialog.querySelector('.legend-close')!.textContent = t(fromResult ? 'backToResult' : 'menu');
    this.refresh();
    this.selectTab(false);
    this.dialog.showModal();
    this.scroll.scrollTop = 0;
  }

  destroy(): void { this.dialog.remove(); }

  refresh(): void {
    this.renderCards();
    this.renderTask();
  }

  private selectTab(task: boolean): void {
    this.list.hidden = task;
    this.taskPanel.hidden = !task;
    this.dialog.querySelectorAll('nav button').forEach((tab, index) =>
      tab.setAttribute('aria-pressed', String(Boolean(index) === task)));
    this.scroll.scrollTop = 0;
  }

  private addCard(look: MouseLook): void {
    const row = document.createElement('li');
    const copy = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = t(MOUSE_LOOKS[look]);
    const description = document.createElement('p');
    description.textContent = t(`lookDetail.${look}`);
    const status = document.createElement('p');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = t('choose');
    button.setAttribute('aria-label', t('chooseLook', { look: title.textContent }));
    button.addEventListener('click', () => {
      this.store.selectLook(look);
      this.renderCards();
    });
    copy.append(title, description, status);
    row.append(lookIcon(look), copy, button);
    this.list.append(row);
    this.cards.set(look, { status, button });
  }

  private renderCards(): void {
    const { unlockedLooks, selectedLook } = this.store.snapshot;
    for (const [look, { status, button }] of this.cards) {
      const unlocked = unlockedLooks.includes(look);
      const task = PERSONAL_TASKS.find(({ reward }) => reward === look);
      status.textContent = unlocked ? t(look === selectedLook ? 'lookSelected' : 'lookUnlocked')
        : task ? t('lookRequirement', { task: t(`taskTitle.${task.id}`), requirement: requirement(task) }) : t('lookLocked');
      button.hidden = !unlocked || look === selectedLook;
    }
  }

  private renderTask(): void {
    const { activeTask, taskProgress } = this.store.snapshot;
    const task = PERSONAL_TASKS.find(({ id }) => id === activeTask);
    const heading = document.createElement('h3');
    heading.textContent = task ? t(`taskTitle.${task.id}`) : t('allTasksDone');
    this.taskPanel.replaceChildren(heading);
    if (!task) return;
    const detail = document.createElement('p');
    detail.textContent = `${requirement(task)} ${t(isCumulative(task) ? 'taskCumulative' : 'taskSingle')}`;
    const progress = document.createElement('p');
    progress.textContent = t('recorded', { amount: taskProgress, goal: task.goal });
    const meter = document.createElement('progress');
    meter.max = task.goal;
    meter.value = taskProgress;
    meter.setAttribute('aria-label', t('recordedLabel'));
    const reward = document.createElement('div');
    reward.className = 'collection-reward';
    reward.append(lookIcon(task.reward), t('lookReward', { look: t(MOUSE_LOOKS[task.reward]) }));
    this.taskPanel.append(detail, progress, meter, reward);
  }

}
