import type { IVLabsPlayer } from '@interactive-video-labs/core';
import type {
  AnalyticsEvent,
  AnalyticsPayload,
  LiveSyncEvent,
  LiveSyncStatusEvent,
} from '@interactive-video-labs/core';

export const ANALYTICS_EVENTS: AnalyticsEvent[] = [
  'PLAYER_LOADED',
  'VIDEO_STARTED',
  'VIDEO_PAUSED',
  'CUE_LOADED',
  'CUE_TRIGGERED',
  'INTERACTION_SHOWN',
  'INTERACTION_COMPLETED',
  'VIDEO_ENDED',
  'PLAYER_DESTROYED',
  'ERROR',
  'onCueEnter',
  'onPromptShown',
  'onInteractionSelected',
  'onBranchJump',
  'onSessionEnd',
];

export function registerPlayerEventHandlers(
  player: IVLabsPlayer,
  analyticsCallback: (
    event: AnalyticsEvent,
    payload?: AnalyticsPayload
  ) => void,
  liveSyncEventCallback: (event: LiveSyncEvent) => void,
  liveSyncStatusCallback: (event: LiveSyncStatusEvent) => void
): void {
  ANALYTICS_EVENTS.forEach((event) => {
    player.on(event, (payload?: AnalyticsPayload) =>
      analyticsCallback(event, payload)
    );
  });

  player.onLiveSyncEvent(liveSyncEventCallback);
  player.onLiveSyncStatus(liveSyncStatusCallback);
}
