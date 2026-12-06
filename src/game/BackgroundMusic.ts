import musicUrl from '../../background_music.mp3?url';

const MUSIC_STORAGE_KEY = 'whack-a-mouse.music';
const MUSIC_VOLUME = 0.12;

/** Один поток музыки на всё время жизни сцены, включая её перезапуски. */
export class BackgroundMusic {
  private track?: HTMLAudioElement;
  private source?: MediaElementAudioSourceNode;
  private volume?: GainNode;
  private interacted = false;
  private gamePaused = false;
  private active: boolean;

  constructor(private readonly host: HTMLElement, effectsEnabled: boolean,
    private readonly getContext: () => AudioContext | undefined) {
    this.active = effectsEnabled;
    try {
      const saved = localStorage.getItem(MUSIC_STORAGE_KEY);
      if (saved === 'on' || saved === 'off') this.active = saved === 'on';
      else this.save();
    } catch { /* Настройка доступна в памяти. */ }
    host.addEventListener('click', this.onInteraction, true);
    host.addEventListener('keydown', this.onInteraction, true);
    document.addEventListener('visibilitychange', this.sync);
  }

  get enabled(): boolean { return this.active; }

  setEnabled(enabled: boolean): void {
    this.active = enabled;
    this.save();
    this.sync();
  }

  setGamePaused(paused: boolean): void {
    this.gamePaused = paused;
    this.sync();
  }

  destroy(): void {
    this.host.removeEventListener('click', this.onInteraction, true);
    this.host.removeEventListener('keydown', this.onInteraction, true);
    document.removeEventListener('visibilitychange', this.sync);
    this.track?.pause();
    this.track?.removeAttribute('src');
    this.track?.load();
    this.source?.disconnect();
    this.volume?.disconnect();
  }

  private save(): void {
    try { localStorage.setItem(MUSIC_STORAGE_KEY, this.active ? 'on' : 'off'); } catch { /* Настройка доступна в памяти. */ }
  }

  private readonly onInteraction = (event: Event) => {
    if (!event.isTrusted) return;
    this.interacted = true;
    this.sync();
  };

  private readonly sync = () => {
    if (!this.active || !this.interacted || this.gamePaused || document.hidden) {
      if (this.track && !this.track.paused) this.track.pause();
      return;
    }
    const track = this.track ??= this.createTrack();
    const context = this.source?.context;
    if (context?.state === 'suspended' || context?.state === 'interrupted') {
      void (context as AudioContext).resume().catch(() => undefined);
    }
    if (track.paused) void track.play().catch(() => undefined);
  };

  private createTrack(): HTMLAudioElement {
    const track = new Audio(musicUrl);
    track.loop = true;
    track.volume = MUSIC_VOLUME;
    try {
      const context = this.getContext();
      if (context) {
        const volume = context.createGain();
        volume.gain.value = MUSIC_VOLUME;
        const source = context.createMediaElementSource(track);
        source.connect(volume).connect(context.destination);
        track.volume = 1;
        this.source = source;
        this.volume = volume;
      }
    } catch { /* Если Web Audio недоступен, остаётся громкость HTML Audio. */ }
    return track;
  }
}
