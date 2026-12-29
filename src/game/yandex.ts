interface GamesSDK {
  environment: { i18n: { lang: string } };
  features: {
    LoadingAPI?: { ready(): void };
    GameplayAPI?: { start(): void; stop(): void };
  };
  on(event: 'game_api_pause' | 'game_api_resume', handler: () => void): void;
}

let sdk: GamesSDK | undefined;
let paused = false;
let onPauseChange: ((paused: boolean) => void) | undefined;

export async function initYandex(): Promise<string | undefined> {
  if (import.meta.env.MODE !== 'yandex') return;
  const { YaGames } = window as Window & { YaGames?: { init(): Promise<GamesSDK> } };
  if (!YaGames) return;
  try {
    sdk = await YaGames.init();
    sdk.on('game_api_pause', () => setPaused(true));
    sdk.on('game_api_resume', () => setPaused(false));
    return sdk.environment.i18n.lang;
  } catch (error) {
    console.warn('Яндекс Игры SDK', error);
    return undefined;
  }
}

function setPaused(value: boolean): void {
  if (paused === value) return;
  paused = value;
  onPauseChange?.(value);
}

// Подписки SDK живут всю сессию, сцена Phaser может перезапускаться.
export function menuReady(handler: (paused: boolean) => void): void {
  if (!sdk || onPauseChange) return;
  onPauseChange = handler;
  if (paused) handler(true);
  sdk.features.LoadingAPI?.ready();
}

export function gameplay(active: boolean): void {
  const api = sdk?.features.GameplayAPI;
  if (active) api?.start();
  else api?.stop();
}
