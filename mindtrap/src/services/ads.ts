import { FeatureFlags } from '../config/game';

/** Placeholder boundary for a future ad SDK. Nothing is loaded or shown. */
export interface AdsService {
  readonly enabled: boolean;
  showInterstitialAtSessionEnd(): Promise<void>;
}

export const ads: AdsService = {
  enabled: FeatureFlags.ads,
  showInterstitialAtSessionEnd: async () => {},
};
