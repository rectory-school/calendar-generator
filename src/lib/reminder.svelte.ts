/** Whether to remind the user to keep the calendar, set after a PDF download */
export const reminder = $state({ show: false });

/** " (⌘D)" or " (Ctrl+D)"; blank on phones and tablets, which have no shortcut */
export function bookmarkShortcut(): string {
  const agent = navigator.userAgent;
  // iPadOS says it's a Mac, but has a touch screen
  if (/Android|iPhone|iPad/.test(agent) || navigator.maxTouchPoints > 1 && /Mac/.test(agent)) return "";
  return /Mac/.test(agent) ? " (⌘D)" : " (Ctrl+D)";
}
