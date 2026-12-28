/** The only file to edit when connecting a real AdMob account (see ADS.md). */
export const ADS = {
  /** Keep true until release: tapping your own live ads can get the account banned. */
  testing: true,
  // Google's public test units.
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  /** The game is for all ages, so ask for child-safe, general-audience ads. */
  childDirected: true,
  /** Full-screen ads: none for the first levels, then every few wins, never close together. */
  policy: { freeWins: 5, everyWins: 3, minSeconds: 90 },
  freeHints: 3,
};
