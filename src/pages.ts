import bridge from '@vkontakte/vk-bridge';
import { setVkHidden } from './game/vk';

const params = new URLSearchParams(location.search);
if (bridge.isWebView() || (bridge.isIframe() && params.has('vk_app_id'))) {
  bridge.subscribe(({ detail }) => {
    if (detail.type === 'VKWebAppViewHide') setVkHidden(true);
    if (detail.type === 'VKWebAppViewRestore') setVkHidden(false);
  });
  void bridge.send('VKWebAppInit', {}).catch(error => console.warn('VKWebAppInit', error));
}

// Начинаем загрузку Phaser и шрифтов после отправки Init, не ожидая ответа.
void import('./main');
