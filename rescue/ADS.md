# Connecting ads

The build uses Google's **test** ads. To earn money:

1. Create an AdMob account and add an Android app with package `app.pipline.game` (change the package first if you want another; it cannot change after release).
2. Create one **Rewarded** and one **Interstitial** ad unit.
3. Put the unit IDs in `src/ads.config.ts`, and the **app ID** in `android/app/src/main/res/values/strings.xml` (`admob_app_id`).
4. Set `testing: false` only in the release you upload.
5. Publish a privacy policy page; Play Console requires its link and a Data safety form. In AdMob, set up the consent (GDPR) message.
6. Children: the app asks for child-safe ads. If Play lists it for children, the Families policy applies; choose the target age carefully.

## Where ads appear
| Place | Type |
|---|---|
| Hint, after 3 free ones | rewarded |
| Skip a level, after 3 fails | rewarded |
| Double coins after a win | rewarded, optional |
| Between levels, after 5 wins, then every 3rd, 90 s apart at least | interstitial |

If no ad can load (offline), hints and skips are still given.

## Not built yet
"Remove ads" purchase: needs Play Console, a billing plugin and a signed release. The game already honours `save.noAds`.
