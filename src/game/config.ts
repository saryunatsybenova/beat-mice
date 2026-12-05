import Phaser from 'phaser';
import { GameScene } from './GameScene';
import { getThemeColors } from './theme';

const MAX_RENDER_PIXEL_RATIO = 2;

export function createGame(parent: string): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: 960,
    height: 640,
    backgroundColor: getThemeColors().ground,
    scene: [GameScene],
    scale: {
      mode: Phaser.Scale.NONE,
    },
    callbacks: {
      postBoot: game => {
        const host = game.canvas.parentElement!;
        let devicePixelRatio = window.devicePixelRatio;
        const resize = () => {
          devicePixelRatio = window.devicePixelRatio;
          const ratio = Math.min(devicePixelRatio || 1, MAX_RENDER_PIXEL_RATIO);
          const { width, height } = host.getBoundingClientRect();
          const pixelsWide = Math.round(width * ratio);
          const pixelsHigh = Math.round(height * ratio);
          if (!pixelsWide || !pixelsHigh) return;
          if (pixelsWide !== game.scale.width || pixelsHigh !== game.scale.height) {
            // Phaser обновляет renderer и пересчитывает координаты ввода по CSS-границам холста.
            game.scale.resize(pixelsWide, pixelsHigh);
          }
        };
        const observer = new ResizeObserver(resize);
        observer.observe(host);
        const checkDensity = () => {
          if (window.devicePixelRatio !== devicePixelRatio) resize();
        };
        resize();
        game.events.on(Phaser.Core.Events.PRE_STEP, checkDensity);
        game.events.once(Phaser.Core.Events.DESTROY, () => {
          observer.disconnect();
          game.events.off(Phaser.Core.Events.PRE_STEP, checkDensity);
        });
      },
    },
  };

  return new Phaser.Game(config);
}
