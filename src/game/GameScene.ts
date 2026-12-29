import Phaser from 'phaser';
import bubblePopUrl from '../../bubble.mp3?url';
import { GameState, type GameStage, type TransitionStage } from './GameState';
import { BackgroundMusic } from './BackgroundMusic';
import { gameplay, menuReady } from './yandex';
import { onVkVisibility } from './vk';
import { GardenVisitors } from './GardenVisitors';
import { GardenEvents, type GardenEvent } from './GardenEvents';
import { GardenEventEffects } from './GardenEventEffects';
import { GardenDecor } from './gardenArt';
import { MouseField, type Hole } from './MouseField';
import { GameUI } from './ui/GameUI';
import { availableItems, drawUsefulItem } from './itemBalance';
import { themeText } from './localization';
import { BALANCE, GARDEN_EVENTS, GARDEN_EVENT_EFFECTS, GARDEN_REWARDS } from './settings';
import { COLORS, applyTheme, getSeason, getTheme, getThemeColors } from './theme';
import { currentUnderwaterStatus } from './underwaterEvent';
import { ProgressStore } from './ProgressStore';
import type { PartyTask } from './personalTasks';
import type { MouseType } from './visuals';
import { finishRound } from './roundResult';
import { AnalyticsRun, analyticsId, type MouseResult } from './analytics';

const PAUSE_HEADER_HEIGHT = 56; // Кнопка 44 CSS-пикселя и два отступа по 6.
const FIRST_GARDEN_REWARD = GARDEN_REWARDS[0].id;
const SOUND_STORAGE_KEY = 'whack-a-mouse.sound';

interface Tone {
  frequencies: readonly number[];
  durationMs: number;
  attackMs: number;
  gain: number;
  wave: OscillatorType | readonly number[];
}

const MOUSE_SOUNDS = {
  helmet: { frequencies: [195, 82], durationMs: 75, attackMs: 4, gain: 0.065, wave: 'triangle' },
  decoy: {
    frequencies: [178, 149, 124], durationMs: 128, attackMs: 17, gain: 0.07,
    wave: [0, 1, 0.22, 0.56, 0.12, 0.05],
  },
} satisfies Record<string, Tone>;

/** Связывает правила, поле и интерфейс; здесь остаются ввод и жизненный цикл Phaser. */
export class GameScene extends Phaser.Scene {
  private readonly state = new GameState();
  private readonly progress = new ProgressStore();
  private run?: AnalyticsRun;
  private readonly mouseIds = new WeakMap<NonNullable<Hole['mouse']>, string>();
  private partyTask?: PartyTask;
  private readonly gardenEvents = new GardenEvents();
  private field!: MouseField;
  private visitors!: GardenVisitors;
  private eventEffects!: GardenEventEffects;
  private decor!: GardenDecor;
  private ui!: GameUI;
  private pausedTweens: Phaser.Tweens.Tween[] = [];
  private phaseTransitionTimer?: Phaser.Time.TimerEvent;
  private eventWarningTimer?: Phaser.Time.TimerEvent;
  private pendingEventIntro?: Readonly<GardenEvent>;
  private mouseAppearances = 0;
  private predictionsRemaining = 0;
  private cloverRemaining = 0;
  private flowerActive = false;
  private nextItemAt?: number;
  private activeItem?: { hole: Hole; id: string; expiresAt: number };
  private holeBlock?: { holes: Hole[]; target: number; expiresAt?: number };
  private soundEnabled = true;
  private music?: BackgroundMusic;
  private platformPaused = false;
  private blurred = false;
  private resumeAfterPlatform = false;
  private audioContext?: AudioContext;
  private signalOscillator?: OscillatorNode;
  private mouseSound?: AudioScheduledSourceNode;
  private bubblePop?: AudioBuffer;
  private bestScoreAtGameStart = 0;
  private hadRecordAtGameStart = false;
  private showedRecordNotification = false;
  private underwaterMenuTimer?: number;

  private readonly onMenuVisibility = () => {
    if (!document.hidden) this.refreshMenuTheme();
  };

  constructor() {
    super('GameScene');
    try {
      this.soundEnabled = localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
    } catch {
      // При недоступном хранилище настройка живёт в экземпляре сцены.
    }
  }

  create(data: { restartFrom?: AnalyticsRun } = {}): void {
    this.state.reset();
    if (!this.music) {
      const music = this.music = new BackgroundMusic(this.game.canvas.parentElement!, this.soundEnabled, () => this.getAudioContext());
      this.events.once(Phaser.Scenes.Events.DESTROY, () => music.destroy());
    }
    const music = this.music;
    music.setGamePaused(this.platformPaused || this.blurred);
    this.applyScheduledTheme(currentUnderwaterStatus().active);
    this.time.paused = false;
    this.phaseTransitionTimer?.remove();
    this.phaseTransitionTimer = undefined;
    this.pausedTweens = [];
    this.field = new MouseField(this, hole => this.tryPendingFieldActions(hole),
      (hole, predicted, convertedByClover) => this.handleMouseAppeared(hole, predicted, convertedByClover),
      (hole, losesLife) => this.handleMouseExpired(hole, losesLife));
    this.visitors = new GardenVisitors(this, this.field);
    this.eventEffects = new GardenEventEffects(this);
    this.decor = new GardenDecor(this);
    this.ui = new GameUI(this, this.state, {
      start: () => this.startGame(),
      pause: () => this.pauseGame(),
      resume: () => this.resumeGame(),
      restart: () => this.restartAfterDefeat(),
      menu: () => this.scene.restart({}),
      refreshDecor: () => this.refreshGardenDecor(),
      refreshTheme: () => this.refreshMenuTheme(),
      soundEnabled: () => this.soundEnabled,
      toggleSound: () => this.toggleSound(),
      musicEnabled: () => music.enabled,
      setMusicEnabled: enabled => music.setEnabled(enabled),
    }, this.progress);
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.keyboard?.on('keydown', this.handlePauseKey, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.pauseGame, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.handleBlur, this);
    this.game.events.on(Phaser.Core.Events.FOCUS, this.handleFocus, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    if (data.restartFrom) this.startGame(data.restartFrom);
    else {
      document.addEventListener('visibilitychange', this.onMenuVisibility);
      this.ui.showMenu();
      this.refreshMenuTheme();
      menuReady(paused => this.handlePlatformPause(paused));
      if (import.meta.env.MODE !== 'yandex') {
        onVkVisibility(hidden => {
          this.platformPaused = hidden;
          if (hidden) this.pauseAndMute();
          else this.music?.setGamePaused(this.blurred || this.state.phase === 'paused');
        });
      }
    }
  }

  private applyScheduledTheme(underwater: boolean): boolean {
    const theme = underwater ? 'sea' : getSeason();
    if (getTheme() === theme) return false;
    applyTheme(theme);
    this.game.config.backgroundColor.setFromRGB(Phaser.Display.Color.IntegerToRGB(getThemeColors().ground));
    return true;
  }

  private refreshMenuTheme(): void {
    if (this.state.phase !== 'menu') return;
    window.clearTimeout(this.underwaterMenuTimer);
    const status = currentUnderwaterStatus();
    if (this.applyScheduledTheme(status.active)) this.layout();
    this.ui.updateUnderwaterMenu(status);
    if (status.boundary !== undefined) {
      this.underwaterMenuTimer = window.setTimeout(() => this.refreshMenuTheme(), Math.max(0, status.boundary - Date.now()));
    }
  }

  private stopUnderwaterMenuUpdates(): void {
    window.clearTimeout(this.underwaterMenuTimer);
    this.underwaterMenuTimer = undefined;
    document.removeEventListener('visibilitychange', this.onMenuVisibility);
  }

  update(_time: number, delta: number): void {
    if (this.state.phase !== 'playing' || this.state.lives === 0) return;
    const intro = this.pendingEventIntro;
    if (intro) {
      this.pendingEventIntro = undefined;
      if (intro === this.gardenEvents.current) this.ui.showGardenEventIntro(intro.type);
    }
    if (this.gardenEvents.prepare(this.mouseAppearances)) this.showEventWarning();
    this.visitors.update(this.state.gameStage, this.mouseAppearances, delta, !this.gardenEvents.current);
    this.eventEffects.update(delta, this.activeGardenEvent);
    this.decor.update(delta);
  }

  private layout(): void {
    const { width, height } = this.frameGame();
    this.field.resize(width, height);
    this.refreshGardenDecor();
    this.eventEffects.resize(this.field.gardenBounds);
    this.visitors.resize(this.field.gardenBounds);
    this.ui.resize(width, height, this.field.gardenBounds);
    this.updateBlockIndicators();
    this.ui.updatePredictions(this.predictionsRemaining);
    this.ui.updateClover(this.cloverRemaining);
    this.ui.updateFlower(this.flowerActive);
    this.updateEventPresentation();
    if (this.state.phase !== 'gameover') this.updateTaskProgress();
  }

  private frameGame() {
    const { canvasBounds, displayScale } = this.scale;
    const { width: screenWidth, height: screenHeight } = canvasBounds;
    const portrait = screenWidth < screenHeight;
    const compact = !portrait && screenHeight < 480;
    const width = portrait ? 480 : compact ? 800 : 960;
    const height = portrait ? 760 : compact ? 500 : 640;
    const header = this.state.phase === 'menu' || this.state.phase === 'gameover' ? 0 : PAUSE_HEADER_HEIGHT;
    const gameHeight = Math.max(1, screenHeight - header);
    const zoom = Math.min(screenWidth / width, gameHeight / height);
    const headerPixels = Math.round(header * displayScale.y);
    this.cameras.main.setViewport(0, headerPixels, this.scale.width, Math.max(1, this.scale.height - headerPixels))
      .setZoom(zoom * displayScale.x, zoom * displayScale.y)
      .centerOn(width / 2, height / 2);
    this.ui.positionPauseButton((gameHeight - height * zoom) / 2 + 6, (screenWidth - width * zoom) / 2 + 12);
    return { width, height };
  }

  private refreshGardenDecor(): void {
    this.decor.resize(this.field.gardenBounds, this.progress.snapshot);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.state.phase !== 'playing') return;
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    if (this.field.isBlockedAt(point.x, point.y) || this.field.isPredictionAt(point.x, point.y)) return;
    const item = this.field.findItem(point.x, point.y);
    if (item) {
      this.collectUsefulItem(item);
      return;
    }
    const hole = this.field.findMouse(point.x, point.y);
    if (hole) {
      this.hitMouse(hole);
    } else {
      const emptyHole = this.field.findEmptyHole(point.x, point.y);
      if (emptyHole) this.handleMistake(emptyHole, 'empty');
    }
  }

  private handlePauseKey(event: KeyboardEvent): void {
    if (event.repeat || (event.code !== 'KeyP' && event.code !== 'Escape')) return;
    if (this.state.phase !== 'playing' && this.state.phase !== 'transition' &&
      this.state.phase !== 'paused') return;
    event.preventDefault();
    if (this.state.phase === 'playing' || this.state.phase === 'transition') this.pauseGame();
    else this.resumeGame();
  }

  private startGame(restartFrom?: AnalyticsRun): void {
    if (this.state.phase !== 'menu' || this.platformPaused) return;
    this.stopUnderwaterMenuUpdates();
    if (this.applyScheduledTheme(currentUnderwaterStatus().active)) this.layout();
    this.unlockAudio();
    const progress = this.progress.snapshot;
    this.partyTask = this.progress.startTask();
    this.field.mouseLook = progress.selectedLook;
    this.bestScoreAtGameStart = progress.bestScore;
    this.hadRecordAtGameStart = progress.hasBestScore;
    this.showedRecordNotification = false;
    this.field.setStage(1);
    this.state.start();
    const run = this.run = new AnalyticsRun();
    restartFrom?.track('restart', { next_run_id: run.id });
    run.track('game_start', {
      run_number: run.number,
      first_garden_reward_unlocked: progress.unlockedRewards.includes(FIRST_GARDEN_REWARD),
    });
    this.frameGame();
    this.ui.start();
    this.updateTaskProgress();
    this.scheduleSpawns();
    if (document.hidden) this.pauseGame();
    else {
      this.spawnMouse();
      gameplay(true);
    }
  }

  private restartAfterDefeat(): void {
    if (this.state.phase !== 'gameover' || !this.run || this.platformPaused) return;
    this.unlockAudio();
    const restartFrom = this.run;
    this.run = undefined;
    this.scene.restart({ restartFrom });
  }

  private handleBlur(): void {
    this.blurred = true;
    this.pauseAndMute();
  }

  private handleFocus(): void {
    this.blurred = false;
    this.music?.setGamePaused(this.platformPaused || this.state.phase === 'paused');
  }

  private pauseAndMute(): void {
    if (this.state.phase === 'playing' || this.state.phase === 'transition') {
      this.pauseGame();
      return;
    }
    this.stopSignal();
    this.stopMouseSound();
    this.music?.setGamePaused(true);
  }

  private handlePlatformPause(paused: boolean): void {
    this.platformPaused = paused;
    if (paused) {
      this.resumeAfterPlatform = this.state.phase === 'playing' || this.state.phase === 'transition';
      this.pauseAndMute();
    } else if (this.resumeAfterPlatform) {
      this.resumeAfterPlatform = false;
      this.resumeGame(true);
      if (document.hidden || this.blurred) gameplay(false);
    } else if (!this.blurred && this.state.phase !== 'paused') {
      this.music?.setGamePaused(false);
    }
  }

  private pauseGame(): void {
    const phase = this.state.phase;
    if (phase !== 'playing' && phase !== 'transition') return;
    this.state.pause();
    // Для game_api_pause/resume SDK сам отправляет stop/start.
    if (!this.platformPaused) gameplay(false);
    this.music?.setGamePaused(true);
    this.run?.pause();
    this.time.paused = true;
    this.stopSignal();
    this.stopMouseSound();
    this.pausedTweens = this.tweens.getTweens().filter(tween => !tween.isPaused());
    this.pausedTweens.forEach(tween => tween.pause());
    this.ui.showPause();
  }

  private resumeGame(fromPlatform = false): void {
    if (this.state.phase !== 'paused' || document.hidden || this.platformPaused || this.blurred) return;
    this.unlockAudio();
    this.state.resume();
    if (!fromPlatform) gameplay(true);
    this.music?.setGamePaused(false);
    this.run?.resume();
    this.ui.hideOverlay();
    this.time.paused = false;
    this.pausedTweens.forEach(tween => tween.resume());
    this.pausedTweens = [];
  }

  private scheduleSpawns(): void {
    const warn = this.state.gameStage >= 4 ? () => this.warnAboutMouse() : undefined;
    this.field.scheduleSpawns(this.spawnIntervalMs, () => this.spawnMouse(), warn);
  }

  private get activeGardenEvent() {
    const event = this.gardenEvents.current;
    return event?.status === 'active' ? event.type : undefined;
  }

  private get spawnIntervalMs(): number {
    const interval = this.state.spawnIntervalMs *
      (this.activeGardenEvent === 'invasion' ? GARDEN_EVENTS.invasionSpawnMultiplier : 1);
    return this.predictionsRemaining > 0 && this.state.gameStage >= 4 ? Math.max(interval, BALANCE.glassesWarningMs) : interval;
  }

  private get goldenLimit(): number {
    return this.activeGardenEvent === 'goldRush' ? GARDEN_EVENTS.goldRushGoldenLimit : GARDEN_EVENTS.normalGoldenLimit;
  }

  private warnAboutMouse(): void {
    if (this.state.phase !== 'playing' || this.predictionsRemaining === 0) return;
    this.field.reserveMouse(this.chooseMouseType(), this.cloverRemaining, this.flowerActive, this.goldenLimit);
  }

  private spawnMouse(): void {
    if (this.state.phase !== 'playing' || this.state.lives === 0) return;
    const visibleMs = this.state.mouseVisibleMs;
    if (this.field.predictedType) this.field.spawnPredictedMouse(visibleMs);
    else this.field.spawnMouse(visibleMs, this.chooseMouseType(),
      this.cloverRemaining, this.flowerActive, this.goldenLimit);
  }

  private handleMouseExpired(hole: Hole, losesLife: boolean): void {
    if (losesLife) {
      this.handleMistake(hole, 'miss');
    } else {
      this.resolveMouse(hole, 'escaped');
      this.field.clearMouse(hole);
    }
  }

  private chooseMouseType(): MouseType {
    if (this.state.gameStage < 2) return 'normal';

    const { normal, decoy, golden, helmet } = this.activeGardenEvent === 'goldRush'
      ? GARDEN_EVENTS.goldRushMouseWeights : BALANCE.phase2MouseChances;
    const roll = Math.random() * (normal + decoy + golden + helmet);
    if (roll < normal) return 'normal';
    if (roll < normal + decoy) return 'decoy';
    if (roll < normal + decoy + golden) return 'golden';
    if (roll < normal + decoy + golden + helmet) return 'helmet';
    return 'normal';
  }

  private hitMouse(hole: Hole): void {
    if (this.state.phase !== 'playing' || hole.mouse === null) return;
    if (hole.mouseType === 'friendly') {
      const restored = this.state.restoreLife(this.mouseAppearances, BALANCE.friendlyMouseLifeGain);
      this.resolveMouse(hole, 'friendly_collected');
      this.field.clearMouse(hole, true);
      this.ui.showLifeRestored(hole.x, hole.y, restored);
      return;
    }
    if (hole.mouseType === 'decoy') {
      this.handleMistake(hole, 'decoy');
      if (!hole.mouse) this.playMouseSound('decoy');
      return;
    }

    if (hole.mouseType === 'helmet' && !hole.helmetRemoved) {
      this.field.removeHelmet(hole);
      this.state.registerHelmetHit();
      this.ui.showHelmetHint(hole.x, hole.y);
      this.playMouseSound('helmet');
      return;
    }

    if (hole.mouseType === 'golden') {
      this.ui.showGoldenHit(hole.x, hole.y);
      this.rewardMouse(hole, BALANCE.goldenHitPoints);
      return;
    }

    const points = hole.mouseType === 'helmet'
      ? BALANCE.helmetHitPoints : BALANCE.hitPoints;
    this.rewardMouse(hole, points);
  }

  private rewardMouse(hole: Hole, basePoints: number): void {
    if (hole.mouse === null) return;
    const phase = this.state.gameStage;
    const reward = this.state.hit(basePoints);
    if (!reward) return;
    this.resolveMouse(hole, 'caught', { phase });
    const type = hole.mouseType;
    if (type === 'normal' || type === 'golden' || type === 'helmet') this.partyTask?.count(type);
    this.partyTask?.recordScore(this.state.score);
    this.updateTaskProgress();
    this.progress.recordScore(this.state.score);
    const newRecord = this.hadRecordAtGameStart && !this.showedRecordNotification &&
      this.state.score > this.bestScoreAtGameStart;
    if (newRecord) this.showedRecordNotification = true;
    this.ui.updateScore(newRecord);
    const label = reward.coinBonus > 0
      ? `+${reward.points - reward.coinBonus} +${reward.coinBonus}` : `+${reward.points}`;
    this.ui.feedback(hole.x, hole.y, label, getThemeColors().buttonPressed);
    if (reward.coinBonus > 0) this.ui.showCoinSpent();
    this.field.clearMouse(hole, true);
    this.playMouseSound('caught');
    if (reward.enteredPhase) this.startPhaseTransition(phase, reward.enteredPhase);
    if (this.state.streak === BALANCE.streakThreshold) this.ui.showStreakNotice(true);
    else this.ui.updateStreak();
  }

  private resolveMouse(hole: Hole, result: MouseResult, {
    phase = this.state.gameStage, shield_absorbed = false, lives_lost = 0,
  } = {}): void {
    if (hole.mouse === null || hole.mouseType === null) return;
    const mouseId = this.mouseIds.get(hole.mouse);
    if (!mouseId) return;
    this.mouseIds.delete(hole.mouse);
    const event = this.activeGardenEvent;
    this.run?.track('mouse_resolved', {
      mouse_id: mouseId, mouse_type: hole.mouseType, phase,
      active_event: event === 'goldRush' ? 'gold_rush' : event ?? 'none',
      result, shield_absorbed, lives_lost,
    });
  }

  private startPhaseTransition(previousStage: GameStage, stage: TransitionStage): void {
    if (this.eventWarningTimer) this.eventWarningTimer.paused = true;
    this.stopSignal();
    this.updateEventPresentation();
    this.eventEffects.setSuspended(true);
    this.visitors.hide();
    this.field.clearMice(true);
    this.field.setItemsVisible(false);
    this.field.setStage(stage);
    this.field.shake(BALANCE.phaseShakeMs, BALANCE.phaseShakeAmplitude);
    this.ui.showStage(stage);
    this.ui.showPhaseTransition(stage);
    this.playPhaseSignal(stage);
    this.phaseTransitionTimer = this.time.delayedCall(BALANCE.phaseTransitionMs, () => {
      this.phaseTransitionTimer = undefined;
      if (!this.state.finishPhaseTransition()) return;
      this.ui.hidePhaseTransition();
      if (previousStage === 1) {
        this.visitors.startCounting(this.mouseAppearances);
        this.gardenEvents.startCounting(this.mouseAppearances);
      }
      if (previousStage < 3 && stage >= 3) {
        this.nextItemAt = this.mouseAppearances + BALANCE.phase3FirstItemAppearances;
      }
      this.field.setItemsVisible(true);
      if (this.eventWarningTimer) this.eventWarningTimer.paused = false;
      this.updateEventPresentation();
      this.eventEffects.setSuspended(false);
      this.ui.updateStreak();
      this.tryPendingFieldActions();
      this.scheduleSpawns();
      if (stage < 4) this.spawnMouse();
    });
  }

  private handleMouseAppeared(hole: Hole, predicted: boolean, convertedByClover: boolean): void {
    if (this.state.phase !== 'playing' || this.state.lives === 0) return;
    // Сначала учитываем мышь, затем обновляем действующие эффекты и предлагаем предмет.
    // Новые сроки считаются от уже обновлённого числа появлений.
    this.mouseAppearances++;
    if (this.run && hole.mouse) this.mouseIds.set(hole.mouse, `${this.run.id}:mouse:${this.mouseAppearances}`);
    if (hole.mouseType === 'friendly') {
      this.flowerActive = false;
      this.ui.updateFlower(false);
      this.ui.showFriendlyMouse();
    }
    if (predicted && this.predictionsRemaining > 0) {
      this.predictionsRemaining--;
      if (this.predictionsRemaining === 0) this.field.setSpawnInterval(this.spawnIntervalMs);
      this.ui.updatePredictions(this.predictionsRemaining);
    }
    if (convertedByClover && this.cloverRemaining > 0) {
      this.cloverRemaining--;
      this.ui.updateClover(this.cloverRemaining);
      this.ui.showCloverTransformation(hole.x, hole.y);
    }
    this.advanceHoleBlock();
    this.advanceActiveItem();
    this.tryOfferItem();
    const event = this.gardenEvents.current;
    if (event?.status === 'active') {
      this.eventEffects.onMouseAppeared(event.type, hole);
      this.gardenEvents.onMouseAppeared(this.mouseAppearances);
      if (!this.gardenEvents.current) {
        this.eventEffects.clear();
        this.field.setSpawnInterval(this.spawnIntervalMs);
      }
      this.updateEventPresentation();
    }
  }

  private showEventWarning(): void {
    this.updateEventPresentation();
    this.eventWarningTimer = this.time.delayedCall(GARDEN_EVENTS.warningMs, () => {
      this.eventWarningTimer = undefined;
      this.gardenEvents.activate();
      this.updateEventPresentation();
      const event = this.gardenEvents.current;
      if (event?.status !== 'active') return;
      // Показ ждёт игрового кадра без перехода фазы, а событие уже действует.
      this.pendingEventIntro = event;
      this.eventEffects.start(event.type);
      if (event.type === 'invasion') {
        const { durationMs, amplitude } = GARDEN_EVENT_EFFECTS.invasion.shake;
        this.field.shake(durationMs, amplitude, 1);
        this.field.setSpawnInterval(this.spawnIntervalMs);
        this.playSignal(GARDEN_EVENTS.invasionSignalFrequencies, GARDEN_EVENTS.invasionSignalMs,
          () => this.state.phase === 'playing' && this.gardenEvents.current === event);
      }
    });
  }

  private updateEventPresentation(): void {
    const event = this.gardenEvents.current;
    this.ui.updateGardenEvent(event);
    this.field.setEventAccent(event?.status === 'active' ? event.type : undefined);
  }

  private tryPendingFieldActions(freedHole?: Hole): void {
    if (this.state.phase !== 'playing' || this.state.gameStage < 3 || this.state.lives === 0) return;
    if (this.holeBlock) {
      if (this.holeBlock.holes.length < this.holeBlock.target) this.fillBlockGroup(freedHole);
    } else {
      this.tryOfferItem(freedHole);
    }
  }

  private tryOfferItem(freedHole?: Hole): void {
    if (this.state.phase !== 'playing' || this.state.gameStage < 3 || this.state.lives === 0) return;
    if (this.nextItemAt === undefined || this.mouseAppearances < this.nextItemAt || this.activeItem ||
      this.holeBlock) return;

    const choices = availableItems(this.state.gameStage, {
      canOfferHealing: this.state.canOfferHealing(this.mouseAppearances),
      hasShield: this.state.hasShield,
      hasCoinBonus: this.state.hasCoinBonus,
      hasFlowerCharge: this.flowerActive || this.field.predictedType === 'friendly',
    });
    if (choices.length === 0) {
      this.scheduleNextItem();
      return;
    }
    const hole = this.field.spawnUsefulItem(() => drawUsefulItem(choices), freedHole);
    if (!hole) return; // Наступивший срок остаётся в силе до освобождения норы.
    this.nextItemAt = undefined;
    const id = analyticsId();
    this.activeItem = { hole, id, expiresAt: this.mouseAppearances + BALANCE.usefulItemVisibleAppearances };
    this.field.updateItemCount(hole, BALANCE.usefulItemVisibleAppearances);
    if (hole.itemType) {
      this.run?.track('item_spawned', { item_id: id, item_type: hole.itemType, phase: this.state.gameStage });
    }
  }

  private advanceActiveItem(): void {
    if (!this.activeItem) return;
    const { hole, expiresAt } = this.activeItem;
    const remaining = expiresAt - this.mouseAppearances;
    if (remaining > 0) {
      this.field.updateItemCount(hole, remaining);
      return;
    }
    this.resolveUsefulItem(hole, 'missed');
    this.field.clearItem(hole);
    this.scheduleNextItem();
  }

  private scheduleNextItem(): void {
    if (this.holeBlock) return;
    const appearances = Phaser.Math.Between(BALANCE.usefulItemWaitMinAppearances, BALANCE.usefulItemWaitMaxAppearances);
    this.nextItemAt = this.mouseAppearances + appearances;
  }

  private collectUsefulItem(hole: Hole): void {
    const type = hole.itemType;
    if (!type || !this.resolveUsefulItem(hole, 'collected')) return;
    this.partyTask?.count('items');
    this.updateTaskProgress();
    this.nextItemAt = undefined;
    if (type === 'cheese' || type === 'bigCheese') {
      // Нора сыра участвует в случайном выборе вместе с другими свободными норами.
      this.field.clearItem(hole, { animate: false, notify: false });
      this.applyCheese(BALANCE.cheeseBlockedHoles[type]);
      if (type === 'bigCheese') this.ui.showBigCheeseNotice();
      return;
    }

    this.field.clearItem(hole, { animate: type === 'heart' });
    if (type === 'shield') {
      this.ui.showShieldPickup(this.state.activateShield());
    } else if (type === 'glasses') {
      this.predictionsRemaining = BALANCE.glassesPredictions;
      this.field.setSpawnInterval(this.spawnIntervalMs);
      this.ui.updatePredictions(this.predictionsRemaining);
      this.ui.showGlassesPickup();
    } else if (type === 'clover') {
      this.cloverRemaining = BALANCE.cloverConversions;
      this.ui.updateClover(this.cloverRemaining);
      this.ui.showCloverPickup();
    } else if (type === 'coin') {
      this.state.activateCoinBonus();
      this.ui.showCoinPickup();
    } else if (type === 'flower') {
      this.flowerActive = true;
      this.ui.updateFlower(true);
      this.ui.showFlowerPickup();
    } else {
      this.ui.showLifeRestored(hole.x, hole.y, this.state.restoreLife(this.mouseAppearances));
    }
    this.scheduleNextItem();
  }

  private resolveUsefulItem(hole: Hole, result: 'collected' | 'missed'): boolean {
    const item = this.activeItem;
    if (item?.hole !== hole || !hole.itemType) return false;
    this.activeItem = undefined;
    this.run?.track('item_resolved', {
      item_id: item.id, item_type: hole.itemType, phase: this.state.gameStage, result,
    });
    return true;
  }

  private updateTaskProgress(): void {
    this.ui.updateTask(this.partyTask?.task, this.partyTask?.preview(this.state.score, this.state.bestStreak) ?? 0);
  }

  private applyCheese(target: number): void {
    const group = this.holeBlock ??= { holes: [], target };
    group.target = Math.max(group.target, target);
    if (group.expiresAt !== undefined) group.expiresAt = this.mouseAppearances + BALANCE.cheeseBlockAppearances;
    this.fillBlockGroup();
  }

  private fillBlockGroup(freedHole?: Hole): void {
    const group = this.holeBlock;
    if (!group) return;
    while (group.holes.length < group.target) {
      const hole = this.field.blockHole(freedHole);
      if (!hole) break;
      group.holes.push(hole);
      if (freedHole) break;
    }
    const firstHole = group.holes[0];
    if (firstHole && group.expiresAt === undefined) {
      group.expiresAt = this.mouseAppearances + BALANCE.cheeseBlockAppearances;
      if (group.target === BALANCE.cheeseBlockedHoles.cheese) {
        this.ui.feedback(firstHole.x, firstHole.y, themeText('holeBlocked'), getThemeColors().buttonPressed);
      }
    }
    this.updateBlockIndicators();
  }

  private advanceHoleBlock(): void {
    const group = this.holeBlock;
    if (group?.expiresAt === undefined) return;
    if (this.mouseAppearances >= group.expiresAt) {
      this.holeBlock = undefined;
      for (const hole of group.holes) this.field.unblockHole(hole);
      this.scheduleNextItem();
    }
    this.updateBlockIndicators();
  }

  private updateBlockIndicators(): void {
    const group = this.holeBlock;
    const remaining = group?.expiresAt === undefined ? undefined : group.expiresAt - this.mouseAppearances;
    if (group && remaining !== undefined) {
      for (const hole of group.holes) this.field.updateBlockCount(hole, remaining);
    }
    this.ui.updateBlockGroup(group?.holes.length, remaining);
  }

  private resetAppearanceEffects(): void {
    this.eventWarningTimer?.remove();
    this.eventWarningTimer = undefined;
    this.pendingEventIntro = undefined;
    this.gardenEvents.reset();
    this.eventEffects.clear();
    this.stopSignal();
    this.stopMouseSound();
    this.visitors.clear();
    this.mouseAppearances = 0;
    this.predictionsRemaining = 0;
    this.cloverRemaining = 0;
    this.flowerActive = false;
    this.nextItemAt = undefined;
    this.activeItem = undefined;
    this.holeBlock = undefined;
  }

  private playPhaseSignal(stage: TransitionStage): void {
    this.playSignal(stage >= 4 ? [523, 659, 784] : [460, 680], BALANCE.phaseSignalMs,
      () => this.state.phase === 'transition' && this.state.gameStage === stage);
  }

  private toggleSound(): void {
    this.soundEnabled = !this.soundEnabled;
    if (!this.soundEnabled) {
      this.stopSignal();
      this.stopMouseSound();
    }
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, this.soundEnabled ? 'on' : 'off');
    } catch {
      // Выбор уже применён для текущей страницы.
    }
  }

  private getAudioContext(): AudioContext | undefined {
    if (typeof AudioContext === 'undefined') return;
    if (!this.audioContext) {
      const context = this.audioContext = new AudioContext();
      this.events.once(Phaser.Scenes.Events.DESTROY, () => {
        void context.close().catch(() => undefined);
      });
      void this.loadBubblePop(context);
    }
    return this.audioContext;
  }

  private async loadBubblePop(context: AudioContext): Promise<void> {
    try {
      const response = await fetch(bubblePopUrl);
      if (response.ok) this.bubblePop = await context.decodeAudioData(await response.arrayBuffer());
    } catch {
      // Если MP3 недоступен, поимка проходит без звука.
    }
  }

  private unlockAudio(): void {
    if (!this.soundEnabled) return;
    try {
      const context = this.getAudioContext();
      if (context && context.state !== 'running' && context.state !== 'closed') {
        void context.resume().catch(() => undefined);
      }
    } catch {
      // Игра работает и без доступного аудио.
    }
  }

  private playSignal(frequencies: readonly number[], durationMs: number, isCurrent: () => boolean): void {
    if (!this.soundEnabled || !BALANCE.phaseSignalSoundEnabled) return;
    try {
      const context = this.getAudioContext();
      if (!context) return;
      const run = this.run;
      const play = () => {
        if (!this.soundEnabled || this.run !== run || context.state !== 'running' || !isCurrent()) return;
        this.stopSignal();
        this.signalOscillator = this.playTone(context, { frequencies, durationMs, attackMs: 25, gain: 0.12, wave: 'sine' }, oscillator => {
          if (this.signalOscillator === oscillator) this.signalOscillator = undefined;
        });
      };
      if (context.state === 'suspended') {
        void context.resume().then(play).catch(() => undefined);
      } else {
        play();
      }
    } catch {
      // Сбой воспроизведения не прерывает партию.
    }
  }

  private playMouseSound(kind: keyof typeof MOUSE_SOUNDS | 'caught'): void {
    const context = this.audioContext;
    // Удар со спящим аудио не ставится в очередь на потом.
    if (!this.soundEnabled || context?.state !== 'running') return;
    try {
      this.stopMouseSound();
      const onEnded = (source: AudioScheduledSourceNode) => {
        if (this.mouseSound === source) this.mouseSound = undefined;
      };
      if (kind === 'caught') {
        if (this.bubblePop) this.mouseSound = this.playBubblePop(context, this.bubblePop, onEnded);
      } else {
        this.mouseSound = this.playTone(context, MOUSE_SOUNDS[kind], onEnded);
      }
    } catch {
      // Сбой воспроизведения не влияет на попадание.
    }
  }

  private playBubblePop(context: AudioContext, buffer: AudioBuffer,
    onEnded: (source: AudioBufferSourceNode) => void): AudioBufferSourceNode {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => {
      source.disconnect();
      onEnded(source);
    };
    source.start();
    return source;
  }

  private playTone(context: AudioContext, tone: Tone, onEnded: (oscillator: OscillatorNode) => void): OscillatorNode {
    const now = context.currentTime;
    const duration = tone.durationMs / 1_000;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    if (typeof tone.wave === 'string') {
      oscillator.type = tone.wave;
    } else {
      oscillator.setPeriodicWave(context.createPeriodicWave(new Float32Array(tone.wave.length), new Float32Array(tone.wave)));
    }
    oscillator.frequency.setValueAtTime(tone.frequencies[0], now);
    tone.frequencies.slice(1).forEach((frequency, index) => {
      oscillator.frequency.linearRampToValueAtTime(frequency, now + duration * (index + 1) / 2);
    });
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(tone.gain, now + tone.attackMs / 1_000);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(volume);
    volume.connect(context.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      volume.disconnect();
      onEnded(oscillator);
    };
    oscillator.start(now);
    oscillator.stop(now + duration);
    return oscillator;
  }

  private stopSignal(): void {
    this.signalOscillator?.stop();
    this.signalOscillator = undefined;
  }

  private stopMouseSound(): void {
    this.mouseSound?.stop();
    this.mouseSound = undefined;
  }

  private handleMistake(hole: Hole, kind: 'miss' | 'decoy' | 'empty'): void {
    const losesLife = kind !== 'empty';
    if (losesLife && hole.mouse === null) return;
    const livesBefore = this.state.lives;
    const outcome = this.state.applyMistake(losesLife, kind !== 'miss');
    if (!outcome) return;
    if (kind === 'decoy') this.partyTask?.invalidateScore('scoreWithoutDecoys');
    if (this.state.lives < livesBefore) this.partyTask?.invalidateScore('scoreWithoutLifeLoss');
    this.updateTaskProgress();

    if (losesLife) {
      const damage = { shield_absorbed: outcome.protected, lives_lost: livesBefore - this.state.lives };
      this.resolveMouse(hole, kind === 'decoy' ? 'decoy_clicked' : 'escaped', damage);
      if (kind === 'decoy') {
        this.run?.track('decoy_clicked', { ...damage, phase: this.state.gameStage, lives_remaining: this.state.lives });
      }
      this.field.clearMouse(hole, kind === 'decoy');
    }
    if (outcome.protected) {
      this.ui.showShieldSaved();
      return;
    }

    if (this.state.lives === 0) {
      this.endGame();
      return;
    }

    if (losesLife) {
      this.ui.showMiss();
      if (kind === 'decoy') this.ui.showDecoyWarning();
      this.ui.feedback(hole.x, hole.y, '−♥', COLORS.pink);
    }
    if (outcome.brokeStreak) this.ui.showStreakNotice(false);
  }

  private endGame(): void {
    const durationSec = this.run?.durationSec ?? 0;
    const result = finishRound(this.state, this.progress, this.partyTask,
      this.hadRecordAtGameStart ? this.bestScoreAtGameStart : undefined);
    if (!result) return;
    gameplay(false);
    this.run?.pause();
    for (const rewardId of result.gardenRewards) {
      this.run?.track('garden_reward_unlocked', {
        reward_id: rewardId, total_points: result.totalPoints, is_first_reward: rewardId === FIRST_GARDEN_REWARD,
      });
    }
    this.run?.track('game_over', {
      score: result.score, phase: result.gameStage, best_streak: result.bestStreak,
      duration_sec: durationSec, outcome: 'defeat',
      first_garden_reward_unlocked: this.progress.snapshot.unlockedRewards.includes(FIRST_GARDEN_REWARD),
    });
    this.phaseTransitionTimer?.remove();
    this.phaseTransitionTimer = undefined;
    this.resetAppearanceEffects();
    this.updateEventPresentation();
    this.updateBlockIndicators();
    this.ui.updateShield();
    this.ui.updateCoin();
    this.ui.updatePredictions(0);
    this.ui.updateClover(0);
    this.ui.updateFlower(false);
    this.ui.hidePhaseTransition();
    this.partyTask = undefined;
    this.updateTaskProgress();
    this.refreshGardenDecor();
    this.field.clearAll();
    this.frameGame();
    this.ui.showGameOver(result);
  }

  private cleanup(): void {
    this.stopUnderwaterMenuUpdates();
    this.run = undefined;
    this.partyTask = undefined;
    this.phaseTransitionTimer?.remove();
    this.phaseTransitionTimer = undefined;
    this.resetAppearanceEffects();
    this.state.clearShield();
    this.state.clearCoinBonus();
    this.input.off('pointerdown', this.handlePointerDown, this);
    this.input.keyboard?.off('keydown', this.handlePauseKey, this);
    this.game.events.off(Phaser.Core.Events.HIDDEN, this.pauseGame, this);
    this.game.events.off(Phaser.Core.Events.BLUR, this.handleBlur, this);
    this.game.events.off(Phaser.Core.Events.FOCUS, this.handleFocus, this);
    this.scale.off('resize', this.layout, this);
    this.time.paused = false;
    this.pausedTweens = [];
    this.field.dispose();
    this.decor.destroy();
    this.ui.dispose();
  }
}
