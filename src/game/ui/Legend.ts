import type Phaser from 'phaser';
import { BALANCE } from '../settings';
import { makeMouse, makeUsefulItem, type MouseType, type UsefulItemType } from '../visuals';

import { count, t } from '../localization';

const blockDuration = () => count('appearance', BALANCE.cheeseBlockAppearances);

type Entry = { values?: () => Record<string, string | number> } & ({ mouse: MouseType } | { item: UsefulItemType });
const sections: { title: 'mice' | 'items'; entries: Entry[] }[] = [
  { title: 'mice', entries: [
    { mouse: 'normal', values: () => ({ points: count('point', BALANCE.hitPoints) }) },
    { mouse: 'decoy' },
    { mouse: 'golden', values: () => ({ points: count('point', BALANCE.goldenHitPoints) }) },
    { mouse: 'helmet', values: () => ({ points: count('point', BALANCE.helmetHitPoints) }) },
    { mouse: 'friendly', values: () => ({ lives: count('life', BALANCE.friendlyMouseLifeGain) }) },
  ] },
  { title: 'items', entries: [
    { item: 'cheese', values: () => ({ holes: count('hole', BALANCE.cheeseBlockedHoles.cheese), duration: blockDuration() }) },
    { item: 'bigCheese', values: () => ({ holes: BALANCE.cheeseBlockedHoles.bigCheese, duration: blockDuration() }) },
    { item: 'heart' },
    { item: 'shield', values: () => ({ errors: count('error', BALANCE.shieldCharges) }) },
    { item: 'glasses', values: () => ({ amount: BALANCE.glassesPredictions }) },
    { item: 'clover', values: () => ({ changes: count('change', BALANCE.cloverConversions) }) },
    { item: 'coin', values: () => ({ points: count('point', BALANCE.cheeseCoinBonus) }) },
    { item: 'flower' },
  ] },
];

const atlasEntries = sections.flatMap(section => section.entries);
const columns = 4;
const rows = Math.ceil(atlasEntries.length / columns);
const cell = 112;

/**
 * Нативное окно даёт прокрутку касанием и закрытие по Esc. Рисунки снимком
 * собираются в один атлас из тех же фигур Phaser, которыми пользуется поле.
 */
export class Legend {
  private readonly dialog = document.createElement('dialog');
  private readonly scroll = document.createElement('div');
  private readonly buttons: HTMLButtonElement[] = [];
  private readonly lists: HTMLUListElement[] = [];

  constructor(scene: Phaser.Scene) {
    this.dialog.className = 'legend';
    this.dialog.setAttribute('aria-labelledby', 'legend-title');
    const header = document.createElement('header');
    const title = document.createElement('h2');
    title.id = 'legend-title';
    title.textContent = t('legend');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'legend-close';
    close.textContent = t('close');
    close.autofocus = true;
    close.addEventListener('click', () => this.dialog.close());
    header.append(title, close);

    const navigation = document.createElement('div');
    navigation.className = 'legend-tabs';
    navigation.setAttribute('role', 'group');
    navigation.setAttribute('aria-label', t('legendNavigation'));
    this.scroll.className = 'legend-scroll';
    this.scroll.tabIndex = 0;
    this.scroll.setAttribute('role', 'region');
    for (const [index, section] of sections.entries()) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.textContent = t(section.title);
      tab.addEventListener('click', () => this.select(index));
      const list = document.createElement('ul');
      list.className = 'legend-list';
      list.id = `legend-section-${index}`;
      tab.setAttribute('aria-controls', list.id);
      list.append(...section.entries.map(entry => this.createRow(entry)));
      this.buttons.push(tab);
      this.lists.push(list);
      navigation.append(tab);
      this.scroll.append(list);
    }
    this.dialog.append(header, navigation, this.scroll);
    document.body.append(this.dialog);
    this.createAtlas(scene);
  }

  open(): void {
    if (this.dialog.open) return;
    this.select(0);
    this.dialog.showModal();
  }

  destroy(): void {
    this.dialog.remove();
  }

  private select(index: number): void {
    this.buttons.forEach((button, tab) => button.setAttribute('aria-pressed', String(tab === index)));
    this.lists.forEach((list, tab) => { list.hidden = tab !== index; });
    this.scroll.setAttribute('aria-label', t(sections[index].title));
    this.scroll.scrollTop = 0;
  }

  private createRow(entry: Entry): HTMLLIElement {
    const row = document.createElement('li');
    const icon = document.createElement('span');
    icon.className = 'legend-icon';
    icon.setAttribute('aria-hidden', 'true');
    const index = atlasEntries.indexOf(entry);
    icon.style.backgroundSize = `${columns * 100}% ${rows * 100}%`;
    icon.style.backgroundPosition = `${index % columns / (columns - 1) * 100}% ${Math.floor(index / columns) / (rows - 1) * 100}%`;
    const copy = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = t('mouse' in entry ? `mouse.${entry.mouse}` : `item.${entry.item}`);
    const detail = document.createElement('p');
    detail.textContent = t('mouse' in entry ? `mouseDetail.${entry.mouse}` : `itemDetail.${entry.item}`, entry.values?.());
    copy.append(name, detail);
    row.append(icon, copy);
    return row;
  }

  private createAtlas(scene: Phaser.Scene): void {
    const key = 'legend-art';
    const atlas = scene.textures.addDynamicTexture(key, columns * cell, rows * cell);
    if (!atlas) return;
    const art = atlasEntries.map((entry, index) => {
      const x = (index % columns + 0.5) * cell;
      const top = Math.floor(index / columns) * cell;
      const object = 'mouse' in entry
        ? makeMouse(scene, x, top + 74, entry.mouse).object.setScale(0.76)
        : makeUsefulItem(scene, x, top + 58, entry.item);
      object.removeFromDisplayList();
      atlas.capture(object, {});
      return object;
    });
    atlas.render().snapshot(image => {
      if (image instanceof HTMLImageElement) this.dialog.style.setProperty('--legend-atlas', `url("${image.src}")`);
    });
    art.forEach(object => object.destroy());
    scene.textures.remove(key);
  }
}
