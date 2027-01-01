# Sakinat (@18.sakinat) — daily automation runbook

FOUR scheduled tasks (Asia/Tashkent):
- "Sakinat story 1/2/3": run 12:53, 14:23, 15:53. Each posts ONE of today's stories at 13:00, 14:30, 16:00 (1.5 h gap):
  upload `story-<mon><dd>-<n>.jpg` (repo or Drive) with `instagram_upload_image`, then `instagram_create_story`. NO Windsor analytics.
- "Sakinat reel": runs 19:47. Calls Windsor ONCE (Step 1) for analytics, builds today's reel + caption (Step 2), builds TOMORROW's
  3 stories (no analytics needed), posts the reel at 20:30 (Step 3), uploads to Drive, commits and pushes (Step 4).
  If Poyo credits < 12 or the build fails, post the prebuilt reel for today's date from the stock instead.

Drive folder `Sakinat Dec 14-25 posts` (id `1tkVAFTA7S-CF7OeLtXzqUyrnsGQAD0_X`). Naming: `reel-<mon><dd>.mp4`,
`story-<mon><dd>-<1..3>.jpg`, `caption-reel-<mon><dd>.txt`. Branch: `claude/uzbek-islamic-reels-s0wfuq` (never another branch,
never a PR). Commits end with:
`Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_017oAb5Hx4CNq1e6L77RR7Lz`

## Private context (never put in content)
Goal is follower growth; the store/goal is private. Never ask for follows ("follow", "obuna bo'ling"), no missions/challenges.
Growth comes from shares: every reel ends with a specific "send this to <person>" line.

## Already stocked
Reels Dec 14-25 (reel-decNN) and series "Nikoh oyatlari" Dec 26 - Jan 1 (reel-dec26..reel-jan01 + 3 stories/day).
Prebuilt files are in the repo: Dec 14-22 `reels/schedule/reel-decNN.mp4` (+ `caption-reel-decNN.txt`, `story-decNN-n.jpg`),
Dec 23-25 `reels/schedule/v2/reel-decNN.mp4` (captions `reels/schedule/v2-caption-reel-decNN.txt`), series `reels/schedule/series/`
and `reels/schedule/series-stories/`. Daily builds go to `reels/schedule/daily/` and `reels/schedule/daily-stories/`.

## Step 1 — analytics (once per run)
Windsor `Windsor_ai_for_Social_Media`, connector `instagram`, account `18.sakinat` (id 17841409449482060), `date_preset: last_30d`.
Fields: date, timestamp, media_product_type, media_caption, media_views, media_reach, media_like_count, media_comments_count,
media_shares, media_saved, media_reel_skip_rate, media_reel_avg_watch_time (never `media_reposts`). Use it to (a) pick topic/format
(love/spouse/family/friends content sent to someone does best; framed cream look has lower skip rate than full-screen) and (b) check the
posting hour: best known slot is 20:00-21:00 Tashkent; if data from >=2 weeks of fixed-time posts clearly favours another hour, move the
posting time (and say so in the report). Do not repeat a verse posted in the last 30 days.

## Step 2 — build what's missing (today + next 3 days)
- Reel: write a spec JSON (see `reels/html/build_daily.py` docstring, examples in `reels/html/batch_series.py`). TTS = Poyo
  `elevenlabs-v4-tts`, voice `Matilda`, stability 0.45, similarity_boost 0.85, language_code `uz`, timestamps true; submit with
  `poyo_submit_job`, wait, then `python3 build_daily.py spec.json` (it downloads audio by job id, rebuilds, renders, re-encodes < 5 MB).
  Check `poyo_account` first: if credits < 12 do NOT build, reuse the stock and report it. Each voice costs about 5 credits.
  Uzbek apostrophes: oʻ/gʻ use ʻ (U+02BB), vaʼda/Qurʼon use ʼ (U+02BC). Avoid word-initial "u"/"x" words (uni, unga, ular, uning, xotin);
  "uchun" is fine. 40-46 words, hook = strong emotional question (on screen at 0s), last line = "send to <specific person>".
  Scenes: rotate `land.py` presets `b_mosque b_couple b_houses b_blossom b_sea b_palms b_bench b_reeds b_wheat b_pines`;
  never repeat the previous day's preset. Look: cream background + rounded night card (brand), safe for iPhone 16 Instagram UI.
- Stories (3 per day): `reels/html/story.py` + `story_shot.js` (see how the series stories were made: layouts `quote`, `question`, `duo`
  with a brand preset each, rendered 1080x1920 jpg). Morning verse, engagement question, evening duʼo.
- Caption: caption text + 5 hashtags, same style as `reels/schedule/series/caption-reel-*.txt`.
- Check a couple of frames (hook at 0s, header not overlapped, text inside safe area) before uploading.

## Step 3 — post the reel at 20:30 Tashkent
Always post the scheduled reel at 20:30 Tashkent, even if another reel went out earlier that day (user decision, Dec 26: "To each task as scheduled"). Only skip if THIS same reel (same caption) is already on Instagram (check Windsor `media_caption`).
Wait (sleep in <=5 min chunks) until 20:30 Tashkent. Then for the reel (stories are posted by the story tasks):
1. `mcp__Windsor_ai_for_Social_Media__instagram_upload_video` (account id above) returns a curl command with a one-use upload link;
   run it with `curl -F 'file=@<path>' '<link>'` (needs host `mcp.windsor.ai`; stories use `instagram_upload_image`). Read the returned public URL.
2. Reel: `instagram_create_video_post` (account id, `video_url`, `caption` = caption file text, `share_to_feed` true). Not a trial.
3. Stories are posted by the three separate story tasks above (not here).
Instagram publishes immediately; the API cannot schedule. If posting fails (host blocked, rate limit), say so in the report; the files are in Drive for Muse AI.

## Step 4 — Drive + git
Upload new files to Drive: `create_file` with `base64Content: "sha256:<hex>:<abs path>"` (compute the hash with sha256sum and copy it EXACTLY,
never type it from memory), `contentMimeType`, `disableConversionToGoogleType: true`, `parentId: <folder>`; files under about 7 MB.
Captions as `textContent`, mime `text/plain`. Never replace in place (update_file only renames): rename the old one to `old-...` instead.
Commit + push. Reply ONLY in the user's strict format: Status / Branch / Commit / Changes / Verification, and always say the voice was
not heard and verse/hadith wording and Arabic are from memory and must be checked.

## Uzbek wording quality (very important - the user deletes posts with clumsy wording)
- Write natural, idiomatic Uzbek, never a word-for-word translation. Use "yaxshi koʻrmoq" (not "yoqtirmoq") for love/like, use matching forms
  ("sen ... -ing", "siz ... -ingiz"; never mix them), "uchun" constructions as in standard Uzbek translations of Qurʼon/hadith.
- Hook must read as a clear, grammatical question a native speaker would say. Re-read every spoken line aloud-in-mind before TTS.
- Hadith/ayah wording follows standard published Uzbek translations as closely as remembered; mark anything uncertain to the user.
- Example of the standard form: "Sizlardan biringiz oʻzi uchun yaxshi koʻrgan narsani birodari uchun ham yaxshi koʻrmaguncha, iymon keltirgan boʻlmaydi."

## WORDING CHECK (mandatory, every day, BEFORE building or posting a reel; user rule from Dec 26: "Words are very important")
1. Take every spoken/on-screen line: hook, verse/hadith translation, closing line, caption. For each verse/hadith, look up the standard Uzbek translation with
   `firecrawl_search` (sources ["web"], lane "instant"; plain queries without quote marks work best, e.g. "Niso surasi 21-oyat o'zbekcha tarjima").
   Good sources: quran.com/<surah>/<ayah>/translations/uz, islom.uz, quronvasunnat.uz, muslim.uz, hadeethenc.com. Cross-check hadith numbers (Buxoriy/Muslim).
2. Our wording must match the standard translation in meaning. Do not turn "similar/corresponding" into "equal", do not add claims the text does not make, keep
   "yaxshi koʻrmoq/xohlamoq/rozi boʻlmoq" (never "yoqtirmoq"), do not mix "sen"/"siz".
3. If prebuilt stock fails the check, fix the text and REBUILD the voice (Poyo has plenty of credits) before posting. Never post unchecked wording.
4. In the final report list what you checked and the source.
Known fixes for the stock series (checked Dec 26, apply when that day comes):
- Part 2 (Niso 4:21, dec27): standard = "…ular sizdan mustahkam ahdu paymon olganlar-ku" (rhetorical, about not taking back the mahr). Use that; drop "Alloh guvoh boʻlgan vaʼda".
- Part 4 (Baqara 2:228, dec29): standard = "Ularning burchlari muqobilida maʼruf ila haqlari ham bordir. Erkaklarga ulardan ustun daraja bordir." Hook must NOT say "tengmi"
  (use e.g. "Ayolning ham erda haqqi bormi?"); verse: "Ularning burchlari muqobilida maʼruf ila haqlari ham bordir."
- Part 6 (Muslim 1469, dec31): standard = "Moʻmin erkak moʻmina ayolni yomon koʻrmasin. Agar uning bir xulqini yoqtirmasa, boshqa bir xulqidan rozi boʻladi."
  Our stock says "boshqa xulqini yoqtiradi" - wrong, change to "boshqa bir xulqidan rozi boʻladi".
- Part 3 (Tahrim 66:11) and part 5 (Muslim 1467 "Dunyo bir matohdir. Dunyo matohining eng yaxshisi soliha ayoldir") match sources; keep "soliha ayol".

## STOP-SHIP RULES (legal safety: wrong or misleading religious wording can cause real problems for the page owner)
- If a verse/hadith cannot be verified against a standard Uzbek translation (search fails, sources disagree, wording unclear), DO NOT POST that reel. Report it,
  and post nothing rather than unchecked text. Optionally swap in a reel whose wording was already verified.
- Only state what the text itself says. No invented rulings, no "this means you must/will…", no added claims in the hook or caption beyond the verse/hadith
  (a personal application like "send this to your partner" is fine; claims about what Islam obliges or promises are not).
- Always give a precise source in the caption (surah:ayah, or hadith collection + number when verified). Never attribute a hadith to a narrator/collection unless verified.
- Stories follow the same rules.

## VERBATIM + SOURCE LOG (user rule Dec 26: copy from a reliable source exactly, so the source can protect the page later)
- Do not paraphrase verses/hadith. Copy the translation word for word from a named published Uzbek translation (quran.com/uz, islom.uz, quronvasunnat.uz,
  muslim.uz, hadis.uz). Only allowed changes: Cyrillic->Latin conversion, apostrophe style (ʻ ʼ), and trimming to a complete sentence/clause.
- For TTS pronunciation, keep the written text identical to the source; if a word needs a spelling change for the voice, change only the spoken audio text, never the on-screen/caption text.
- Caption source line: surah:ayah or hadith collection + number, plus "Tarjima: <translator or site>" when known.
- Append an entry to reels/SOURCES.md for every reel and story set: date, exact text, translator/publisher, URL, date checked. Commit and push it; also upload SOURCES.md to the Drive folder.
- Open the source page (firecrawl_scrape) and copy the line from the page itself, not from a search excerpt or a social-media repost.

## STOP-SHIP (added 2026-12-28): series part 4 (Dec 29) must NOT use Baqara 2:228
Baqara 2:228 is a divorce (iddah) verse; its last two sentences ("haqlari ham bordir... erkaklarga ustun daraja bordir") must not be posted alone as a marriage-rights message. Replace the Dec 29 reel with a verified spouse/marriage verse not posted in the last 30 days (see SOURCES.md), or skip and report. Stories for Dec 29 were already rebuilt (Sharh 94:5-6, Taha 20:25-26). Series parts 5-7: re-check the same way (context of each verse/hadith must be fully read before using a fragment).

## 2026-12-29 notes
- Dec 29 reel was replaced (Baqara 2:228 stopped): posted Nahl 16:72 verbatim (see SOURCES.md).
- Part 5 (Dec 30): use muslim.uz wording «Dunyo bir matohdir, dunyoning eng yaxshi matohi esa soliha juftdir.»; no collection number unless a reliable Uzbek page gives it.
- Before building a story or reel, check Windsor captions for the last 30 days: Isro 17:24 (Dec 4), Furqon 25:74 (Dec 5), Rum 30:21 (Dec 3) are inside the window until Jan 2-4.

## DAILY TRIAL REEL (user decision 2027-01-01: "regular concept + 1 trial video per day, but the trial is something different, new")
- Every day: the regular reel (20:30, brand look, as above) PLUS one TRIAL reel.
- The trial is posted at **18:00 Asia/Tashkent** by the task "Sakinat trial" (it runs 17:53). It never replaces the regular reel and does not count toward the "Har kuni bir oyat" promise.
- **Different and new:** the trial is NOT the regular look (cream background + framed night card + spoken voice). Each day use a format that has not been used in the last 7 days (see reels/TRIALS.md). Format menu, all silent + original music (reels/qissa/trial_music.py), so no Poyo voice credits:
  1. Chat POV (built 2027-01-01: reels/html/trial_chat.py + trial_chat_spec_jan01.json): a friend texts, the verse arrives as a message.
  2. Qissa silent story (reels/html/qissa_build.py): a prophet story as 4-6 text beats over a scene (no prophet figure: light only).
  3. Quiz: a fact question about the Quran, answer revealed after 3s (only facts confirmed on quran.com).
  4. Kinetic text: one verse, words appearing one at a time over slow motion.
  5. Dua countdown: "3 ta qisqa duo" as a numbered list, each verbatim.
  6. Night-sky / window / rain mood loop with one verse and a send-to line.
  Keep each 15-25s. Hook on screen at 0s with NO fade-in. Text inside the iPhone safe area (top 190px free, bottom 250px free). End card: Like / Ulash / Comment + @18.sakinat.
- Wording rules are identical to regular posts: verbatim from a reliable Uzbek source, logged in reels/SOURCES.md, no mixed sen/siz, no claims beyond the text. Not the same verse as the regular reel of the same day, and not a verse from the 30-day list.
- Posting: Windsor instagram_upload_video -> curl link -> instagram_create_video_post with share_to_feed false and trial_params {"graduation_strategy": "MANUAL"}. Prebuilt files: reels/schedule/trial/reel-trial-<mon><dd>.mp4 + caption-trial-<mon><dd>.txt. If missing at 17:53, build it then (about 6 min) and post when ready. Never post the same trial twice (check get_action_history first).
- Building tomorrow's trial is part of the "Sakinat reel" run (night step); upload the trial file and caption to Drive.
- Results: the reel run (it already calls Windsor once) reads the trial posted the day before (~30h after posting; Windsor lags ~1 day; trials may undercount views) and appends views / skip rate / shares / verdict to reels/TRIALS.md. Winner rule is in TRIALS.md. A winner is rebuilt as a regular reel within 48h; a format that fails twice is dropped.
