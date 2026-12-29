import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { IVLabsPlayer } from '@interactive-video-labs/core';
import type {
  CuePoint,
  LiveSyncClientMessage,
  PlayerConfig,
  Translations,
} from '@interactive-video-labs/core';
import { registerPlayerEventHandlers } from './events';
import type {
  InteractiveVideoHandle,
  InteractiveVideoProps,
  MediaRequestContext,
  PlayerProtectionConfig,
  ProtectionEvent,
  RefreshReason,
  StreamTokenRefreshContext,
} from './types';
import { syncPlayerWatermark } from './watermark';

const generateUniqueId = () =>
  `ivlabs-player-${Math.random().toString(36).slice(2, 9)}`;

type CorePlayerWithDeliveryExtras = IVLabsPlayer & {
  refreshStreamToken?: (reason?: RefreshReason) => Promise<void>;
  failoverCdn?: () => Promise<void>;
};

export const InteractiveVideo = forwardRef<
  InteractiveVideoHandle,
  InteractiveVideoProps
>(
  (
    {
      videoUrl,
      onAnalyticsEvent,
      onLiveSyncEvent,
      onLiveSyncStatus,
      cues,
      translations,
      protection,
      ...restOptions
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<IVLabsPlayer | null>(null);
    const uniqueIdRef = useRef<string>(generateUniqueId());

    const analyticsCallbackRef = useRef(onAnalyticsEvent);
    const liveSyncEventCallbackRef = useRef(onLiveSyncEvent);
    const liveSyncStatusCallbackRef = useRef(onLiveSyncStatus);
    const protectionRef = useRef<PlayerProtectionConfig | undefined>(
      protection
    );

    analyticsCallbackRef.current = onAnalyticsEvent;
    liveSyncEventCallbackRef.current = onLiveSyncEvent;
    liveSyncStatusCallbackRef.current = onLiveSyncStatus;
    protectionRef.current = protection;

    const streamTokenRefreshCallbackRef = useRef<
      NonNullable<PlayerProtectionConfig['onStreamTokenExpiring']>
    >((context: StreamTokenRefreshContext) => {
      const callback = protectionRef.current?.onStreamTokenExpiring;
      if (!callback) {
        return Promise.reject(
          new Error('Stream token refresh callback is not configured.')
        );
      }
      return callback(context);
    });

    const resolveMediaRequestRef = useRef<
      NonNullable<PlayerProtectionConfig['resolveMediaRequest']>
    >((context: MediaRequestContext) =>
      protectionRef.current?.resolveMediaRequest?.(context)
    );

    const protectionEventRef = useRef<
      NonNullable<PlayerProtectionConfig['onProtectionEvent']>
    >((event: ProtectionEvent) => {
      protectionRef.current?.onProtectionEvent?.(event);
    });

    const fallbackUrlsKey = useMemo(
      () =>
        JSON.stringify(
          (protection?.fallbackUrls ?? []).map((candidate) => ({
            id: candidate.id,
            url: candidate.url,
            expiresAt:
              candidate.expiresAt instanceof Date
                ? candidate.expiresAt.getTime()
                : candidate.expiresAt,
          }))
        ),
      [protection?.fallbackUrls]
    );

    const expiresAtKey =
      protection?.expiresAt instanceof Date
        ? protection.expiresAt.getTime()
        : protection?.expiresAt;

    useEffect(() => {
      if (!containerRef.current) return;

      const currentProtection = protectionRef.current;
      const coreProtection = currentProtection
        ? ({
            ...currentProtection,
            onStreamTokenExpiring: currentProtection.onStreamTokenExpiring
              ? streamTokenRefreshCallbackRef.current
              : undefined,
            resolveMediaRequest: currentProtection.resolveMediaRequest
              ? resolveMediaRequestRef.current
              : undefined,
            onProtectionEvent: currentProtection.onProtectionEvent
              ? protectionEventRef.current
              : undefined,
          } as unknown as PlayerConfig['protection'])
        : undefined;

      const playerConfig: PlayerConfig = {
        videoUrl,
        cues,
        translations,
        protection: coreProtection,
        ...restOptions,
      };

      try {
        const player = new IVLabsPlayer(uniqueIdRef.current, playerConfig);
        playerRef.current = player;

        registerPlayerEventHandlers(
          player,
          (event, payload) => analyticsCallbackRef.current?.(event, payload),
          (event) => liveSyncEventCallbackRef.current?.(event),
          (event) => liveSyncStatusCallbackRef.current?.(event)
        );

        syncPlayerWatermark(
          containerRef.current,
          protectionRef.current?.watermark
        );
      } catch (error) {
        console.error('Error initializing IVLabsPlayer:', error);
      }

      return () => {
        if (playerRef.current) {
          playerRef.current.destroy();
          playerRef.current = null;
        }
      };
    }, [
      videoUrl,
      cues,
      translations,
      expiresAtKey,
      fallbackUrlsKey,
      protection?.preventContextMenu,
      protection?.disableDownloadAttribute,
      protection?.disablePictureInPicture,
      protection?.blockSaveShortcut,
      protection?.refreshBeforeExpiryMs,
      protection?.prefetchLeadMs,
      protection?.cdnCooldownMs,
      protection?.maxUnauthorizedRetries,
      restOptions.subtitlesUrl,
      restOptions.locale,
      restOptions.autoplay,
      restOptions.loop,
      restOptions.debugger,
      restOptions.analyticsOptions,
      restOptions.interactions,
      restOptions.initialState,
      restOptions.decisionAdapterType,
      restOptions.decisionAdapter,
      restOptions.liveSync,
    ]);

    useEffect(() => {
      syncPlayerWatermark(containerRef.current, protection?.watermark);
    }, [
      protection?.watermark?.enabled,
      protection?.watermark?.text,
      protection?.watermark?.opacity,
    ]);

    useEffect(() => {
      if (playerRef.current && cues) {
        playerRef.current.loadCues(cues);
      }
    }, [cues]);

    useEffect(() => {
      if (playerRef.current && translations) {
        Object.entries(translations).forEach(([locale, localeTranslations]) => {
          playerRef.current?.loadTranslations(locale, localeTranslations);
        });
      }
    }, [translations]);

    useImperativeHandle(ref, () => ({
      getPlayer: () => playerRef.current,
      play: () => playerRef.current?.play(),
      pause: () => playerRef.current?.pause(),
      syncToLive: () => playerRef.current?.syncToLive(),
      getState: () => playerRef.current?.getState(),
      setLocale: (locale: string) => playerRef.current?.setLocale(locale),
      loadCues: (nextCues: CuePoint[]) => playerRef.current?.loadCues(nextCues),
      loadTranslations: (locale: string, localeTranslations: Translations) =>
        playerRef.current?.loadTranslations(locale, localeTranslations),
      getDecisionHistory: () =>
        playerRef.current?.getDecisionHistory() ?? Promise.resolve([]),
      clearDecisionHistory: () =>
        playerRef.current?.clearDecisionHistory() ?? Promise.resolve(),
      sendLiveSyncMessage: (message: LiveSyncClientMessage) =>
        playerRef.current?.sendLiveSyncMessage(message) ??
        Promise.reject(
          new Error('Live sync is not configured for this player.')
        ),
      refreshStreamToken: async (reason?: RefreshReason) => {
        const player = playerRef.current as CorePlayerWithDeliveryExtras | null;
        if (typeof player?.refreshStreamToken === 'function') {
          await player.refreshStreamToken(reason);
        }
      },
      failoverCdn: async () => {
        const player = playerRef.current as CorePlayerWithDeliveryExtras | null;
        if (typeof player?.failoverCdn === 'function') {
          await player.failoverCdn();
        }
      },
    }));

    return (
      <div
        ref={containerRef}
        id={uniqueIdRef.current}
        style={{ width: '100%', height: 'auto' }}
        data-testid="interactive-video-container"
      >
        {/* The IVLabsPlayer will inject the video element here */}
      </div>
    );
  }
);

InteractiveVideo.displayName = 'InteractiveVideo';
