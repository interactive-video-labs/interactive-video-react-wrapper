import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  InteractiveVideo,
  type InteractiveVideoHandle,
  type InteractiveVideoProps,
  type MediaRequestContext,
  type ProtectionEvent,
  type StreamTokenRefreshContext,
} from '@interactive-video-labs/react';

const PLAYER_CONFIG_URL =
  'https://interactive-video-labs.github.io/data/ivlabs-player-config.json';

type RemotePlayerConfig = Omit<
  InteractiveVideoProps,
  'onAnalyticsEvent' | 'onLiveSyncEvent' | 'onLiveSyncStatus'
>;

const App = () => {
  const playerRef = useRef<InteractiveVideoHandle>(null);
  const [config, setConfig] = useState<RemotePlayerConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch(PLAYER_CONFIG_URL, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(
            `Unable to load player configuration (${response.status})`
          );
        }

        return (await response.json()) as RemotePlayerConfig;
      })
      .then(setConfig)
      .catch((fetchError: unknown) => {
        if (
          fetchError instanceof DOMException &&
          fetchError.name === 'AbortError'
        ) {
          return;
        }

        setError(
          fetchError instanceof Error
            ? fetchError.message
            : 'Unable to load player configuration'
        );
      });

    return () => controller.abort();
  }, []);

  // Merge JSON protection settings with runtime-only hooks (JSON cannot serialize functions)
  const protection = useMemo<InteractiveVideoProps['protection']>(() => {
    if (!config?.protection) return undefined;

    return {
      ...config.protection,
      expiresAt: config.protection.expiresAt ?? Date.now() + 60_000,
      onStreamTokenExpiring: async (context: StreamTokenRefreshContext) => {
        const response = await fetch('/api/ivl/stream-token/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoUrl: context.videoUrl,
            reason: context.reason,
            currentTime: context.currentTime,
            failedUrl: context.failedUrl,
            statusCode: context.statusCode,
          }),
        });

        if (!response.ok) {
          throw new Error('Unable to refresh playback credentials');
        }

        return response.json();
      },
      resolveMediaRequest: (context: MediaRequestContext) => {
        if (context.kind === 'segment') {
          return { credentials: 'include' };
        }
        return undefined;
      },
      onProtectionEvent: (event: ProtectionEvent) => {
        console.log('Protection Event:', event.type, event.detail);
      },
    };
  }, [config?.protection]);

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!config) {
    return <p>Loading player configuration...</p>;
  }

  return (
    <div>
      <h1>Interactive Video React Wrapper Example</h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button type="button" onClick={() => playerRef.current?.play()}>
          Play
        </button>
        <button type="button" onClick={() => playerRef.current?.pause()}>
          Pause
        </button>
        <button
          type="button"
          onClick={() => playerRef.current?.refreshStreamToken?.('expiring')}
        >
          Refresh Token
        </button>
        <button
          type="button"
          onClick={() => playerRef.current?.failoverCdn?.()}
        >
          Failover CDN
        </button>
      </div>

      <div style={{ width: '80%', margin: '0 auto' }}>
        <InteractiveVideo
          ref={playerRef}
          {...config}
          protection={protection}
          onAnalyticsEvent={(event, payload) => {
            console.log('Analytics Event:', event, payload);
          }}
          onLiveSyncStatus={(status) => {
            console.log('Live Sync Status:', status);
          }}
        />
      </div>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
