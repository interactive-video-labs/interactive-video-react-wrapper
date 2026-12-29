import type { IVLabsPlayer } from '@interactive-video-labs/core';
import type {
  AnalyticsEvent,
  AnalyticsPayload,
  CuePoint,
  LiveSyncClientMessage,
  LiveSyncEvent,
  LiveSyncStatusEvent,
  PlayerConfig,
  PlayerProtectionConfig as CorePlayerProtectionConfig,
  PlayerState,
  StreamTokenRefreshResult,
  Translations,
} from '@interactive-video-labs/core';

export type { StreamTokenRefreshResult } from '@interactive-video-labs/core';

export type RefreshReason =
  'prefetch' | 'expiring' | 'unauthorized' | 'cdn_failover';

export type MediaRequestKind = 'manifest' | 'segment' | 'media' | 'subtitle';

export interface CdnCandidate {
  id: string;
  url: string;
  expiresAt?: number | Date;
}

export interface StreamTokenRefreshContext {
  videoUrl: string;
  expiresAt: number;
  reason?: RefreshReason;
  currentTime?: number;
  failedUrl?: string;
  statusCode?: number;
}

export interface MediaRequestContext {
  url: string;
  kind: MediaRequestKind;
  attempt: number;
}

export interface MediaRequestOverride {
  url?: string;
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
}

export type ProtectionEventType =
  | 'prefetch_started'
  | 'prefetch_succeeded'
  | 'prefetch_failed'
  | 'token_refreshed'
  | 'cdn_failover'
  | 'auth_recovery_retry'
  | 'auth_recovery_failed'
  | 'deterrent_triggered';

export interface ProtectionEvent {
  type: ProtectionEventType;
  detail?: Record<string, unknown>;
}

export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  opacity?: number;
}

export type PlayerProtectionWatermarkConfig = WatermarkConfig;

type BaseProtectionFields = Omit<
  Partial<CorePlayerProtectionConfig>,
  'watermark' | 'onStreamTokenExpiring'
>;

export interface PlayerProtectionConfig extends BaseProtectionFields {
  preventContextMenu?: boolean;
  disableDownloadAttribute?: boolean;
  disablePictureInPicture?: boolean;
  blockSaveShortcut?: boolean;
  watermark?: WatermarkConfig;
  expiresAt?: number | Date;
  refreshBeforeExpiryMs?: number;
  onStreamTokenExpiring?: (
    context: StreamTokenRefreshContext
  ) =>
    | string
    | StreamTokenRefreshResult
    | Promise<string | StreamTokenRefreshResult>;

  prefetchLeadMs?: number;
  fallbackUrls?: CdnCandidate[];
  cdnCooldownMs?: number;
  maxUnauthorizedRetries?: number;

  resolveMediaRequest?: (
    context: MediaRequestContext
  ) => MediaRequestOverride | void | Promise<MediaRequestOverride | void>;
  onProtectionEvent?: (event: ProtectionEvent) => void;
}

export type ProtectionConfig = PlayerProtectionConfig;

export interface InteractiveVideoProps extends Omit<
  PlayerConfig,
  'videoUrl' | 'cues' | 'translations' | 'protection'
> {
  videoUrl: string;
  protection?: PlayerProtectionConfig;
  onAnalyticsEvent?: (
    event: AnalyticsEvent,
    payload?: AnalyticsPayload
  ) => void;
  onLiveSyncEvent?: (event: LiveSyncEvent) => void;
  onLiveSyncStatus?: (event: LiveSyncStatusEvent) => void;
  cues?: CuePoint[];
  translations?: Record<string, Translations>;
}

export interface InteractiveVideoHandle {
  getPlayer: () => IVLabsPlayer | null;
  play: () => void;
  pause: () => void;
  syncToLive: () => void;
  getState: () => PlayerState | undefined;
  setLocale: (locale: string) => void;
  loadCues: (cues: CuePoint[]) => void;
  loadTranslations: (locale: string, translations: Translations) => void;
  getDecisionHistory: () => ReturnType<IVLabsPlayer['getDecisionHistory']>;
  clearDecisionHistory: () => ReturnType<IVLabsPlayer['clearDecisionHistory']>;
  sendLiveSyncMessage: (message: LiveSyncClientMessage) => Promise<void>;
  refreshStreamToken?: (reason?: RefreshReason) => Promise<void>;
  failoverCdn?: () => Promise<void>;
}
