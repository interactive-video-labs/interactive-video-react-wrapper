# @interactive-video-labs/react

<p align="center">
  <img src="https://interactive-video-labs.github.io/img/logo.svg" width="200px" alt="Interactive Video Labs Logo" />
</p>
<p align="center">
  <img src="https://img.shields.io/npm/v/@interactive-video-labs/react" alt="NPM Version" />
  <img src="https://img.shields.io/npm/l/@interactive-video-labs/react" alt="NPM License" />
  <img src="https://img.shields.io/npm/d18m/@interactive-video-labs/react?style=flat-square" alt="NPM Downloads" />
  <a href="https://github.com/interactive-video-labs/interactive-video-react-wrapper/actions">
    <img src="https://github.com/interactive-video-labs/interactive-video-react-wrapper/actions/workflows/release.yml/badge.svg" alt="Build Status" />
  </a>
  <a href="CODE_OF_CONDUCT.md">
    <img src="https://img.shields.io/badge/code_of_conduct-enforced-blue.svg" alt="Code of Conduct Enforced" />
  </a>
  <a href="SECURITY.md">
    <img src="https://img.shields.io/badge/security-policy-blue.svg" alt="Security Policy" />
  </a>
  <a href="https://github.com/interactive-video-labs/interactive-video-react-wrapper/stargazers">
    <img src="https://img.shields.io/github/stars/interactive-video-labs/interactive-video-react-wrapper?style=social" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/interactive-video-labs/interactive-video-react-wrapper/issues">
    <img src="https://img.shields.io/github/issues/interactive-video-labs/interactive-video-react-wrapper" alt="Open Issues" />
  </a>
  <a href="https://github.com/interactive-video-labs/interactive-video-react-wrapper/commits">
    <img src="https://img.shields.io/github/last-commit/interactive-video-labs/interactive-video-react-wrapper" alt="Last Commit" />
  </a>
</p>

Welcome to `@interactive-video-labs/react` — a lightweight React wrapper around the `@interactive-video-labs/core` engine for cue-driven interactive video experiences.
This release tracks `@interactive-video-labs/core` `^0.4.0`.

This wrapper makes it easy to embed interactive video players in React apps using familiar props and event handlers, while keeping close to the core API.

---

## Introduction

`@interactive-video-labs/react` is a thin React component that provides a convenient way to integrate interactive video experiences into your React applications. It leverages the powerful `@interactive-video-labs/core` engine, allowing you to easily manage video playback, cue points, and analytics within a familiar React paradigm.

## Features

- **Easy Integration**: Seamlessly embed interactive videos into your React components.
- **Cue Point Management**: Load and manage cue points for dynamic video interactions.
- **Analytics Events**: Receive detailed analytics events from the video player to track user engagement.
- **Localization**: Support for player localization through translations.
- **Core 0.4.0 Delivery & Protection Parity**: Pass-through support for signed-URL pre-refresh, multi-CDN `fallbackUrls`, bounded `401`/`403` recovery, and ref-synced protection/request hooks (`onStreamTokenExpiring`, `resolveMediaRequest`, `onProtectionEvent`) without recreating the player.
- **Decision Adapters**: Support for `InMemoryDecisionAdapter`, `LocalStorageDecisionAdapter`, and `RemoteApiDecisionAdapter` via pass-through `PlayerConfig` options.
- **Imperative Controls**: Optional React ref access to playback, state, cues, translations, decisions, live sync, and manual token refresh / CDN failover helpers.
- **Direct Core API Access**: Provides a React-friendly interface while maintaining close alignment with the core `IVLabsPlayer` API.

## Installation

You can install the package using `pnpm` or `npm`:

```bash
pnpm add @interactive-video-labs/react @interactive-video-labs/core react react-dom
# or
npm install @interactive-video-labs/react @interactive-video-labs/core react react-dom
```

## Usage

To use the `InteractiveVideo` component, simply import it and pass the necessary props. The `videoUrl` prop is mandatory.

```tsx
import React from 'react';
import { InteractiveVideo } from '@interactive-video-labs/react';

const MyVideoPlayer = () => {
  return (
    <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto' }}>
      <InteractiveVideo
        videoUrl="https://interactive-video-labs.github.io/interactive-video-demos/videos/big_buck_bunny.mp4"
        autoplay={true}
        loop={false}
        onAnalyticsEvent={(event, payload) => {
          console.log('Analytics Event:', event, payload);
          // Handle analytics events, e.g., send to a tracking service
        }}
        cues={[
          {
            id: 'segmentChange',
            time: 10,
            label: 'Segment Change',
            payload: {
              interaction: {
                type: 'choice-video-segment-change',
                title: 'Choose your path',
                description: 'Select a video segment to jump to.',
                question: 'Where would you like to go?',
                options: [
                  {
                    level: 'Segment A',
                    video:
                      'https://interactive-video-labs.github.io/video/sample-video/sample-interaction-1.mp4',
                  },
                  {
                    level: 'Segment B',
                    video:
                      'https://interactive-video-labs.github.io/video/sample-video/sample-interaction-2.mp4',
                  },
                ],
              },
            },
          },
        ]}
        translations={{
          en: {
            play: 'Play Video',
            pause: 'Pause Video',
          },
        }}
        debugger={true}
        onLiveSyncStatus={(status) => {
          console.log('Live sync status:', status);
        }}
        protection={{
          preventContextMenu: true,
          disableDownloadAttribute: true,
          disablePictureInPicture: true,
          blockSaveShortcut: true,
          watermark: {
            enabled: true,
            text: 'user-123',
            opacity: 0.15,
          },
        }}
      />
    </div>
  );
};

export default MyVideoPlayer;
```

## Props

The `InteractiveVideo` component accepts the following props:

- `videoUrl` (string, **required**): The URL of the video to be played.
- `onAnalyticsEvent` (function, optional): A callback function that is triggered when an analytics event occurs. It receives the `event` name and an optional `payload`.
  - Includes core events such as `PLAYER_LOADED`, `VIDEO_STARTED`, `VIDEO_PAUSED`, `CUE_LOADED`, `CUE_TRIGGERED`, `INTERACTION_SHOWN`, `INTERACTION_COMPLETED`, `VIDEO_ENDED`, `PLAYER_DESTROYED`, `ERROR`, and the normalized analytics hooks.
  - `payload`: An object containing event-specific data.
- `cues` (`CuePoint[]`, optional): An array of cue points to load into the player. Each `CuePoint` object should conform to the `@interactive-video-labs/core` `CuePoint` interface.
- `translations` (`Record<string, Translations>`, optional): A locale-to-translations map for player localization.
- `onLiveSyncEvent` (function, optional): Receives normalized live sync events such as room state, cue, decision, poll, and presence updates.
- `onLiveSyncStatus` (function, optional): Receives live sync connection lifecycle updates.
- `protection` (`PlayerProtectionConfig`, optional): Configures context-menu and save-shortcut guards, download and picture-in-picture restrictions, dynamic watermarks, pre-refresh (`prefetchLeadMs`, `refreshBeforeExpiryMs`), multi-CDN `fallbackUrls` (`cdnCooldownMs`), bounded `401`/`403` recovery (`maxUnauthorizedRetries`), and signed-stream token refresh. Inline callback updates to `onStreamTokenExpiring`, `resolveMediaRequest`, and `onProtectionEvent` are kept in refs so changing their identities does not recreate `IVLabsPlayer`.
- `...restOptions` (`PlayerConfig`, optional): Any other valid `PlayerConfig` options from `@interactive-video-labs/core` (excluding `videoUrl`, `cues`, `translations`, and `protection`). This allows for direct pass-through of core player configurations like `autoplay`, `loop`, `subtitlesUrl`, `locale`, `interactions`, `debugger`, `liveSync`, and decision adapters (such as `RemoteApiDecisionAdapter`).

Exported types from `@interactive-video-labs/react` include:
- `InteractiveVideoProps`, `InteractiveVideoHandle`
- `PlayerProtectionConfig`, `ProtectionConfig`, `PlayerProtectionWatermarkConfig`, `WatermarkConfig`
- `CdnCandidate`, `StreamTokenRefreshContext`, `StreamTokenRefreshResult`, `RefreshReason`
- `MediaRequestContext`, `MediaRequestKind`, `MediaRequestOverride`
- `ProtectionEvent`, `ProtectionEventType`

Example signed-stream refresh, failover, and request hooks:

```tsx
<InteractiveVideo
  videoUrl="https://cdn.example.com/streams/lesson-1/master.m3u8?token=initial"
  protection={{
    expiresAt: Date.now() + 60 * 60 * 1000,
    refreshBeforeExpiryMs: 30_000,
    prefetchLeadMs: 15_000,
    cdnCooldownMs: 30_000,
    maxUnauthorizedRetries: 2,
    fallbackUrls: [
      { id: 'cdn-backup', url: 'https://cdn-backup.example.com/streams/lesson-1/master.m3u8' },
    ],
    onStreamTokenExpiring: async (context) => {
      const response = await fetch('/api/ivl/stream-token/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(context),
      });
      return response.json();
    },
    resolveMediaRequest: (context) => {
      if (context.kind === 'segment') {
        return { credentials: 'include' };
      }
      return undefined;
    },
    onProtectionEvent: (event) => {
      console.log('Protection Event:', event.type, event.detail);
    },
  }}
/>
```

> Note: Client-side deterrents and watermarks are deterrents, not a substitute for server-side authorization or DRM.

## Imperative Ref

The component forwards a ref for core player operations:

```tsx
import { useRef } from 'react';
import {
  InteractiveVideo,
  type InteractiveVideoHandle,
} from '@interactive-video-labs/react';

const playerRef = useRef<InteractiveVideoHandle>(null);

<InteractiveVideo ref={playerRef} videoUrl="/video.mp4" />
playerRef.current?.play();
playerRef.current?.pause();
const state = playerRef.current?.getState();
```

Available methods include `play`, `pause`, `syncToLive`, `getState`, `setLocale`, `loadCues`, `loadTranslations`, `getDecisionHistory`, `clearDecisionHistory`, `sendLiveSyncMessage`, `getPlayer`, and optional delivery helpers `refreshStreamToken` and `failoverCdn`.

## Development

To set up the development environment:

1. Clone the repository.
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Build the project:
   ```bash
   pnpm build
   ```
4. Run tests:
   ```bash
   pnpm test
   ```
5. Run examples:
   ```bash
   pnpm serve-examples
   ```

## Contributing

We welcome contributions! Please see our [CONTRIBUTING.md](CONTRIBUTING.md) for more details.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.