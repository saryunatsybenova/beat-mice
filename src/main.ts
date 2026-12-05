import './style.css';
import { createGame } from './game/config';
import { CHINESE_FONT, readLanguage } from './game/localization';
import { readTheme } from './game/theme';

readLanguage();
readTheme();
// Phaser растрирует текст при создании, поэтому грузим локальные начертания заранее.
void Promise.all([400, 700].map(weight => document.fonts.load(`${weight} 16px "${CHINESE_FONT}"`, '简体中文')))
  .catch(() => undefined)
  .then(() => createGame('game'));
