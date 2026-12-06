import type Phaser from 'phaser';
import { BALANCE } from '../settings';
import { makeTarget, makeUsefulItem, type MouseType, type UsefulItemType } from '../visuals';
import { getTheme } from '../theme';
import { count, t, themeText } from '../localization';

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
const atlases = new WeakMap<Phaser.Textures.TextureManager, Map<boolean, Promise<string>>>();

function legendIcon(index: number): HTMLElement {
  const icon = document.createElement('span');
  icon.className = 'legend-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.style.backgroundSize = `${columns * 100}% ${rows * 100}%`;
  icon.style.backgroundPosition = `${index % columns / (columns - 1) * 100}% ${Math.floor(index / columns) / (rows - 1) * 100}%`;
  return icon;
}

export function fishIcon(scene: Phaser.Scene): HTMLElement {
  const icon = legendIcon(0);
  applyLegendAtlas(scene, icon);
  return icon;
}

function applyLegendAtlas(scene: Phaser.Scene, element: HTMLElement): void {
  const sea = getTheme() === 'sea';
  let themes = atlases.get(scene.textures);
  if (!themes) {
    themes = new Map();
    atlases.set(scene.textures, themes);
  }
  let artwork = themes.get(sea);
  if (!artwork) {
    artwork = new Promise<string>(resolve => {
      const key = sea ? 'legend-fish-art' : 'legend-art';
      const atlas = scene.textures.addDynamicTexture(key, columns * cell, rows * cell);
      if (!atlas) { resolve(''); return; }
      const art = atlasEntries.map((entry, index) => {
        const x = (index % columns + 0.5) * cell;
        const top = Math.floor(index / columns) * cell;
        const object = 'mouse' in entry
          ? makeTarget(scene, x, top + (sea ? 68 : 74), entry.mouse).object.setScale(0.76)
          : makeUsefulItem(scene, x, top + 58, entry.item);
        object.removeFromDisplayList();
        atlas.capture(object, {});
        return object;
      });
      atlas.render().snapshot(image => resolve(image instanceof HTMLImageElement ? image.src : ''));
      art.forEach(object => object.destroy());
      scene.textures.remove(atlas);
    });
    themes.set(sea, artwork);
  }
  void artwork.then(url => {
    if (url && element.isConnected && sea === (getTheme() === 'sea')) {
      element.style.setProperty('--legend-atlas', `url("${url}")`);
    }
  });
}

/**
 * Нативное окно даёт прокрутку касанием и закрытие по Esc. Рисунки снимком
 * собираются в один атлас из тех же фигур Phaser, которыми пользуется поле.
 */
export class Legend {
  private readonly dialog = document.createElement('dialog');
  private readonly scroll = document.createElement('div');
  private readonly buttons: HTMLButtonElement[] = [];
  private readonly lists: HTMLUListElement[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    this.dialog.className = 'legend';
    this.dialog.setAttribute('aria-labelledby', 'legend-title');
    const header = document.createElement('header');
    const title = document.createElement('h2');
    title.id = 'legend-title';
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
      tab.addEventListener('click', () => this.select(index));
      const list = document.createElement('ul');
      list.className = 'legend-list';
      list.id = `legend-section-${index}`;
      tab.setAttribute('aria-controls', list.id);
      this.buttons.push(tab);
      this.lists.push(list);
      navigation.append(tab);
      this.scroll.append(list);
    }
    this.dialog.append(header, navigation, this.scroll);
    document.body.append(this.dialog);
    this.refreshTheme();
  }

  refreshTheme(): void {
    const selected = this.buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    this.dialog.querySelector('#legend-title')!.textContent = themeText('legend');
    for (const [index, section] of sections.entries()) {
      this.buttons[index].textContent = themeText(section.title);
      this.lists[index].replaceChildren(...section.entries.map(entry => this.createRow(entry)));
    }
    this.select(Math.max(0, selected));
    applyLegendAtlas(this.scene, this.dialog);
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
    this.scroll.setAttribute('aria-label', this.buttons[index].textContent!);
    this.scroll.scrollTop = 0;
  }

  private createRow(entry: Entry): HTMLLIElement {
    const row = document.createElement('li');
    const icon = legendIcon(atlasEntries.indexOf(entry));
    const sea = getTheme() === 'sea';
    const copy = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = t('mouse' in entry ? sea ? `fish.${entry.mouse}` : `mouse.${entry.mouse}` : `item.${entry.item}`);
    const detail = document.createElement('p');
    detail.textContent = themeText('mouse' in entry ? `mouseDetail.${entry.mouse}` : `itemDetail.${entry.item}`, entry.values?.());
    copy.append(name, detail);
    row.append(icon, copy);
    return row;
  }

}
