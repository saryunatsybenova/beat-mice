import type bridge from '@vkontakte/vk-bridge';

const VK_APP_ID = '55006504';
const REWARD_AD = { ad_format: 'reward', use_waterfall: false } as const;
export const GARDEN_BONUS = 10;
let ads: typeof bridge | undefined;

export function enableVkAds(client: typeof bridge, appId: string | null): void {
  if (appId === VK_APP_ID) ads = client;
}

// Один результат партии хранит одну проверку и одну попытку показа, даже при повторном открытии.
export async function prepareGardenAd(grant: () => void) {
  const client = ads;
  if (!client) return;
  try {
    const check = await client.send('VKWebAppCheckNativeAds', { ...REWARD_AD });
    if (check.result !== true) return;
  } catch {
    return;
  }

  const show = async (): Promise<boolean> => {
    try {
      const response = await client.send('VKWebAppShowNativeAds', { ...REWARD_AD });
      if (response.result !== true) return false;
    } catch {
      return false;
    }
    grant();
    return true;
  };

  let attempt: Promise<boolean> | undefined;
  return {
    get attempt() { return attempt; },
    show: () => attempt ??= show(),
  };
}

// WebView может свернуться ещё до создания сцены.
let hidden = false;
let onChange: ((hidden: boolean) => void) | undefined;

export function setVkHidden(value: boolean): void {
  if (hidden === value) return;
  hidden = value;
  onChange?.(value);
}

export function onVkVisibility(handler: (hidden: boolean) => void): void {
  onChange = handler;
  if (hidden) handler(true);
}
