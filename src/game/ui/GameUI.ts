import Phaser from 'phaser';
import type { GameStage, GameState, TransitionStage } from '../GameState';
import { BALANCE, GARDEN_REWARDS, MOUSE_LOOKS } from '../settings';
import { COLORS, EVENT_ACCENTS, ANIMATION, getSeason, getTheme, getThemeColors, selectTheme, THEMES } from '../theme';
import { formatUnderwaterBoundary, UNDERWATER_SCHEDULE, type UnderwaterStatus } from '../underwaterEvent';
import { makeCheeseCoin, makeMagicFlower, makeShield } from '../visuals';
import { panel, makeText } from './widgets';
import { fishIcon, Legend } from './Legend';
import { Garden } from './Garden';
import { Collection } from './Collection';
import { applyLookAtlas, lookIcon } from './lookPreview';
import { gardenImage } from '../gardenArt';
import type { RoundResult } from '../roundResult';
import { GARDEN_BONUS } from '../vk';
import type { ProgressStore } from '../ProgressStore';
import type { PersonalTask } from '../personalTasks';
import type { GardenEvent, GardenEventType } from '../GardenEvents';
import type { MouseField } from '../MouseField';
import { formatNumber, getLanguage, LANGUAGES, selectLanguage, t, themeText, type Language } from '../localization';

interface UIActions {
  start: () => void; pause: () => void; resume: () => void;
  restart: () => void; menu: () => void; refreshDecor: () => void; refreshTheme: () => void;
  soundEnabled: () => boolean; toggleSound: () => void;
  musicEnabled: () => boolean; setMusicEnabled: (enabled: boolean) => void;
}

const STAGE_COLORS = ['#7a705b', '#8a542f', '#527d48', '#79507f', '#874a38'] as const;

/** HUD, всплывающие подсказки и экраны. Не изменяет игровые правила. */
export class GameUI {
  private underwaterStatus: UnderwaterStatus = { active: false };
  private readonly pauseButton = document.createElement('button');
  private stageText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private bestScoreText!: Phaser.GameObjects.Text;
  private streakText!: Phaser.GameObjects.Text;
  private taskText!: Phaser.GameObjects.Text;
  private eventCornerText!: Phaser.GameObjects.Text;
  private blockGroupText!: Phaser.GameObjects.Text;
  private predictionsText!: Phaser.GameObjects.Text;
  private cloverText!: Phaser.GameObjects.Text;
  private coinIndicator!: Phaser.GameObjects.Container;
  private coinIcon!: Phaser.GameObjects.Graphics;
  private flowerIndicator!: Phaser.GameObjects.Container;
  private shieldIcon!: Phaser.GameObjects.Graphics;
  private hearts: Phaser.GameObjects.Graphics[] = [];
  private hud!: Phaser.GameObjects.Container;
  private overlay?: HTMLElement;
  private legend?: Legend;
  private garden?: Garden;
  private collection?: Collection;
  private phaseTransitionLayer?: Phaser.GameObjects.Container;
  private decoyWarning?: Phaser.GameObjects.Container;
  private streakNotice?: Phaser.GameObjects.Text;
  private eventIntro?: Phaser.GameObjects.Text;
  private bigCheeseNotice?: Phaser.GameObjects.Text;
  private topNotice?: Phaser.GameObjects.Text;
  private readonly transientEffects = new Set<Phaser.GameObjects.GameObject>();
  private layoutWidth = 960;
  private layoutHeight = 640;
  private fieldBounds!: MouseField['gardenBounds'];

  constructor(private readonly scene: Phaser.Scene, private readonly state: GameState,
    private readonly actions: UIActions, private readonly progress: ProgressStore) {
    this.pauseButton.type = 'button';
    this.pauseButton.className = 'game-pause';
    this.updatePauseLabels();
    this.pauseButton.hidden = true;
    this.pauseButton.addEventListener('pointerdown', event => event.stopPropagation());
    this.pauseButton.addEventListener('click', event => {
      event.stopPropagation();
      this.actions.pause();
    });
    this.scene.game.canvas.parentElement?.append(this.pauseButton);
  }

  positionPauseButton(top: number, right: number): void {
    this.pauseButton.style.top = `${top}px`;
    this.pauseButton.style.right = `${right}px`;
  }

  private syncPauseButton(): void {
    this.pauseButton.hidden = this.state.phase !== 'playing' && this.state.phase !== 'transition';
  }

  private updatePauseLabels(): void {
    this.pauseButton.setAttribute('aria-label', t('pause'));
    this.pauseButton.title = t('pauseKey');
  }

  private getProgress() { return this.progress.snapshot; }

  resize(width: number, height: number, fieldBounds: MouseField['gardenBounds']): void {
    this.hideDecoyWarning();
    this.clearTransientEffects(this.streakNotice, this.eventIntro);
    this.layoutWidth = width;
    this.layoutHeight = height;
    this.fieldBounds = fieldBounds;
    this.streakNotice?.setPosition(this.fieldNoticeRight, fieldBounds.y + 10);
    if (this.eventIntro) this.positionEventHeadline(this.eventIntro);
    this.hud?.destroy();
    this.createHud();
    if (this.phaseTransitionLayer) {
      this.hidePhaseTransition();
      const stage = this.state.gameStage;
      if (this.state.isTransitioning && stage !== 1) {
        this.showPhaseTransition(stage, false);
      }
    }
  }

  hideOverlay(): void {
    this.overlay?.remove();
    this.overlay = undefined;
    this.syncPauseButton();
  }
  start(): void { this.hideOverlay(); this.hud.setVisible(true); }
  updateScore(newRecord: boolean): void {
    this.scoreText.setText(formatNumber(this.state.score));
    this.bestScoreText.setText(formatNumber(this.getProgress().bestScore));
    if (newRecord) this.showNewRecord();
  }

  showStage(stage: GameStage): void {
    this.stageText.setText(t(stage === 4 ? 'phaseFour' : 'phase', { stage })).setColor(getThemeColors().stage[Math.min(stage, 5) - 1]);
  }

  updateGardenEvent(event?: Readonly<GardenEvent>): void {
    this.eventCornerText.setVisible(event?.status === 'active');
    if (event?.status !== 'active') {
      this.hideGardenEventIntro();
      return;
    }
    this.eventCornerText.setText(t('appearances', { remaining: event.remaining }))
      .setColor(`#${EVENT_ACCENTS[event.type].textColor.toString(16)}`);
  }

  showGardenEventIntro(type: GardenEventType): void {
    const title = makeText(this.scene, 0, 0, themeText(`event.${type}`), 34, EVENT_ACCENTS[type].rimColor, 0.5, 0.5)
      .setFontStyle('bold').setStroke('#4b2d21', 3).setLineSpacing(1).setDepth(12).setAlpha(0);
    this.positionEventHeadline(title);
    this.eventIntro = title;
    this.transientEffects.add(title);
    this.scene.tweens.add({
      targets: title, alpha: 1, duration: ANIMATION.eventTitleFade, hold: ANIMATION.eventTitleHold,
      yoyo: true, ease: 'Sine.inOut', onComplete: () => this.destroyTransient(title),
    });
  }

  private positionEventHeadline(title: Phaser.GameObjects.Text): void {
    const { x, y, width, height } = this.fieldBounds;
    title.setPosition(x + width / 2, y + height / 2).setWordWrapWidth(Math.min(360, width / 2));
  }

  private hideGardenEventIntro(): void {
    if (!this.eventIntro) return;
    this.scene.tweens.killTweensOf(this.eventIntro);
    this.destroyTransient(this.eventIntro);
  }

  private get fieldNoticeRight(): number {
    return this.fieldBounds.x + this.fieldBounds.width - 16;
  }

  updateTask(task: PersonalTask | undefined, amount: number): void {
    this.taskText.setText(task
      ? amount >= task.goal ? t('taskTargetReached')
        : t('taskPreview', { task: themeText(`taskLabel.${task.metric}`), amount, goal: task.goal })
      : '').setVisible(task !== undefined && !this.topNotice);
  }

  updateStreak(): void {
    const { gameStage, streak, isTransitioning } = this.state;
    this.streakText.setVisible(gameStage >= 3 || (gameStage === 2 && !isTransitioning));
    const active = this.state.scoreMultiplier > 1;
    const multiplier = `×${BALANCE.streakMultiplier}`;
    const detail = active ? multiplier : t('streakRemaining', { multiplier, remaining: BALANCE.streakThreshold - streak });
    this.streakText.setText(t('streakSummary', { streak, detail }));
  }

  updateBlockGroup(closed?: number, remaining?: number): void {
    this.blockGroupText.setVisible(closed !== undefined);
    if (closed === undefined) return;
    this.blockGroupText.setText(remaining === undefined ? themeText('waitingForHoles') :
      themeText(this.layoutWidth === 480 ? 'blockedCompact' : 'blocked', { closed, remaining }));
  }

  showBigCheeseNotice(): void {
    if (this.bigCheeseNotice) {
      this.scene.tweens.killTweensOf(this.bigCheeseNotice);
      this.destroyTransient(this.bigCheeseNotice);
    }
    const notice = makeText(this.scene, this.layoutWidth / 2, this.layoutHeight - 32,
      themeText('bigCheeseNotice'), 17, getThemeColors().holeInner, 0.5, 0.5).setFontStyle('bold').setDepth(12);
    this.bigCheeseNotice = notice;
    this.transientEffects.add(notice);
    this.scene.tweens.add({
      targets: notice, alpha: 0, delay: ANIMATION.feedback, duration: ANIMATION.feedback,
      onComplete: () => this.destroyTransient(notice),
    });
  }

  showStreakNotice(activated: boolean): void {
    this.updateStreak();
    if (this.streakNotice) {
      this.scene.tweens.killTweensOf(this.streakNotice);
      this.destroyTransient(this.streakNotice);
    }
    const label = activated ? t('streakBonus', { multiplier: BALANCE.streakMultiplier }) : t('streakBroken');
    const notice = makeText(this.scene, this.fieldNoticeRight, this.fieldBounds.y + 10, label, 17, getThemeColors().streak, 1, 0)
      .setFontStyle('bold').setDepth(12);
    this.streakNotice = notice;
    this.transientEffects.add(notice);
    this.scene.tweens.add({
      targets: notice, alpha: 0, delay: 650, duration: 350,
      onComplete: () => this.destroyTransient(notice),
    });
  }

  showPhaseTransition(stage: TransitionStage, animate = true): void {
    this.hideGardenEventIntro();
    this.hidePhaseTransition();
    const w = this.layoutWidth, h = this.layoutHeight;
    const centerY = h / 2 + 28;
    const layer = this.scene.add.container(0, 0).setDepth(5);
    const palette = getThemeColors();
    const tint = stage >= 5 ? palette.phase5Tint : stage === 4 ? palette.phase4Tint : palette.phase2Tint;
    const wave = this.scene.add.graphics()
      .lineStyle(5, tint, 0.28)
      .strokeCircle(w / 2, centerY, Math.min(42, w * 0.09));
    const titleSize = Math.min(42, w * 0.09);
    const colors = getTheme() === 'summer' ? STAGE_COLORS : palette.stage;
    const title = makeText(this.scene, w / 2, centerY - (stage === 3 ? 0 : 18), t('phase', { stage }), titleSize,
      colors[Math.min(stage, 5) - 1], 0.5, 0.5);
    const labels = [title];
    if (stage !== 3) {
      labels.push(makeText(this.scene, w / 2, centerY + 28, themeText(`phaseSubtitle.${stage}`),
        Math.min(27, w * 0.06), '#fff8e9', 0.5, 0.5).setStroke('#654635', 5));
    }
    layer.add([wave, ...labels]);
    this.phaseTransitionLayer = layer;

    if (!animate) return;
    labels.forEach(label => label.setAlpha(0));
    this.scene.tweens.add({
      targets: labels, alpha: 1, duration: ANIMATION.phaseText,
      hold: ANIMATION.phaseTextHold, yoyo: true,
      ease: 'Sine.inOut',
    });
    wave.setScale(0.6).setAlpha(0.25);
    this.scene.tweens.add({
      targets: wave, scale: 2.2, alpha: 0, duration: ANIMATION.phaseWave, ease: 'Sine.out',
    });
    if (stage >= 4) this.addPhaseCelebration(layer, w / 2, centerY);
  }

  private addPhaseCelebration(layer: Phaser.GameObjects.Container, x: number, y: number): void {
    const starCount = 8;
    for (let i = 0; i < starCount; i++) {
      const angle = (i + 0.5) * Math.PI * 2 / starCount;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const star = this.scene.add.star(x + dx * 124, y + dy * 66, 4, 3, 9,
        i % 2 === 0 ? COLORS.accent : COLORS.cream).setAlpha(0);
      layer.addAt(star, 1);
      this.scene.tweens.add({
        targets: star, alpha: 0.85, x: star.x + dx * 36, y: star.y + dy * 24,
        duration: ANIMATION.phaseText, hold: ANIMATION.phaseTextHold,
        yoyo: true, ease: 'Sine.inOut',
      });
    }
  }

  hidePhaseTransition(): void {
    if (!this.phaseTransitionLayer) return;
    this.scene.tweens.killTweensOf(this.phaseTransitionLayer.list);
    this.phaseTransitionLayer.destroy();
    this.phaseTransitionLayer = undefined;
  }

  showMiss(): void {
    this.drawHearts();
    // Реакция HUD тоже приостанавливается вместе с игровыми анимациями.
    this.scene.tweens.killTweensOf(this.hud);
    this.hud.setX(0);
    this.scene.tweens.add({ targets: this.hud, x: 4, duration: 30, yoyo: true, repeat: 1 });
    const lostHeart = this.hearts[this.state.lives];
    if (lostHeart) {
      this.scene.tweens.killTweensOf(lostHeart);
      lostHeart.setScale(1);
      this.scene.tweens.add({ targets: lostHeart, scale: 1.5, duration: 110, yoyo: true });
    }
  }

  showLifeRestored(x: number, y: number, restored: boolean): void {
    if (restored) {
      this.drawHearts();
      const restoredHeart = this.hearts[this.state.lives - 1];
      if (restoredHeart) {
        this.scene.tweens.killTweensOf(restoredHeart);
        restoredHeart.setScale(1);
        this.scene.tweens.add({ targets: restoredHeart, scale: 1.55, duration: 150, yoyo: true });
      }
      this.feedback(x, y, t('lifeRestored'), getThemeColors().buttonPressed);
      return;
    }
    this.feedback(x, y, t('livesFull'), getThemeColors().buttonPressed);
  }

  updateShield(): void {
    this.shieldIcon.setVisible(this.state.hasShield);
  }

  updatePredictions(remaining: number): void {
    this.predictionsText.setVisible(remaining > 0).setText(t('predictionCounter', { remaining }));
  }

  showGlassesPickup(): void {
    this.showTopNotice(themeText('glassesNotice'));
  }

  updateClover(remaining: number): void {
    this.cloverText.setVisible(remaining > 0).setText(t('cloverCounter', { remaining }));
  }

  showCloverPickup(): void {
    this.showTopNotice(themeText('cloverNotice'));
  }

  updateFlower(active: boolean): void {
    this.flowerIndicator.setVisible(active);
  }

  showFlowerPickup(): void {
    this.showTopNotice(themeText('flowerNotice'));
  }

  showFriendlyMouse(): void {
    this.showTopNotice(themeText('friendlyNotice'));
  }

  updateCoin(): void {
    const active = this.state.hasCoinBonus;
    this.coinIndicator.setVisible(active);
    this.scoreText.setY(this.layoutHeight === 500 && active ? 68 : 76);
  }

  showCoinPickup(): void {
    this.updateCoin();
    this.showTopNotice(themeText('coinNotice', { bonus: BALANCE.cheeseCoinBonus }));
  }

  showCoinSpent(): void {
    this.updateCoin();
    const coin = makeCheeseCoin(this.scene, this.coinIndicator.x + this.coinIcon.x, this.coinIndicator.y)
      .setScale(0.36).setDepth(12);
    this.transientEffects.add(coin);
    this.scene.tweens.add({
      targets: coin, x: coin.x + 24, scale: 0.12, alpha: 0, duration: ANIMATION.feedback,
      ease: 'Cubic.out', onComplete: () => this.destroyTransient(coin),
    });
  }

  showCloverTransformation(x: number, y: number): void {
    for (const direction of [-1, 1]) {
      const spark = this.scene.add.star(x + 37 * direction, y - 15, 4, 3, 9,
        COLORS.accent).setDepth(-1);
      this.transientEffects.add(spark);
      this.scene.tweens.add({
        targets: spark, x: x + 51 * direction, y: y - 26, scale: 0.5, alpha: 0,
        duration: ANIMATION.feedback, ease: 'Cubic.out', onComplete: () => this.destroyTransient(spark),
      });
    }
  }

  showShieldPickup(activated: boolean): void {
    this.updateShield();
    if (activated) this.animateShield(0x528797);
    this.showTopNotice(t(activated ? 'shieldNotice' : 'shieldActive'));
  }

  showShieldSaved(): void {
    this.updateShield();
    this.animateShield(COLORS.accent);
    this.showTopNotice(t('shieldSaved'));
  }

  private animateShield(color: number): void {
    const ring = this.scene.add.circle(this.shieldIcon.x, this.shieldIcon.y, 10)
      .setStrokeStyle(3, color).setDepth(12);
    this.transientEffects.add(ring);
    this.scene.tweens.add({
      targets: ring, alpha: 0, scale: 1.55, duration: ANIMATION.feedback, ease: 'Cubic.out',
      onComplete: () => this.destroyTransient(ring),
    });
  }

  private showTopNotice(label: string): void {
    if (this.topNotice) {
      this.scene.tweens.killTweensOf(this.topNotice);
      this.destroyTransient(this.topNotice);
    }
    const notice = makeText(this.scene, this.layoutWidth / 2, 9, label, 15, getThemeColors().ink, 0.5, 0.5)
      .setFontStyle('bold').setDepth(12);
    this.topNotice = notice;
    this.taskText.setVisible(false);
    this.transientEffects.add(notice);
    this.scene.tweens.add({
      targets: notice, alpha: 0, delay: 900, duration: ANIMATION.feedback,
      onComplete: () => this.destroyTransient(notice),
    });
  }

  showDecoyWarning(): void {
    this.hideDecoyWarning();
    const width = Math.min(440, this.layoutWidth - 32);
    const warning = this.scene.add.container(this.layoutWidth / 2, 166).setDepth(22);
    this.decoyWarning = warning;
    this.transientEffects.add(warning);
    warning.add(panel(this.scene, -width / 2, -24, width, 48, 14, getThemeColors().cream));
    warning.add(makeText(this.scene, 0, 0, themeText('decoyWarning'),
      Math.min(18, width / 24), getThemeColors().buttonPressed, 0.5, 0.5));
    this.scene.tweens.add({
      targets: warning, alpha: 0, delay: 500, duration: 500,
      onComplete: () => this.destroyTransient(warning),
    });
  }

  showHelmetHint(x: number, y: number): void {
    const width = Math.min(280, this.layoutWidth - 32);
    const hint = this.scene.add.container(x, Math.max(148, y - 82)).setDepth(22);
    hint.add(panel(this.scene, -width / 2, -22, width, 44, 13, getThemeColors().cream));
    hint.add(makeText(this.scene, 0, 0, t('helmetHint'),
      Math.min(17, width / 17), getThemeColors().buttonPressed, 0.5, 0.5));
    this.transientEffects.add(hint);
    this.scene.tweens.add({
      targets: hint, alpha: 0, delay: 500, duration: 450,
      onComplete: () => this.destroyTransient(hint),
    });
  }

  showGoldenHit(x: number, y: number): void {
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7;
      const spark = this.scene.add.star(x, y, 4, 4, 11,
        i % 2 === 0 ? 0xffd447 : 0xfff4a8).setDepth(16);
      this.transientEffects.add(spark);
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * 38,
        y: y + Math.sin(angle) * 38,
        alpha: 0,
        scale: 0.2,
        duration: 360,
        onComplete: () => this.destroyTransient(spark),
      });
    }
  }

  private destroyTransient(effect: Phaser.GameObjects.GameObject): void {
    this.transientEffects.delete(effect);
    effect.destroy();
    if (this.decoyWarning === effect) this.decoyWarning = undefined;
    if (this.streakNotice === effect) this.streakNotice = undefined;
    if (this.eventIntro === effect) this.eventIntro = undefined;
    if (this.bigCheeseNotice === effect) this.bigCheeseNotice = undefined;
    if (this.topNotice === effect) {
      this.topNotice = undefined;
      this.taskText.setVisible(Boolean(this.taskText.text));
    }
  }

  private hideDecoyWarning(): void {
    if (!this.decoyWarning) return;
    this.scene.tweens.killTweensOf(this.decoyWarning);
    this.destroyTransient(this.decoyWarning);
    this.decoyWarning = undefined;
  }

  dispose(): void {
    this.pauseButton.remove();
    this.legend?.destroy();
    this.garden?.destroy();
    this.collection?.destroy();
    this.hideOverlay();
    this.hidePhaseTransition();
    this.hideDecoyWarning();
    this.clearTransientEffects();
    this.hud?.destroy();
  }

  private clearTransientEffects(...keep: (Phaser.GameObjects.GameObject | undefined)[]): void {
    for (const effect of this.transientEffects) {
      if (keep.includes(effect)) continue;
      this.scene.tweens.killTweensOf(effect);
      this.destroyTransient(effect);
    }
  }

  private createHud(): void {
    const w = this.layoutWidth;
    const labels = [t('hudScore'), t('hudRecord'), t('hudLives')];
    const cardWidth = (w - 48) / labels.length;
    const cardCenter = (i: number) => 16 + i * (cardWidth + 8) + cardWidth / 2;
    this.hud = this.scene.add.container(0, 0).setDepth(10);
    this.taskText = this.makeHudText(w / 2, 9, '', 16, getThemeColors().hud);
    this.hud.add(this.taskText);
    this.hearts = [];
    for (const [i, label] of labels.entries()) {
      this.hud.add(panel(this.scene, cardCenter(i) - cardWidth / 2, 21, cardWidth, 85, 20));
      this.hud.add(this.makeHudText(cardCenter(i), 40, label, 15, getThemeColors().ink));
    }
    this.scoreText = this.makeHudText(cardCenter(0), 76, formatNumber(this.state.score), 36, getThemeColors().hud);
    const progress = this.getProgress();
    this.bestScoreText = this.makeHudText(cardCenter(1), 76,
      formatNumber(progress.bestScore), 32, getThemeColors().hud);
    const compact = this.layoutHeight === 500;
    const portrait = w === 480;
    this.coinIndicator = this.scene.add.container(
      portrait ? cardCenter(0) + 12 : compact ? cardCenter(0) : w / 2,
      portrait ? 119 : compact ? 94 : 145,
    );
    const coinLabel = makeText(this.scene, 10, 0, t('coinCounter', { bonus: BALANCE.cheeseCoinBonus }),
      15, getThemeColors().holeInner, 0.5, 0.5).setFontStyle('bold');
    this.coinIcon = makeCheeseCoin(this.scene, -coinLabel.width / 2 - 3, 0).setScale(0.3);
    this.coinIndicator.add([this.coinIcon, coinLabel]);
    if (portrait) this.coinIndicator.setScale(Math.min(1, (cardWidth - 14) / (coinLabel.width + 24)));
    this.hud.add([this.scoreText, this.bestScoreText, this.coinIndicator]);
    this.updateCoin();
    const livesCenter = cardCenter(2);
    this.shieldIcon = makeShield(this.scene, livesCenter + 44, 40).setScale(0.35);
    this.flowerIndicator = makeMagicFlower(this.scene, livesCenter - 44, 42).setScale(0.35).setVisible(false);
    this.hud.add([this.shieldIcon, this.flowerIndicator]);
    this.updateShield();
    const spacing = Math.min(26, (cardWidth - 20) / BALANCE.startLives);
    for (let i = 0; i < BALANCE.startLives; i++) {
      const heart = this.scene.add.graphics()
        .setPosition(livesCenter + (i - (BALANCE.startLives - 1) / 2) * spacing, 77);
      this.hearts.push(heart);
      this.hud.add(heart);
    }
    this.stageText = this.makeHudText(w / 2, 117, '', 18, getThemeColors().hud);
    this.showStage(this.state.gameStage);
    this.streakText = makeText(this.scene, this.fieldNoticeRight, 119, '', portrait ? 15 : 16, getThemeColors().streak, 1, 0.5)
      .setFontStyle('bold');
    const bounds = this.fieldBounds;
    this.eventCornerText = makeText(this.scene, bounds.x + 16, bounds.y + 10, '', 17, getThemeColors().ink)
      .setFontStyle('bold').setVisible(false);
    this.blockGroupText = makeText(this.scene, w / 2, this.layoutHeight - 12, '', 16, getThemeColors().ink, 0.5, 0.5)
      .setVisible(false);
    this.predictionsText = makeText(this.scene, 16, this.layoutHeight - 12, '', 16, getThemeColors().ink, 0, 0.5)
      .setFontStyle('bold').setVisible(false);
    this.cloverText = makeText(this.scene, w - 16, this.layoutHeight - 12, '', 16, getThemeColors().ink, 1, 0.5)
      .setFontStyle('bold').setVisible(false);
    this.hud.add([this.stageText, this.streakText, this.eventCornerText,
      this.blockGroupText, this.predictionsText, this.cloverText]);
    this.drawHearts();
    this.hud.setVisible(this.state.phase === 'playing' || this.state.phase === 'transition' ||
      this.state.phase === 'paused');
    this.updateStreak();
  }

  private makeHudText(x: number, y: number, text: string, size: number, color: string | number): Phaser.GameObjects.Text {
    const camera = this.scene.cameras.main;
    const resolution = Math.max(1, Math.ceil(Math.max(camera.zoomX, camera.zoomY)));
    return makeText(this.scene, x, y, text, size, color, 0.5, 0.5)
      .setFontStyle('bold').setResolution(resolution);
  }

  private drawHearts(): void {
    this.hearts.forEach((heart, i) => {
      heart.clear().fillStyle(i < this.state.lives ? COLORS.pink : getThemeColors().emptyHeart);
      heart.fillCircle(-5, -3, 6).fillCircle(5, -3, 6).fillTriangle(-11, -1, 11, -1, 0, 12);
    });
  }

  feedback(x: number, y: number, label: string, color: number): void {
    const text = makeText(this.scene, x, y - 32, label, 32, color, 0.5, 0.5).setDepth(15);
    this.transientEffects.add(text);
    this.scene.tweens.add({ targets: text, y: y - 85, alpha: 0, duration: ANIMATION.feedback,
      ease: 'Cubic.out', onComplete: () => this.destroyTransient(text) });
  }

  private showNewRecord(): void {
    const text = makeText(this.scene, 20, 148, t('newRecord'), 20, getThemeColors().buttonPressed, 0, 0.5)
      .setDepth(20);
    this.transientEffects.add(text);
    this.scene.tweens.add({
      targets: text, alpha: 0, duration: 1_500, delay: 500,
      onComplete: () => this.destroyTransient(text),
    });
  }

  private mountOverlay(overlay: HTMLElement): void {
    this.hideOverlay();
    this.overlay = overlay;
    this.scene.game.canvas.parentElement?.append(overlay);
  }

  private showWindow(kind: string, content: string, actions: readonly [string, () => void][]): HTMLElement {
    const overlay = document.createElement('div');
    overlay.className = 'game-window-overlay';
    overlay.innerHTML = `
      <section class="game-window ${kind}" aria-labelledby="game-window-title">
        ${content}
        <div class="game-window-actions"></div>
      </section>`;
    const buttons = overlay.querySelector('.game-window-actions')!;
    for (const [label, action] of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', action);
      buttons.append(button);
    }
    this.mountOverlay(overlay);
    return overlay;
  }

  showMenu(settingsOpen = false): void {
    const menu = document.createElement('div');
    menu.className = 'game-menu';
    const { bestScore, totalPoints } = this.getProgress();
    const audioOptions = [
      { id: 'sound', enabled: this.actions.soundEnabled, set: (enabled: boolean) => {
        if (this.actions.soundEnabled() !== enabled) this.actions.toggleSound();
      } },
      { id: 'music', enabled: this.actions.musicEnabled, set: this.actions.setMusicEnabled },
    ] as const;
    menu.innerHTML = `
      <section class="game-menu-card" aria-labelledby="game-menu-title">
        <div class="game-menu-toolbar">
          <button type="button" class="game-menu-settings" aria-haspopup="dialog" aria-controls="game-settings" aria-expanded="false">
            <span class="game-settings-gear" aria-hidden="true">⚙︎</span>${t('settings')}
          </button>
        </div>
        <div class="game-menu-art"></div>
        <h1 id="game-menu-title">${t('gameTitle')}</h1>
        <p><span class="game-menu-hint"></span><br>${t('menuHintEnd')}</p>
        <dl class="game-menu-stats">
          <div><dt>${t('record')}</dt><dd>${formatNumber(bestScore)}</dd></div>
          <div><dt>${t('total')}</dt><dd>${formatNumber(totalPoints)}</dd></div>
        </dl>
        <button type="button" class="game-menu-play">${t('play')}</button>
        <aside class="game-menu-poster" aria-labelledby="game-event-title" hidden>
          <span class="game-event-bubbles" aria-hidden="true"><i></i><i></i><i></i></span>
          <h2 id="game-event-title">${t('underwater.title')}</h2>
          <p class="game-event-weekends" hidden>${t('underwater.weekends')}</p>
          <div role="status" class="game-event-status">
            <span class="game-event-live" hidden>${t('underwater.now')}</span>
            <p class="game-event-time"></p>
          </div>
        </aside>
        <nav class="game-menu-links" aria-label="${t('gameSections')}">
          <div><button type="button"></button></div>
          <button type="button">${t('garden')}</button>
          <button type="button">${t('collection')}</button>
        </nav>
        <p class="game-menu-controls">${t('controls')}</p>
      </section>
      <dialog class="game-settings" id="game-settings" aria-labelledby="game-settings-title">
        <header>
          <h2 id="game-settings-title">${t('settings')}</h2>
          <form method="dialog"><button type="submit" class="game-settings-close" autofocus>${t('close')}</button></form>
        </header>
        ${audioOptions.map(({ id, enabled }) => `<div class="game-settings-row" role="group" aria-labelledby="game-settings-${id}">
          <span id="game-settings-${id}">${t(`settings.${id}`)}</span>
          <div class="game-settings-options">
            <button type="button" data-${id}="on" aria-pressed="${enabled()}">${t('soundOn')}</button>
            <button type="button" data-${id}="off" aria-pressed="${!enabled()}">${t('soundOff')}</button>
          </div>
        </div>`).join('')}
        <div class="game-settings-row" role="group" aria-labelledby="game-settings-language">
          <span id="game-settings-language">${t('settings.language')}</span>
          <div class="game-settings-options">
            ${LANGUAGES.map(({ id, name }) => `<button type="button" lang="${id}" data-language="${id}"
              aria-pressed="${id === getLanguage()}">${name}</button>`).join('')}
          </div>
        </div>
        <div class="game-settings-row" role="group" aria-labelledby="game-settings-theme">
          <span id="game-settings-theme">${t('settings.theme')}</span>
          <div class="game-settings-options">
            ${THEMES.map(id => `<button type="button" data-season="${id}" aria-pressed="${id === getSeason()}">${t(`theme.${id}`)}</button>`).join('')}
          </div>
        </div>
      </dialog>`;
    const settings = menu.querySelector<HTMLDialogElement>('.game-settings')!;
    const settingsButton = menu.querySelector<HTMLButtonElement>('.game-menu-settings')!;
    const openSettings = () => {
      settings.showModal();
      settingsButton.setAttribute('aria-expanded', 'true');
    };
    settingsButton.addEventListener('click', openSettings);
    settings.addEventListener('close', () => {
      settingsButton.setAttribute('aria-expanded', 'false');
      settingsButton.focus();
    });
    for (const { id } of LANGUAGES) {
      menu.querySelector(`[data-language="${id}"]`)!.addEventListener('click', () => this.changeLanguage(id));
    }
    for (const id of THEMES) {
      const option = menu.querySelector(`[data-season="${id}"]`)!;
      option.addEventListener('click', () => {
        if (getSeason() === id) return;
        selectTheme(id);
        this.actions.refreshTheme();
        for (const button of menu.querySelectorAll<HTMLButtonElement>('[data-season]')) {
          button.setAttribute('aria-pressed', String(button.dataset.season === id));
        }
      });
    }
    for (const { id, set } of audioOptions) {
      const buttons = settings.querySelectorAll<HTMLButtonElement>(`[data-${id}]`);
      for (const button of buttons) {
        button.addEventListener('click', () => {
          set(button.dataset[id] === 'on');
          for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
        });
      }
    }
    menu.querySelector('.game-menu-play')!.addEventListener('click', this.actions.start);
    const [legend, garden, collection] = menu.querySelectorAll('.game-menu-links button');
    legend.addEventListener('click', () => (this.legend ??= new Legend(this.scene)).open());
    garden.addEventListener('click', () => {
      (this.garden ??= new Garden(this.scene, this.progress, this.actions.refreshDecor)).open(false);
    });
    collection.addEventListener('click', () => {
      (this.collection ??= new Collection(this.scene, this.progress)).open(false);
    });
    this.mountOverlay(menu);
    if (settingsOpen) openSettings();
    this.updateUnderwaterMenu(this.underwaterStatus);
  }

  updateUnderwaterMenu(status: UnderwaterStatus): void {
    this.underwaterStatus = status;
    const menu = this.overlay;
    if (!menu?.classList.contains('game-menu')) return;
    const season = getTheme();
    if (menu.dataset.artTheme !== season) {
      menu.dataset.artTheme = season;
      menu.querySelector('.game-menu-hint')!.textContent = themeText('menuHint');
      menu.querySelector('.game-menu-links button')!.textContent = themeText('legend');
      this.renderTargetArt(menu, '.game-menu-art');
      this.legend?.refreshTheme();
      this.garden?.refreshTheme();
      this.collection?.refresh();
    }
    const poster = menu.querySelector<HTMLElement>('.game-menu-poster')!;
    poster.hidden = !status.preview && status.boundary === undefined;
    menu.classList.toggle('game-menu-with-poster', !poster.hidden);
    const weekends = poster.querySelector<HTMLElement>('.game-event-weekends')!;
    const days = new Set(UNDERWATER_SCHEDULE.days);
    weekends.hidden = status.preview === true || days.size !== 2 || !days.has(0) || !days.has(6);
    poster.querySelector<HTMLElement>('.game-event-live')!.hidden = !status.active || status.preview === true;
    const notice = poster.querySelector<HTMLElement>('.game-event-time')!;
    const copy = status.preview ? t('underwater.preview')
      : status.boundary !== undefined ? t(status.active ? 'underwater.active' : 'underwater.next', {
        time: formatUnderwaterBoundary(status.boundary, getLanguage()),
      }) : '';
    if (notice.textContent !== copy) notice.textContent = copy;
  }

  private renderTargetArt(overlay: HTMLElement, selector: string): void {
    const sea = getTheme() === 'sea';
    const icon = sea ? fishIcon(this.scene) : lookIcon('standard');
    overlay.querySelector(selector)!.replaceChildren(icon);
    if (!sea) applyLookAtlas(this.scene, icon);
  }

  private changeLanguage(language: Language): void {
    if (getLanguage() === language) return;
    selectLanguage(language);
    this.legend?.destroy();
    this.garden?.destroy();
    this.collection?.destroy();
    this.legend = this.garden = this.collection = undefined;
    this.updatePauseLabels();
    this.hud.destroy();
    this.createHud();
    this.showMenu(true);
    this.overlay?.querySelector<HTMLButtonElement>(`[data-language="${language}"]`)?.focus();
  }

  showPause(): void {
    const overlay = this.showWindow('game-window-pause', `
      <h2 id="game-window-title">${t('pauseTitle')}</h2>
      <p>${themeText('pauseMessage')}<br>${t('pauseSaved')}</p>
      <p><strong>${t('pauseStats', { score: this.state.score, lives: this.state.lives })}</strong></p>`, [
      [t('continue'), this.actions.resume], [t('menu'), () => this.showAbandonConfirmation()],
    ]);
    overlay.querySelector('.game-window-actions')!.insertAdjacentHTML('afterend',
      `<p class="game-window-note">${t('continueKey')}</p>`);
  }

  private showAbandonConfirmation(): void {
    this.showWindow('game-window-pause', `
      <h2 id="game-window-title">${t('abandonQuestion')}</h2>
      <p>${t('abandonWarning')}</p>`, [
      [t('abandon'), this.actions.menu], [t('cancel'), this.actions.resume],
    ]);
  }

  showGameOver(result: RoundResult): void {
    this.hideDecoyWarning();
    this.clearTransientEffects();
    this.scene.tweens.killTweensOf([this.hud, ...this.hearts]);
    this.hud.setVisible(false);
    const earned = GARDEN_REWARDS.filter(({ id }) => result.gardenRewards.includes(id));
    const task = result.completedTask;
    let leaving = false;
    const leave = (action: () => void) => () => {
      if (leaving) return;
      leaving = true;
      action();
    };
    const overlay = this.showWindow('game-result', `
      ${result.canSave ? '' : `<p class="game-window-note">${t('ephemeralProgress')}</p>`}
      <div class="game-result-art"></div>
      <h2 id="game-window-title">${t('gameOver')}</h2>
      ${result.newRecord ? `<p class="game-result-record">${t('newRecord')}</p>` : ''}
      <dl class="game-result-score">
        <dt>${t('roundScore')}</dt><dd>${formatNumber(result.score)}</dd>
      </dl>
      <p class="game-result-series">${t('bestStreak', { streak: result.bestStreak })}</p>
      <p class="game-result-summary">${t('highestPhase', { stage: result.gameStage })}</p>
      <p class="game-result-summary" data-total>${t('resultSummary', { best: result.bestScore, total: result.totalPoints })}</p>
      ${earned.length ? `<section class="game-result-rewards">
        <h3>${t('newReward')}</h3>
        <ul>${earned.map(({ id }) => `<li><img src="${gardenImage(this.scene, id)}" alt="">${t(`reward.${id}`)}</li>`).join('')}</ul>
      </section>` : ''}
      ${result.newMouseCatcherTrophy ? `<section class="game-result-trophy">
        <span aria-hidden="true">🏆</span><h3>${t('mouseCatcherTrophyWon')}</h3>
      </section>` : ''}
      ${task ? `<section class="game-result-task">
        <div><h3>${t('taskComplete')}</h3><span>${t(`taskTitle.${task.id}`)}</span></div>
        <strong>${t(MOUSE_LOOKS[task.reward])}</strong>
      </section>` : ''}`, [
      [t('restart'), leave(this.actions.restart)], [t('menu'), leave(this.actions.menu)],
    ]);
    this.renderTargetArt(overlay, '.game-result-art');
    if (task) overlay.querySelector('.game-result-task')!.prepend(lookIcon(task.reward));
    applyLookAtlas(this.scene, overlay);
    void this.showGardenAd(overlay, result);
  }

  private async showGardenAd(overlay: HTMLElement, result: RoundResult): Promise<void> {
    const ad = await result.gardenAd;
    if (!ad || !overlay.isConnected) return;
    const note = document.createElement('p');
    note.setAttribute('role', 'status');
    overlay.querySelector('.game-window-actions')!.after(note);
    const points = GARDEN_BONUS;
    const report = (success: boolean) => {
      if (!overlay.isConnected) return;
      note.textContent = t(success ? 'gardenAdSuccess' : 'gardenAdFailed', { points });
      if (success) {
        overlay.querySelector('[data-total]')!.textContent = t('resultSummary', {
          best: result.bestScore, total: this.progress.snapshot.totalPoints,
        });
      }
    };
    if (ad.attempt) return ad.attempt.then(report);

    note.textContent = t('gardenAdReward', { points });
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = t('gardenAd');
    note.after(button);
    button.addEventListener('click', async () => {
      if (!overlay.isConnected) return;
      button.disabled = true;
      const success = await ad.show();
      button.remove();
      report(success);
    }, { once: true });
  }

}
