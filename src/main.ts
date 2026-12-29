import './style.css';
import { createGame } from './game/config';
import { CHINESE_FONT, readLanguage } from './game/localization';
import { readTheme } from './game/theme';
import { initYandex } from './game/yandex';

readTheme();
// Phaser растрирует текст при создании, поэтому грузим локальные начертания заранее.
const fonts = Promise.allSettled([400, 700].map(weight =>
  document.fonts.load(`${weight} 16px "${CHINESE_FONT}"`, '简体中文')));
void Promise.all([initYandex(), fonts]).then(([language]) => {
  readLanguage(language);
  createGame('game');
});
