export const MIN_SIDEBAR_WIDTH = 340;
export const DEFAULT_SIDEBAR_WIDTH = 360;
export const MAX_SIDEBAR_WIDTH = 540;

export function clampSidebarWidth(width) {
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, width));
}
