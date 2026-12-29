import { createRef } from 'react';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IVLabsPlayer } from '@interactive-video-labs/core';
import {
  InteractiveVideo,
  type CdnCandidate,
  type InteractiveVideoHandle,
  type MediaRequestContext,
  type PlayerProtectionConfig,
  type ProtectionConfig,
  type ProtectionEvent,
  type StreamTokenRefreshContext,
  type StreamTokenRefreshResult,
} from '../src'; // adjust path to your index barrel if needed

interface MockPlayerInstance {
  id: string;
  config: Record<string, unknown>;
  destroy: ReturnType<typeof vi.fn>;
  on: ReturnType<typeof vi.fn>;
  onLiveSyncEvent: ReturnType<typeof vi.fn>;
  onLiveSyncStatus: ReturnType<typeof vi.fn>;
  refreshStreamToken: ReturnType<typeof vi.fn>;
  failoverCdn: ReturnType<typeof vi.fn>;
}

const { instances, ctorSpy } = vi.hoisted(() => ({
  instances: [] as MockPlayerInstance[],
  ctorSpy: vi.fn(),
}));

vi.mock('@interactive-video-labs/core', () => {
  class MockIVLabsPlayer {
    id: string;
    config: Record<string, unknown>;
    destroy = vi.fn();
    on = vi.fn();
    onLiveSyncEvent = vi.fn();
    onLiveSyncStatus = vi.fn();
    refreshStreamToken = vi.fn().mockResolvedValue(undefined);
    failoverCdn = vi.fn().mockResolvedValue(undefined);

    constructor(id: string, config: Record<string, unknown>) {
      this.id = id;
      this.config = config;
      ctorSpy(id, config);
      instances.push(this);
    }
  }

  return {
    IVLabsPlayer: MockIVLabsPlayer,
  };
});

describe('InteractiveVideo (0.4.0 delivery & protection parity)', () => {
  beforeEach(() => {
    instances.length = 0;
    ctorSpy.mockClear();
  });

  it('re-renders with new inline protection hooks without recreating IVLabsPlayer', async () => {
    const refreshV1 = vi.fn(
      async (_ctx: StreamTokenRefreshContext) => 'https://v1'
    );
    const refreshV2 = vi.fn(
      async (_ctx: StreamTokenRefreshContext) => 'https://v2'
    );
    const resolveV1 = vi.fn((_ctx: MediaRequestContext) => ({
      headers: { 'x-v': '1' },
    }));
    const resolveV2 = vi.fn((_ctx: MediaRequestContext) => ({
      headers: { 'x-v': '2' },
    }));
    const eventV1 = vi.fn((_evt: ProtectionEvent) => {});
    const eventV2 = vi.fn((_evt: ProtectionEvent) => {});

    const baseProtection: PlayerProtectionConfig = {
      expiresAt: Date.now() + 60_000,
      refreshBeforeExpiryMs: 10_000,
      prefetchLeadMs: 5_000,
      cdnCooldownMs: 15_000,
      maxUnauthorizedRetries: 2,
      fallbackUrls: [
        { id: 'cdn-b', url: 'https://cdn-b.example.com/video.mp4' },
      ],
      onStreamTokenExpiring: refreshV1,
      resolveMediaRequest: resolveV1,
      onProtectionEvent: eventV1,
    };

    const { rerender } = render(
      <InteractiveVideo
        videoUrl="https://cdn-a.example.com/video.mp4"
        protection={baseProtection}
      />
    );

    expect(ctorSpy).toHaveBeenCalledTimes(1);
    expect(instances).toHaveLength(1);

    const passedProtection = instances[0].config.protection as {
      onStreamTokenExpiring: (
        ctx: StreamTokenRefreshContext
      ) => Promise<string>;
      resolveMediaRequest: (ctx: MediaRequestContext) => unknown;
      onProtectionEvent: (evt: ProtectionEvent) => void;
    };

    await passedProtection.onStreamTokenExpiring({
      videoUrl: 'https://cdn-a.example.com/video.mp4',
      expiresAt: Date.now() + 60_000,
      reason: 'expiring',
    });
    passedProtection.resolveMediaRequest({
      url: 'https://cdn-a.example.com/video.mp4',
      kind: 'manifest',
      attempt: 1,
    });
    passedProtection.onProtectionEvent({ type: 'token_refreshed' });

    expect(refreshV1).toHaveBeenCalledTimes(1);
    expect(resolveV1).toHaveBeenCalledTimes(1);
    expect(eventV1).toHaveBeenCalledTimes(1);

    rerender(
      <InteractiveVideo
        videoUrl="https://cdn-a.example.com/video.mp4"
        protection={{
          ...baseProtection,
          onStreamTokenExpiring: refreshV2,
          resolveMediaRequest: resolveV2,
          onProtectionEvent: eventV2,
        }}
      />
    );

    expect(ctorSpy).toHaveBeenCalledTimes(1);
    expect(instances[0].destroy).not.toHaveBeenCalled();

    await passedProtection.onStreamTokenExpiring({
      videoUrl: 'https://cdn-a.example.com/video.mp4',
      expiresAt: Date.now() + 60_000,
      reason: 'unauthorized',
      statusCode: 401,
    });
    passedProtection.resolveMediaRequest({
      url: 'https://cdn-a.example.com/video.mp4',
      kind: 'segment',
      attempt: 2,
    });
    passedProtection.onProtectionEvent({ type: 'auth_recovery_retry' });

    expect(refreshV2).toHaveBeenCalledTimes(1);
    expect(resolveV2).toHaveBeenCalledTimes(1);
    expect(eventV2).toHaveBeenCalledTimes(1);
    expect(IVLabsPlayer).toBeDefined();
  });

  it('exposes refreshStreamToken and failoverCdn on the imperative handle', async () => {
    const ref = createRef<InteractiveVideoHandle>();

    render(
      <InteractiveVideo
        ref={ref}
        videoUrl="https://cdn-a.example.com/video.mp4"
        protection={{ fallbackUrls: [] }}
      />
    );

    expect(instances).toHaveLength(1);
    await ref.current?.refreshStreamToken?.('prefetch');
    await ref.current?.failoverCdn?.();

    expect(instances[0].refreshStreamToken).toHaveBeenCalledWith('prefetch');
    expect(instances[0].failoverCdn).toHaveBeenCalledTimes(1);
  });

  it('destroys IVLabsPlayer on unmount', () => {
    const { unmount } = render(
      <InteractiveVideo videoUrl="https://cdn-a.example.com/video.mp4" />
    );

    expect(instances).toHaveLength(1);
    unmount();
    expect(instances[0].destroy).toHaveBeenCalledTimes(1);
  });

  it('keeps exported types usable for consumers', () => {
    const candidate: CdnCandidate = {
      id: 'cdn-2',
      url: 'https://cdn-2.example.com/v.mp4',
    };
    const cfg: ProtectionConfig = {
      fallbackUrls: [candidate],
      maxUnauthorizedRetries: 2,
    };
    const result: StreamTokenRefreshResult = {
      signedUrl: 'https://signed.example.com/v.mp4',
    };
    expect(cfg.fallbackUrls).toHaveLength(1);
    expect(result.signedUrl).toContain('signed.example.com');
  });
});
