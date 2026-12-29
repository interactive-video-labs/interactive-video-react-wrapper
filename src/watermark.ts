import type { PlayerProtectionWatermarkConfig } from './types';

export function syncPlayerWatermark(
  rootContainer: HTMLElement | null,
  watermark: PlayerProtectionWatermarkConfig | undefined
): void {
  const playerContainer = rootContainer?.querySelector<HTMLElement>(
    '.ivl-player-container'
  );
  if (!playerContainer) return;

  const existingWatermark = playerContainer.querySelector<HTMLElement>(
    '.ivl-player-watermark'
  );

  if (!watermark?.enabled) {
    existingWatermark?.remove();
    return;
  }

  const opacity = watermark.opacity ?? 0.15;
  if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
    throw new RangeError(
      'protection.watermark.opacity must be between 0 and 1.'
    );
  }

  const watermarkElement = existingWatermark ?? document.createElement('div');
  watermarkElement.className = 'ivl-player-watermark';
  watermarkElement.textContent = watermark.text;
  watermarkElement.setAttribute('aria-hidden', 'true');
  watermarkElement.style.opacity = String(opacity);

  if (!existingWatermark) {
    playerContainer.appendChild(watermarkElement);
  }
}
