import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InteractiveVideo } from '../src/index';
import { IVLabsPlayer } from '@interactive-video-labs/core';
import type { PlayerConfig } from '@interactive-video-labs/core';

// Mock the @interactive-video-labs/core module
const mockLoadCues = vi.fn();
const mockLoadTranslations = vi.fn();
const mockOn = vi.fn();
const mockOnLiveSyncEvent = vi.fn();
const mockOnLiveSyncStatus = vi.fn();
const mockDestroy = vi.fn();

vi.mock('@interactive-video-labs/core', () => ({
  IVLabsPlayer: vi.fn(function (target: string, config: PlayerConfig) {
    const playerContainer = document.createElement('div');
    playerContainer.className = 'ivl-player-container';
    const watermark = config.protection?.watermark;
    if (watermark?.enabled) {
      const watermarkElement = document.createElement('div');
      watermarkElement.className = 'ivl-player-watermark';
      watermarkElement.textContent = watermark.text;
      playerContainer.appendChild(watermarkElement);
    }
    document.getElementById(target)?.appendChild(playerContainer);

    return {
      loadCues: mockLoadCues,
      loadTranslations: mockLoadTranslations,
      on: mockOn,
      onLiveSyncEvent: mockOnLiveSyncEvent,
      onLiveSyncStatus: mockOnLiveSyncStatus,
      destroy: mockDestroy,
    };
  }),
}));

describe('InteractiveVideo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  it('renders a div element', () => {
    render(<InteractiveVideo videoUrl="test.mp4" />);
    const divElement = screen.getByTestId('interactive-video-container');
    expect(divElement).toBeInTheDocument();
  });

  it('initializes IVLabsPlayer with correct parameters and calls loadCues/loadTranslations', () => {
    const videoSrc = 'test-video.mp4';
    const options = { autoplay: true };
    const cues = [{ id: 'cue1', time: 5 }];
    const translations = { en: { hello: 'Hello' } };
    const onAnalyticsEvent = vi.fn();

    render(
      <InteractiveVideo
        videoUrl={videoSrc}
        {...options}
        cues={cues}
        translations={translations}
        onAnalyticsEvent={onAnalyticsEvent}
      />
    );

    vi.runAllTimers();

    expect(vi.mocked(IVLabsPlayer)).toHaveBeenCalled();

    const calls = vi.mocked(IVLabsPlayer).mock.calls;
    const playerCall = calls.find((call) => {
      const config = call[1];
      return (
        config.videoUrl === videoSrc && config.autoplay === options.autoplay
      );
    });

    expect(playerCall).toBeDefined();
    if (playerCall) {
      expect(playerCall[0]).toMatch(/^ivlabs-player-/);
      expect(playerCall[1]).toEqual({
        videoUrl: videoSrc,
        cues,
        translations,
        ...options,
      });
    }

    expect(mockLoadCues).toHaveBeenCalledTimes(1);
    expect(mockLoadCues).toHaveBeenCalledWith(cues);

    expect(mockLoadTranslations).toHaveBeenCalledTimes(1);
    expect(mockLoadTranslations).toHaveBeenCalledWith('en', translations.en);

    expect(mockOn).toHaveBeenCalledWith('PLAYER_LOADED', expect.any(Function));
    expect(mockOn).toHaveBeenCalledWith('VIDEO_STARTED', expect.any(Function));
    expect(mockOn).toHaveBeenCalledWith('VIDEO_PAUSED', expect.any(Function));
    expect(mockOn).toHaveBeenCalledWith('VIDEO_ENDED', expect.any(Function));
    expect(mockOn).toHaveBeenCalledWith('CUE_TRIGGERED', expect.any(Function));
    expect(mockOn).toHaveBeenCalledWith(
      'INTERACTION_COMPLETED',
      expect.any(Function)
    );
    expect(mockOn).toHaveBeenCalledWith('ERROR', expect.any(Function));
  });

  it('calls destroy on unmount', () => {
    const { unmount } = render(<InteractiveVideo videoUrl="test.mp4" />);
    vi.runAllTimers();
    unmount();
    expect(mockDestroy).toHaveBeenCalledTimes(1);
  });

  it('uses the latest stream-token callback without recreating the player', async () => {
    const initialCallback = vi.fn().mockResolvedValue('initial-url');
    const updatedCallback = vi.fn().mockResolvedValue('refreshed-url');
    const protection = {
      expiresAt: Date.now() + 60_000,
      onStreamTokenExpiring: initialCallback,
    };
    const { rerender } = render(
      <InteractiveVideo videoUrl="test.mp4" protection={protection} />
    );

    const playerConfig = vi.mocked(IVLabsPlayer).mock.calls[0][1];
    rerender(
      <InteractiveVideo
        videoUrl="test.mp4"
        protection={{
          ...protection,
          onStreamTokenExpiring: updatedCallback,
        }}
      />
    );

    await expect(
      playerConfig.protection?.onStreamTokenExpiring?.({
        videoUrl: 'test.mp4',
        expiresAt: Date.now() + 60_000,
      })
    ).resolves.toBe('refreshed-url');
    expect(initialCallback).not.toHaveBeenCalled();
    expect(updatedCallback).toHaveBeenCalledOnce();
    expect(vi.mocked(IVLabsPlayer)).toHaveBeenCalledOnce();
  });

  it('updates watermark content without recreating the player', () => {
    const { rerender } = render(
      <InteractiveVideo
        videoUrl="test.mp4"
        protection={{
          watermark: { enabled: true, text: 'user-1', opacity: 0.15 },
        }}
      />
    );

    rerender(
      <InteractiveVideo
        videoUrl="test.mp4"
        protection={{
          watermark: { enabled: true, text: 'user-2', opacity: 0.4 },
        }}
      />
    );

    const watermark = document.querySelector('.ivl-player-watermark');
    expect(watermark).toHaveTextContent('user-2');
    expect(watermark).toHaveStyle({ opacity: '0.4' });
    expect(vi.mocked(IVLabsPlayer)).toHaveBeenCalledOnce();
  });
});
