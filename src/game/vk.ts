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
