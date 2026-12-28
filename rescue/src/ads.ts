import { AdMob, InterstitialAdPluginEvents, MaxAdContentRating, RewardAdPluginEvents } from '@capacitor-community/admob';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { ADS } from './ads.config';

export type Reward = 'rewarded' | 'closed' | 'unavailable';
const native = () => Capacitor.isNativePlatform();
let ready: Promise<void> | null = null;
let busy = false;
let wins = 0;
let lastAd = 0;
/** What was asked for, so tests can check placement without a real ad network. */
export const adLog: string[] = [];

export function initAds(): Promise<void> {
  if (!native()) return Promise.resolve();
  ready ??= (async () => {
    await AdMob.initialize({
      initializeForTesting: ADS.testing,
      tagForChildDirectedTreatment: ADS.childDirected,
      tagForUnderAgeOfConsent: ADS.childDirected,
      maxAdContentRating: MaxAdContentRating.General,
    });
    const consent = await AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: ADS.childDirected });
    if (consent.isConsentFormAvailable && consent.status === 'REQUIRED') await AdMob.showConsentForm();
  })().catch(() => { ready = null; });
  return ready;
}

/** Resolves once the full-screen ad has gone, however it went. */
async function fullScreen(dismissed: string, failed: string, show: () => Promise<unknown>): Promise<boolean> {
  const handles: PluginListenerHandle[] = [];
  const listen = AdMob.addListener as unknown as (e: string, f: () => void) => Promise<PluginListenerHandle>;
  try {
    return await new Promise<boolean>((resolve) => {
      void (async () => {
        handles.push(await listen.call(AdMob, dismissed, () => resolve(true)));
        handles.push(await listen.call(AdMob, failed, () => resolve(false)));
        show().catch(() => resolve(false));
      })();
    });
  } finally {
    for (const h of handles) void h.remove();
  }
}

export async function rewarded(place: string): Promise<Reward> {
  adLog.push(`rewarded:${place}`);
  if (!native()) return 'rewarded';
  if (busy) return 'closed';
  busy = true;
  let earned = false;
  const got = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { earned = true; });
  try {
    await initAds();
    await AdMob.prepareRewardVideoAd({ adId: ADS.rewarded, isTesting: ADS.testing });
    const shown = await fullScreen(RewardAdPluginEvents.Dismissed, RewardAdPluginEvents.FailedToShow, () => AdMob.showRewardVideoAd());
    lastAd = Date.now();
    return earned ? 'rewarded' : shown ? 'closed' : 'unavailable';
  } catch {
    return 'unavailable';
  } finally {
    void got.remove();
    busy = false;
  }
}

export const interstitialDue = (winCount: number, secondsSinceAd: number): boolean => {
  const { freeWins, everyWins, minSeconds } = ADS.policy;
  return winCount > freeWins && (winCount - freeWins) % everyWins === 0 && secondsSinceAd >= minSeconds;
};

/** Call between levels only, never during play. `totalWins` counts solved levels. */
export async function betweenLevels(noAds: boolean): Promise<void> {
  wins++;
  if (noAds || busy || !interstitialDue(wins, (Date.now() - lastAd) / 1000)) return;
  adLog.push('interstitial');
  lastAd = Date.now();
  if (!native()) return;
  busy = true;
  try {
    await initAds();
    await AdMob.prepareInterstitial({ adId: ADS.interstitial, isTesting: ADS.testing });
    await fullScreen(InterstitialAdPluginEvents.Dismissed, InterstitialAdPluginEvents.FailedToShow, () => AdMob.showInterstitial());
  } catch { /* offline: just carry on */ } finally {
    busy = false;
  }
}
