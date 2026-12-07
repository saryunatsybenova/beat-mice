import type Phaser from 'phaser';
import { isCumulative, type MouseLook, type PersonalTask } from '../personalTasks';
import type { ProgressStore } from '../ProgressStore';
import { MOUSE_CATCHER_TROPHY, MOUSE_LOOKS, PERSONAL_TASKS } from '../settings';
import { applyLookAtlas, lookIcon, looks } from './lookPreview';
import { t, themeText } from '../localization';

function requirement(task: PersonalTask): string {
  return themeText(`taskGoal.${task.id === 'streak67' ? task.id : task.metric}`, { goal: task.goal });
}

export class Collection {
  private readonly dialog = document.createElement('dialog');
  private readonly cards = new Map<MouseLook, { status: HTMLElement; button: HTMLButtonElement }>();
  private readonly list: HTMLElement;
  private readonly looksPanel: HTMLElement;
  private readonly awardsPanel: HTMLElement;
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
        <button type="button" aria-controls="collection-task">${t('tasks')}</button>
      </nav>
      <div class="legend-scroll" tabindex="0" role="region" aria-label="${t('collectionContent')}">
        <div id="collection-looks">
          <section class="collection-awards" aria-labelledby="collection-awards-title">
            <h3 id="collection-awards-title">${t('collectionAwards')}</h3>
            <ul class="legend-list"><li>
              <span class="collection-trophy" aria-hidden="true">🏆</span>
              <div><strong>${t('mouseCatcherTrophy')}</strong><p></p></div>
            </li></ul>
          </section>
          <ul class="legend-list collection-looks-list"></ul>
        </div>
        <section id="collection-task" hidden></section>
      </div>`;
    this.looksPanel = this.dialog.querySelector('#collection-looks')!;
    this.awardsPanel = this.dialog.querySelector('.collection-awards')!;
    this.list = this.dialog.querySelector('.collection-looks-list')!;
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
    this.renderTasks();
    const { hasMouseCatcherTrophy } = this.store.snapshot;
    this.awardsPanel.classList.toggle('trophy-locked', !hasMouseCatcherTrophy);
    this.awardsPanel.querySelector('p')!.textContent = hasMouseCatcherTrophy
      ? t('lookUnlocked') : `${t('lookLocked')}. ${t('mouseCatcherTrophyGoal', MOUSE_CATCHER_TROPHY)}`;
  }

  private selectTab(task: boolean): void {
    this.looksPanel.hidden = task;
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

  private renderTasks(): void {
    const { activeTask, taskProgress, completedTasks } = this.store.snapshot;
    const list = document.createElement('ul');
    list.className = 'legend-list';
    for (const task of PERSONAL_TASKS) {
      const row = document.createElement('li');
      const copy = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = t(`taskTitle.${task.id}`);
      const detail = document.createElement('p');
      detail.textContent = `${requirement(task)} ${t(isCumulative(task) ? 'taskCumulative' : 'taskSingle')}`;
      const reward = document.createElement('p');
      reward.textContent = t('lookReward', { look: t(MOUSE_LOOKS[task.reward]) });
      const status = document.createElement('p');
      const active = task.id === activeTask;
      status.textContent = t(active ? 'taskActive' : completedTasks.includes(task.id) ? 'taskComplete' : 'taskPending');
      copy.append(title, detail, reward, status);
      if (active) {
        const progress = document.createElement('p');
        progress.textContent = t('recorded', { amount: taskProgress, goal: task.goal });
        const meter = document.createElement('progress');
        meter.max = task.goal;
        meter.value = taskProgress;
        meter.setAttribute('aria-label', t('recordedLabel'));
        copy.append(progress, meter);
      }
      row.append(lookIcon(task.reward), copy);
      list.append(row);
    }
    this.taskPanel.replaceChildren(list);
  }

}
